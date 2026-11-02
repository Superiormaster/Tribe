# wallets/services/monetization_risk.py

from datetime import timedelta

from django.db.models import (
    Count,
    Q,
    Sum,
)
from django.utils import timezone

from wallets.models import CreatorMonetizationProfile
from post.models import Post, PostView
from feedback.models import Report


# Risk assessment configuration.
RISK_LOOKBACK_DAYS = 30

# Require enough observations before applying view-pattern checks.
MIN_VIEW_RECORDS_FOR_ANALYSIS = 20

# Flag when one viewer accounts for an unusually high share
# of a creator's recorded view rows.
MAX_SINGLE_VIEWER_SHARE = 0.70

# Flag unusually high recorded watch times for investigation.
MAX_REASONABLE_WATCH_TIME_SECONDS = 24 * 60 * 60

# Unresolved reports are a review signal, not proof of misconduct.
MIN_PENDING_REPORTS_FOR_REVIEW = 3


def _get_creator_posts(user, start_date):
    return Post.objects.filter(
        user=user,
        is_deleted=False,
        created_at__gte=start_date,
    )


def _check_account(user, profile):
    checks = {
        "accountActive": bool(
            getattr(user, "is_active", False)
        ),
        "accountNotDeactivated": not bool(
            getattr(user, "is_deactivated", False)
        ),
        "accountVerified": bool(
            getattr(user, "verified", False)
        ),
        "profileExists": profile is not None,
        "notSuspended": (
            profile is not None
            and profile.status != "suspended"
        ),
    }

    return checks


def _check_pending_reports(user, start_date):
    """
    Count unresolved reports targeting the creator or their posts.

    Reports are only risk signals. They are not treated as
    confirmed violations.

    Assumes the Report model is in the users application,
    as shown in the supplied code.
    """

    creator_posts = Post.objects.filter(
        user=user,
        is_deleted=False,
    )

    reports = Report.objects.filter(
        status="pending",
        created_at__gte=start_date,
    ).filter(
        Q(target_user=user)
        | Q(target_post__in=creator_posts)
    )

    count = reports.count()

    return {
        "count": count,
        "requiresReview": (
            count >= MIN_PENDING_REPORTS_FOR_REVIEW
        ),
    }


def _check_view_patterns(user, start_date):
    """
    Inspect recent recorded views for unusual patterns.

    This does not establish that views are fraudulent.
    It identifies patterns that may warrant further checks.
    """

    creator_posts = _get_creator_posts(
        user,
        start_date,
    )

    views = PostView.objects.filter(
        post__in=creator_posts,
        created_at__gte=start_date,
    )

    total_views = views.count()

    if total_views == 0:
        return {
            "totalViews": 0,
            "distinctViewers": 0,
            "largestViewerShare": 0.0,
            "implausibleWatchTimeCount": 0,
            "requiresReview": False,
        }

    distinct_viewers = views.values(
        "user_id"
    ).distinct().count()

    largest_viewer = (
        views.values("user_id")
        .annotate(total=Count("id"))
        .order_by("-total")
        .first()
    )

    largest_viewer_share = (
        largest_viewer["total"] / total_views
        if largest_viewer
        else 0.0
    )

    implausible_watch_time_count = views.filter(
        watch_time__gt=MAX_REASONABLE_WATCH_TIME_SECONDS
    ).count()

    enough_data = (
        total_views >= MIN_VIEW_RECORDS_FOR_ANALYSIS
    )

    concentrated_views = (
        enough_data
        and largest_viewer_share > MAX_SINGLE_VIEWER_SHARE
    )

    implausible_watch_times = (
        implausible_watch_time_count > 0
    )

    return {
        "totalViews": total_views,
        "distinctViewers": distinct_viewers,
        "largestViewerShare": round(
            largest_viewer_share,
            4,
        ),
        "implausibleWatchTimeCount": (
            implausible_watch_time_count
        ),
        "requiresReview": (
            concentrated_views
            or implausible_watch_times
        ),
    }


def _check_engagement_patterns(user, start_date):
    """
    Calculate distinct engagement counts for recent creator posts.

    Low engagement alone is not evidence of fraud and therefore
    does not automatically flag an application.
    """

    posts = _get_creator_posts(
        user,
        start_date,
    )

    totals = posts.aggregate(
        views=Sum("views_count"),
        likes=Count(
            "likes",
            distinct=True,
        ),
        comments=Count(
            "comments",
            filter=Q(comments__is_deleted=False),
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

    views = totals["views"] or 0
    likes = totals["likes"] or 0
    comments = totals["comments"] or 0
    shares = totals["shares"] or 0

    return {
        "views": views,
        "likes": likes,
        "comments": comments,
        "shares": shares,
        "engagements": likes + comments + shares,
    }


def assess_monetization_risk(user, profile=None):
    """
    Evaluate available account, report, and viewing signals.

    Decisions:
        low:
            Available checks pass.

        review:
            Risk signals need further assessment.

        blocked:
            The account is inactive, deactivated, or suspended.

    This is a first-stage screening service, not a complete
    bot-detection or fraud-classification system.
    """

    if profile is None:
        profile = (
            CreatorMonetizationProfile.objects
            .filter(user=user)
            .first()
        )

    account_checks = _check_account(
        user,
        profile,
    )

    now = timezone.now()
    start_date = now - timedelta(
        days=RISK_LOOKBACK_DAYS,
    )

    reasons = []

    if not account_checks["accountActive"]:
        reasons.append("account_inactive")

    if not account_checks["accountNotDeactivated"]:
        reasons.append("account_deactivated")

    if not account_checks["notSuspended"]:
        reasons.append("monetization_suspended")

    if reasons:
        return {
            "decision": "blocked",
            "checks": account_checks,
            "reasons": reasons,
        }

    # Verification is required by the eligibility rules.
    # Do not use the risk service to bypass that requirement.
    if not account_checks["accountVerified"]:
        reasons.append("account_not_verified")

    reports = _check_pending_reports(
        user,
        start_date,
    )

    if reports["requiresReview"]:
        reasons.append("multiple_pending_reports")

    view_patterns = _check_view_patterns(
        user,
        start_date,
    )

    if view_patterns["requiresReview"]:
        reasons.append("unusual_view_patterns")

    engagement = _check_engagement_patterns(
        user,
        start_date,
    )

    if reasons:
        return {
            "decision": "review",
            "checks": account_checks,
            "reasons": reasons,
            "signals": {
                "reports": reports,
                "viewPatterns": view_patterns,
                "engagement": engagement,
            },
        }

    return {
        "decision": "low",
        "checks": account_checks,
        "reasons": [],
        "signals": {
            "reports": reports,
            "viewPatterns": view_patterns,
            "engagement": engagement,
        },
    }