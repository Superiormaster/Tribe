from decimal import Decimal, ROUND_HALF_UP

from wallets.utils.currency import validate_currency


MONEY_PLACES = Decimal("0.01")
TRBC_PLACES = Decimal("0.01")
RPM_PLACES = Decimal("0.01")
RATE_PLACES = Decimal("0.01")


def _decimal(value):
    return Decimal(str(value or 0))


def _rounded(value, places):
    return _decimal(value).quantize(
        places,
        rounding=ROUND_HALF_UP,
    )


def _calculate_engagement_rate(
    views,
    likes,
    comments,
    shares,
):
    views = max(int(views or 0), 0)

    if views == 0:
        return 0.0

    engagements = (
        max(int(likes or 0), 0)
        + max(int(comments or 0), 0)
        + max(int(shares or 0), 0)
    )

    rate = (
        Decimal(engagements)
        / Decimal(views)
        * Decimal("100")
    )

    return float(_rounded(rate, RATE_PLACES))


def build_top_content_response(
    content_rows,
    display_currency,
):
    display_currency = validate_currency(
        display_currency
    )

    results = []

    for item in content_rows:
        views = max(int(item.get("views") or 0), 0)
        likes = max(int(item.get("likes") or 0), 0)
        comments = max(int(item.get("comments") or 0), 0)
        shares = max(int(item.get("shares") or 0), 0)

        revenue = _rounded(
            item.get("revenue"),
            MONEY_PLACES,
        )

        trbc_earned = _rounded(
            item.get("trbc_earned"),
            TRBC_PLACES,
        )

        trbc_reference_value = _rounded(
            item.get("trbc_reference_value"),
            MONEY_PLACES,
        )

        # RPM is based only on actual monetary revenue.
        rpm = (
            revenue / Decimal(views) * Decimal("1000")
            if views > 0
            else Decimal("0")
        )

        content_type = item.get("content_type")

        if content_type not in {
            "post",
            "reel",
            "video",
            "article",
            "community",
        }:
            content_type = "post"

        created_at = item.get("created_at")

        results.append({
            "id": str(item["content_id"]),
            "type": content_type,
            "title": item.get("title"),
            "caption": item.get("caption"),
            "thumbnailUrl": item.get("thumbnail_url"),
            "createdAt": (
                created_at.isoformat()
                if created_at
                else ""
            ),
            "views": views,
            "likes": likes,
            "comments": comments,
            "shares": shares,
            "engagementRate": _calculate_engagement_rate(
                views,
                likes,
                comments,
                shares,
            ),

            # Actual monetary revenue.
            "revenue": float(revenue),
            "currency": display_currency,
            "rpm": float(
                _rounded(rpm, RPM_PLACES)
            ),

            # Separate TRBC reward figures.
            "trbcEarned": float(trbc_earned),
            "trbcReferenceValue": float(
                trbc_reference_value
            ),
            "trbcReferenceCurrency": display_currency,

            # Growth is not calculated yet.
            "growth": 0.0,
        })

    return results