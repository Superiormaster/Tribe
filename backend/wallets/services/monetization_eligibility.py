from datetime import datetime, time, timedelta

from django.db.models import Count, Q, Sum
from django.utils import timezone

from post.models import Post, PostView

from wallets.constants import (
    MONETIZATION_MIN_ACCOUNT_AGE_DAYS,
    MONETIZATION_MIN_VIEWS,
    MONETIZATION_VIEW_PERIOD_DAYS,
    MONETIZATION_MIN_POSTS,
    MONETIZATION_POST_PERIOD_DAYS,
    MONETIZATION_MIN_ENGAGEMENT_RATE,
    MONETIZATION_MIN_ENGAGEMENTS,
    MONETIZATION_MIN_REPUTATION_TO_APPLY,
    MONETIZATION_MIN_REPUTATION_TO_ACTIVATE,
)
from wallets.models import CreatorMonetizationProfile


def _get_reputation_score(user):
    """
    Return the user's general reputation score.

    Challenge ratings and TRBC balances are not included.
    """

    return max(
        int(getattr(user, "reputation_score", 0) or 0),
        0,
    )


def _check_reputation_to_apply(user):
    score = _get_reputation_score(user)

    return {
        "met": score >= MONETIZATION_MIN_REPUTATION_TO_APPLY,
        "current": score,
        "required": MONETIZATION_MIN_REPUTATION_TO_APPLY,
    }


def _check_reputation_to_activate(user):
    score = _get_reputation_score(user)

    return {
        "met": score >= MONETIZATION_MIN_REPUTATION_TO_ACTIVATE,
        "current": score,
        "required": MONETIZATION_MIN_REPUTATION_TO_ACTIVATE,
    }

def _get_month_window(now):
    """
    Return the start of the current calendar month
    and the current timestamp.

    Example:
    October 17 -> October 1 through October 17.
    November 1 -> November 1 through November 1.
    """
    month_start = now.replace(
        day=1,
        hour=0,
        minute=0,
        second=0,
        microsecond=0,
    )

    return month_start, now

def _get_account_created_at(user):
    """
    Return the account creation timestamp.
    """

    return (
        getattr(user, "date_joined", None)
        or getattr(user, "created_at", None)
    )


def _check_account_age(user, now):
    """
    Account must be at least the configured number
    of days old.
    """

    created_at = _get_account_created_at(user)

    if not created_at:
        return {
            "met": False,
            "current": 0,
            "required": MONETIZATION_MIN_ACCOUNT_AGE_DAYS,
        }

    age_days = (now - created_at).days

    return {
        "met": age_days >= MONETIZATION_MIN_ACCOUNT_AGE_DAYS,
        "current": age_days,
        "required": MONETIZATION_MIN_ACCOUNT_AGE_DAYS,
    }


def _check_account_active(user):
    """
    The account must be active and not deactivated.
    """

    return (
        bool(user.is_active)
        and not bool(user.is_deactivated)
    )


def _check_account_verified(user):
    """
    Require the account's verification flag.
    """

    return bool(user.verified)


def _get_creator_posts(user, start_date):
    return Post.objects.filter(
        user=user,
        is_deleted=False,
        is_approved=True,
        is_rejected=False,
        created_at__gte=start_date,
    )


def _check_posts(user, start_date):
    posts = _get_creator_posts(
        user,
        start_date,
    )

    current = posts.count()

    return {
        "met": current >= MONETIZATION_MIN_POSTS,
        "current": current,
        "required": MONETIZATION_MIN_POSTS,
    }


def _check_views(user, start_date):
    views = PostView.objects.filter(
        post__user=user,
        post__is_deleted=False,
        post__is_approved=True,
        post__is_rejected=False,
        created_at__gte=start_date,
    )

    current = views.count()

    return {
        "met": current >= MONETIZATION_MIN_VIEWS,
        "current": current,
        "required": MONETIZATION_MIN_VIEWS,
    }


def _get_engagement_count(user, start_date):
    posts = _get_creator_posts(
        user,
        start_date,
    )

    totals = posts.aggregate(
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

    return (
        (totals["likes"] or 0)
        + (totals["comments"] or 0)
        + (totals["shares"] or 0)
    )


def _check_engagement(user, start_date):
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

    views = totals["views"] or 0

    likes = totals["likes"] or 0
    comments = totals["comments"] or 0
    shares = totals["shares"] or 0

    engagements = (
        likes
        + comments
        + shares
    )

    engagement_rate = (
        engagements / views
        if views > 0
        else 0.0
    )

    return {
        "met": (
            engagements >= MONETIZATION_MIN_ENGAGEMENTS
            and engagement_rate >= float(
                MONETIZATION_MIN_ENGAGEMENT_RATE
            )
        ),
        "current": engagements,
        "required": MONETIZATION_MIN_ENGAGEMENTS,
        "rate": engagement_rate,
        "likes": likes,
        "comments": comments,
        "shares": shares,
        "views": views,
    }


def _check_original_content(user, start_date):
    """
    Initial implementation:
    require at least one published post.

    If Tribe already has an explicit original-content
    flag, replace this with that field.
    """

    exists = _get_creator_posts(
        user,
        start_date,
    ).exists()

    return exists


def _check_policy_requirements(profile):
    """
    Connect this to Tribe's moderation/policy system.

    Until that system exists, return True only if the
    account is not suspended.
    """
    return profile.status != "suspended"


def _check_fraud_requirement(user):
    """
    Backward-compatible account-safety gate.

    This checks account restrictions only. It does not detect
    fake views, engagement manipulation, or other forms of fraud.

    Full fraud assessment belongs in monetization_risk.py.
    """

    from wallets.services.monetization_risk import (
        assess_monetization_risk,
    )

    result = assess_monetization_risk(user)

    return result["decision"] == "low"


def get_monetization_eligibility(user):
    now = timezone.now()

    # Calendar-month window.
    month_start, month_end = _get_month_window(now)

    account_age = _check_account_age(
        user,
        now,
    )

    account_verified = _check_account_verified(
        user,
    )

    account_active = _check_account_active(
        user,
    )

    # Monthly views.
    views = _check_views(
        user,
        month_start,
    )

    # Monthly posts.
    posts = _check_posts(
        user,
        month_start,
    )

    # Monthly engagement.
    engagement = _check_engagement(
        user,
        month_start,
    )

    reputation_to_apply = _check_reputation_to_apply(user)

    reputation_to_activate = _check_reputation_to_activate(user)

    original_content = _check_original_content(
        user,
        month_start,
    )

    fraud_requirement = _check_fraud_requirement(
        user,
    )

    profile, _ = (
        CreatorMonetizationProfile.objects.get_or_create(
            user=user,
            defaults={
                "status": "not_eligible",
            },
        )
    )

    policy_requirements = _check_policy_requirements(
        profile,
    )

    base_criteria = {
        "accountVerified": account_verified,
        "accountAgeMet": account_age["met"],
        "minimumViewsMet": views["met"],
        "minimumPostsMet": posts["met"],
        "minimumEngagementMet": engagement["met"],
        "originalContentMet": original_content,
        "policyRequirementsMet": policy_requirements,
        "fraudRequirementsMet": fraud_requirement,
        "accountActive": account_active,
    }

    activation_criteria = {
        **base_criteria,
        "minimumReputationToActivateMet": (
            reputation_to_activate["met"]
        ),
    }

    can_apply = (
        all(base_criteria.values())
        and reputation_to_apply["met"]
    )

    is_eligible = all(base_criteria.values())
    can_activate = all(activation_criteria.values())

    return {
        "isEligible": is_eligible,
        "canActivate": can_activate,
        "canApply": can_apply,
        "criteria": base_criteria,
        "activationCriteria": activation_criteria,

        "period": {
            "startsAt": month_start.isoformat(),
            "endsAt": month_end.isoformat(),
            "type": "calendar_month",
        },

        "reputation": {
            "current": reputation_to_apply["current"],
            "applicationRequired": (
                MONETIZATION_MIN_REPUTATION_TO_APPLY
            ),
            "activationRequired": (
                MONETIZATION_MIN_REPUTATION_TO_ACTIVATE
            ),
            "applicationMet": reputation_to_apply["met"],
            "activationMet": reputation_to_activate["met"],
        },

        "progress": {
            "accountAge": {
                "current": account_age["current"],
                "required": account_age["required"],
                "met": account_age["met"],
            },

            "views": {
                "current": views["current"],
                "required": views["required"],
                "met": views["met"],
            },

            "posts": {
                "current": posts["current"],
                "required": posts["required"],
                "met": posts["met"],
            },

            "engagement": {
                "current": engagement["current"],
                "required": engagement["required"],
                "rate": engagement["rate"],
                "requiredRate": float(
                    MONETIZATION_MIN_ENGAGEMENT_RATE
                ),
                "met": engagement["met"],
            },
        },

        "requirements": {
            "minimumAccountAgeDays": (
                MONETIZATION_MIN_ACCOUNT_AGE_DAYS
            ),
            "minimumViews": (
                MONETIZATION_MIN_VIEWS
            ),
            "viewPeriodDays": (
                MONETIZATION_VIEW_PERIOD_DAYS
            ),
            "minimumPosts": (
                MONETIZATION_MIN_POSTS
            ),
            "minimumReputationToApply": (
                MONETIZATION_MIN_REPUTATION_TO_APPLY
            ),
            "minimumReputationToActivate": (
                MONETIZATION_MIN_REPUTATION_TO_ACTIVATE
            ),
            "postPeriodDays": (
                MONETIZATION_POST_PERIOD_DAYS
            ),
            "minimumEngagements": (
                MONETIZATION_MIN_ENGAGEMENTS
            ),
            "minimumEngagementRate": float(
                MONETIZATION_MIN_ENGAGEMENT_RATE
            ),
        },
    }

def get_monetization_status(user):
    """
    Calculate monetization eligibility without automatically
    approving applications or activating monetization.

    Only an authorized approval/activation process should
    move an applicant through those stages.
    """

    eligibility = get_monetization_eligibility(user)

    profile, _ = CreatorMonetizationProfile.objects.get_or_create(
        user=user,
        defaults={
            "status": "not_eligible",
        },
    )

    # Explicit suspension always takes precedence.
    if profile.status == "suspended":
        status = "suspended"

    # Preserve existing active creators.
    elif profile.status == "active":
        status = "active"

    # Never overwrite a pending application.
    elif profile.status == "pending_review":
        status = "pending_review"

    # Approval does not automatically mean activation.
    elif profile.status == "approved":
        status = "approved"

    # Calculate ordinary eligibility for users who
    # have not applied.
    elif eligibility["isEligible"]:
        status = "eligible"

        if profile.status != "eligible":
            profile.status = "eligible"

            if profile.eligible_at is None:
                profile.eligible_at = timezone.now()

            profile.save(
                update_fields=[
                    "status",
                    "eligible_at",
                    "updated_at",
                ]
            )

    else:
        status = "not_eligible"

        if profile.status != "not_eligible":
            profile.status = "not_eligible"

            profile.save(
                update_fields=[
                    "status",
                    "updated_at",
                ]
            )

    return {
        "status": status,
        "isEligible": eligibility["isEligible"],
        "canApply": (
            eligibility["canApply"]
            and status not in (
                "pending_review",
                "approved",
                "active",
                "suspended",
            )
        ),
        "isMonetized": status == "active",
        "reputation": eligibility["reputation"],
        "criteria": eligibility["criteria"],
        "progress": eligibility["progress"],
        "requirements": eligibility["requirements"],
    }