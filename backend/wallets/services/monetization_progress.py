# wallets/services/monetization_progress.py

from datetime import timedelta

from django.db.models import Count, Q, Sum
from django.utils import timezone

from post.models import Post, PostView

from wallets.constants import (
    MONETIZATION_MIN_ACCOUNT_AGE_DAYS,
    MONETIZATION_MIN_VIEWS,
    MONETIZATION_MIN_POSTS,
    MONETIZATION_MIN_ENGAGEMENT_RATE,
    MONETIZATION_MIN_ENGAGEMENTS,
)

from wallets.services.monetization_eligibility import (
    get_monetization_status,
)


def get_monetization_progress(user):
    """
    Return monetization eligibility and monthly progress
    for the authenticated creator.

    Monthly progress resets on the first day of each
    calendar month.

    Existing active creators are not automatically
    deactivated.
    """

    now = timezone.now()

    # First instant of the current calendar month.
    month_start = now.replace(
        day=1,
        hour=0,
        minute=0,
        second=0,
        microsecond=0,
    )

    posts = Post.objects.filter(
        user=user,
        is_deleted=False,
        is_approved=True,
        is_rejected=False,
        created_at__gte=month_start,
        created_at__lte=now,
    )

    # Count qualifying posts created this month.
    post_count = posts.count()

    # Count view records associated with qualifying posts.
    views_count = PostView.objects.filter(
        post__user=user,
        post__is_deleted=False,
        post__is_approved=True,
        post__is_rejected=False,
        post__created_at__gte=month_start,
        post__created_at__lte=now,
        created_at__gte=month_start,
        created_at__lte=now,
    ).count()

    # Count engagements on qualifying posts created this month.
    engagement_totals = posts.aggregate(
        views=Sum("views_count"),

        likes=Count(
            "likes",
            distinct=True,
        ),

        comments=Count(
            "comments",
            filter=Q(
                comments__is_deleted=False,
            ),
            distinct=True,
        ),

        shares=Count(
            "shares",
            filter=Q(
                shares__is_deleted=False,
                shares__status="approved",
            ),
            distinct=True,
        ),
    )

    likes = engagement_totals["likes"] or 0
    comments = engagement_totals["comments"] or 0
    shares = engagement_totals["shares"] or 0

    engagements = likes + comments + shares

    # Use the view records for the monthly view target.
    # Use the post view counters for the engagement rate,
    # matching the current eligibility service.
    engagement_views = engagement_totals["views"] or 0

    engagement_rate = (
        engagements / engagement_views
        if engagement_views > 0
        else 0.0
    )

    # Progress level is based on the strongest achieved
    # monthly view milestone.
    if views_count >= 10_000:
        level = 4
        level_name = "Monetization Ready"
        next_views_target = None
    elif views_count >= 5_000:
        level = 3
        level_name = "Rising"
        next_views_target = 10_000
    elif views_count >= 1_000:
        level = 2
        level_name = "Growing"
        next_views_target = 5_000
    else:
        level = 1
        level_name = "Starter"
        next_views_target = 1_000

    # Calculate percentage progress towards each requirement.
    def percentage(current, required):
        if required <= 0:
            return 100

        return min(
            100,
            round((current / required) * 100, 2),
        )

    status_data = get_monetization_status(user)

    # Days remaining in this calendar month.
    if now.month == 12:
        next_month = now.replace(
            year=now.year + 1,
            month=1,
            day=1,
            hour=0,
            minute=0,
            second=0,
            microsecond=0,
        )
    else:
        next_month = now.replace(
            month=now.month + 1,
            day=1,
            hour=0,
            minute=0,
            second=0,
            microsecond=0,
        )

    days_remaining = max(
        0,
        (next_month.date() - now.date()).days,
    )

    return {
        "period": {
            "type": "calendar_month",
            "startsAt": month_start.isoformat(),
            "endsAt": next_month.isoformat(),
            "daysRemaining": days_remaining,
        },

        "level": {
            "number": level,
            "name": level_name,
            "nextViewsTarget": next_views_target,
        },

        "status": status_data["status"],
        "isEligible": status_data["isEligible"],
        "isMonetized": status_data["isMonetized"],

        "progress": {
            "views": {
                "current": views_count,
                "required": MONETIZATION_MIN_VIEWS,
                "percentage": percentage(
                    views_count,
                    MONETIZATION_MIN_VIEWS,
                ),
            },

            "posts": {
                "current": post_count,
                "required": MONETIZATION_MIN_POSTS,
                "percentage": percentage(
                    post_count,
                    MONETIZATION_MIN_POSTS,
                ),
            },

            "engagement": {
                "current": engagements,
                "required": MONETIZATION_MIN_ENGAGEMENTS,
                "percentage": percentage(
                    engagements,
                    MONETIZATION_MIN_ENGAGEMENTS,
                ),
                "rate": round(
                    engagement_rate * 100,
                    2,
                ),
                "requiredRate": float(
                    MONETIZATION_MIN_ENGAGEMENT_RATE * 100
                ),
                "views": engagement_views,
                "likes": likes,
                "comments": comments,
                "shares": shares,
            },
        },

        "criteria": status_data["criteria"],
        "canApply": status_data["canApply"],
        "reputation": status_data["reputation"],
        "eligibilityProgress": status_data["progress"],
        "requirements": status_data["requirements"],
    }