from collections import defaultdict
from datetime import timedelta
from decimal import Decimal, ROUND_HALF_UP

from django.core.exceptions import ValidationError
from django.db.models import Count, Q, Sum
from django.utils import timezone

from post.models import Post

from wallets.constants import (
    PERIOD_30D,
    PERIOD_DAYS,
    TRBC_WITHDRAWAL_VALUE_USD,
)
from wallets.models import Revenue, TribeRewardContentAllocation
from wallets.services.exchange_rates import convert_amount
from wallets.utils.currency import validate_currency


ZERO = Decimal("0.00")
MONEY_PLACES = Decimal("0.01")

SUPPORTED_CONTENT_TYPES = (
    "post",
    "reel",
    "video",
)


def _money(value):
    return Decimal(str(value or 0)).quantize(
        MONEY_PLACES,
        rounding=ROUND_HALF_UP,
    )


def get_top_content(
    user,
    period: str = PERIOD_30D,
    limit: int = 5,
    currency: str = "NGN",
):
    """
    Return the creator's top content ranked by actual monetary
    revenue, with TRBC reference value used only as a tie-breaker.

    revenue:
        Confirmed monetary revenue converted to display currency.

    trbc_earned:
        TRBC allocated to content during the selected period.

    trbc_reference_value:
        Estimated reference value, not guaranteed cash revenue.
    """

    if period not in PERIOD_DAYS:
        raise ValueError(
            f"Unsupported period: {period}"
        )

    try:
        limit = int(limit)
    except (TypeError, ValueError):
        limit = 5

    limit = max(1, min(limit, 50))
    display_currency = validate_currency(currency)

    now = timezone.now()
    start_date = now - timedelta(
        days=PERIOD_DAYS[period]
    )

    # --------------------------------------------------
    # 1. ACTUAL MONETARY REVENUE
    # --------------------------------------------------

    revenue_rows = (
        Revenue.objects
        .filter(
            user=user,
            status="confirmed",
            created_at__gte=start_date,
            created_at__lte=now,
            content_type__in=SUPPORTED_CONTENT_TYPES,
        )
        .exclude(content_id__isnull=True)
        .exclude(content_id="")
        .values(
            "content_type",
            "content_id",
            "currency",
        )
        .annotate(
            total_revenue=Sum("amount"),
            transaction_count=Count("id"),
        )
    )

    monetary_content = defaultdict(
        lambda: {
            "revenue": ZERO,
            "transaction_count": 0,
        }
    )

    for row in revenue_rows:
        key = (
            row["content_type"],
            str(row["content_id"]),
        )

        source_currency = validate_currency(
            row["currency"]
        )

        converted = convert_amount(
            row["total_revenue"] or ZERO,
            source_currency,
            display_currency,
        )

        monetary_content[key]["revenue"] += Decimal(
            str(converted)
        )

        monetary_content[key]["transaction_count"] += (
            row["transaction_count"] or 0
        )

    # Round after combining the converted currency groups.
    for values in monetary_content.values():
        values["revenue"] = _money(values["revenue"])

    # --------------------------------------------------
    # 2. POST TRBC ALLOCATIONS
    # --------------------------------------------------

    allocation_rows = (
        TribeRewardContentAllocation.objects
        .filter(
            creator=user,
            created_at__gte=start_date,
            created_at__lte=now,
            content_type__in=SUPPORTED_CONTENT_TYPES,
        )
        .values(
            "content_type",
            "content_id",
        )
        .annotate(
            total_trbc=Sum("allocated_trbc"),
        )
    )

    trbc_content = {}

    for row in allocation_rows:
        key = (
            row["content_type"],
            str(row["content_id"]),
        )

        trbc_content[key] = Decimal(
            str(row["total_trbc"] or ZERO)
        )

    # --------------------------------------------------
    # 3. MERGE CONTENT IDS
    # --------------------------------------------------

    content_keys = (
        set(monetary_content)
        | set(trbc_content)
    )

    if not content_keys:
        return []

    # Resolve valid posts in one query instead of querying once
    # per content item.
    # Resolve numeric Post IDs safely.
    post_ids = set()

    for content_type, content_id in content_keys:
        if content_type not in SUPPORTED_CONTENT_TYPES:
            continue

        try:
            post_ids.add(int(content_id))
        except (TypeError, ValueError):
            continue

    posts = (
        Post.objects
        .filter(
            pk__in=post_ids,
            user=user,
            is_deleted=False,
        )
        .annotate(
            like_count=Count(
                "likes",
                distinct=True,
            ),
            comment_count=Count(
                "comments",
                filter=Q(
                    comments__is_deleted=False,
                ),
                distinct=True,
            ),
            share_count=Count(
                "shares",
                filter=Q(
                    shares__is_deleted=False,
                    shares__status="approved",
                ),
                distinct=True,
            ),
        )
    )

    posts_by_id = {
        str(post.pk): post
        for post in posts
    }

    results = []

    for content_type, content_id in content_keys:
        post = posts_by_id.get(str(content_id))

        # Every supported content category currently resolves
        # to a Post. Exclude missing, deleted, and foreign posts.
        if post is None:
            continue

        monetary = monetary_content.get(
            (content_type, content_id),
            {
                "revenue": ZERO,
                "transaction_count": 0,
            },
        )

        trbc_earned = trbc_content.get(
            (content_type, content_id),
            ZERO,
        )

        # This is a reference valuation only.
        trbc_usd_value = (
            trbc_earned
            * Decimal(str(TRBC_WITHDRAWAL_VALUE_USD))
        )

        trbc_reference_value = convert_amount(
            trbc_usd_value,
            "USD",
            display_currency,
        )

        title = (
            post.caption[:120]
            if post.caption
            else f"{post.content_type.title()} #{post.pk}"
        )

        results.append({
            "content_type": content_type,
            "content_id": str(post.pk),
            "revenue": _money(monetary["revenue"]),
            "transaction_count": monetary[
                "transaction_count"
            ],
            "currency": display_currency,
            "trbc_earned": trbc_earned,
            "trbc_reference_value": _money(
                trbc_reference_value
            ),
            "title": title,
            "caption": post.caption,
            "thumbnail_url": None,
            "created_at": post.created_at,
            "views": post.views_count,
            "likes": post.like_count,
            "comments": post.comment_count,
            "shares": post.share_count,
        })

    # Rank by actual revenue first. TRBC reference value is only
    # a tie-breaker, not additional monetary revenue.
    results.sort(
        key=lambda item: (
            item["revenue"],
            item["trbc_reference_value"],
        ),
        reverse=True,
    )

    return results[:limit]