# ai/advertising/services/boost_service.py

import logging

from django.utils import timezone

from ai.advertising.models import BoostCampaign

from ai.advertising.ai.audience_filter import check_audience_eligibility
from .campaign_eligibility import check_campaign_eligibility
from .campaign_normalizer import normalize_tribe_boost_campaign
from ai.advertising.boost_rules.services.delivery import (
    campaign_delivery_limits,
    campaign_is_deliverable,
)
from ai.advertising.ai.relevance_scorer import score_campaign_relevance
from ai.advertising.ai.objective_optimizer import optimize_campaign_for_user

logger = logging.getLogger(__name__)

SERVABLE_STATUSES = {"scheduled", "active"}

SUPPORTED_PLACEMENTS = {
    "in_feed",
    "community_feed",
    "reels",
    "challenges",
    "sports",
}

DEFAULT_LIMIT = 3
MAX_LIMIT = 10


def _safe_limit(value):
    try:
        value = int(value)
    except (TypeError, ValueError, OverflowError):
        return DEFAULT_LIMIT

    return max(1, min(value, MAX_LIMIT))


def _build_user_context(user, interest_map=None):
    """Build user context, including interests and Tribe memberships."""
    from communities.models import CommunityMembership
    
    if interest_map is None:
        from notifications.recommendations.interests import get_interest_map
    
        try:
            interest_map = get_interest_map(user) or {}
        except Exception:
            logger.exception(
                "Could not load interests for user %s.",
                getattr(user, "pk", None),
            )
            interest_map = {}
    
    tribe_ids = set(
        CommunityMembership.objects.filter(
            user_id=user.pk,
            community__tribe__isnull=False,
        ).values_list(
            "community__tribe_id",
            flat=True,
        ).distinct()
    )
    
    context = {
        "country": (
            getattr(user, "country_code", "")
            or getattr(user, "country", "")
            or ""
        ),
        "age": None,
        "gender": getattr(user, "gender", "") or "",
        "tribe_ids": sorted(tribe_ids),
        "interest_map": interest_map,
        "historical_metrics": {},
    }
    
    date_of_birth = getattr(user, "date_of_birth", None)
    
    if date_of_birth:
        today = timezone.localdate()
    
        context["age"] = (
            today.year
            - date_of_birth.year
            - (
                (today.month, today.day)
                < (date_of_birth.month, date_of_birth.day)
            )
        )
    
    return context


def _campaign_post_is_eligible(campaign):
    """Verify the promoted post is approved and owned by the advertiser."""
    post = getattr(campaign, "post", None)

    if post is None:
        return False

    if getattr(post, "is_deleted", False):
        return False

    if not getattr(post, "is_approved", False):
        return False

    if getattr(post, "is_rejected", False):
        return False

    if getattr(post, "user_id", None) != getattr(
        campaign,
        "user_id",
        None,
    ):
        return False

    return True


def _boost_payment_is_confirmed(campaign):
    """
    Check the persisted payment markers.

    These fields are necessary but are not independent proof of payment.
    The authoritative boost-payment flow must verify successful TRBC spend.
    """
    transaction_id = getattr(
        campaign,
        "payment_transaction_id",
        None,
    )

    return bool(
        transaction_id
        and transaction_id.strip()
        and getattr(campaign, "paid_at", None)
    )


def _placement_is_eligible(normalized, placement):
    """Check campaign placement and reel-content restrictions."""
    placement = str(placement or "").strip().lower()

    placements = {
        str(value).strip().lower()
        for value in (normalized.placements or ())
    }

    if placement not in placements:
        return False

    if placement == "reels":
        if normalized.metadata.get("content_type") != "short_video":
            return False

        if not normalized.metadata.get("tribe_allows_reels", False):
            return False

    return True


def get_boost_candidates_for_user(
    *,
    user,
    placement,
    limit=DEFAULT_LIMIT,
    interest_map=None,
):
    """
    Return ranked, eligible Tribe Boost candidates for a feed request.

    This function selects candidates; it does not record impressions,
    reserve final delivery allowance, deduct TRBC, or update campaign spend.
    """
    placement = str(placement or "").strip().lower()
    limit = _safe_limit(limit)

    if user is None or not getattr(user, "is_authenticated", False):
        return []

    if placement not in SUPPORTED_PLACEMENTS:
        return []

    today = timezone.localdate()

    campaigns = (
        BoostCampaign.objects
        .filter(
            currency="TRBC",
            status__in=SERVABLE_STATUSES,
            start_date__lte=today,
            end_date__gte=today,
        )
        .select_related(
            "user",
            "post",
            "post__community",
            "post__community__tribe",
        )
        .order_by("-created_at")
    )

    context = _build_user_context(
        user,
        interest_map=interest_map,
    )

    eligible = []

    for campaign in campaigns.iterator(chunk_size=100):
        try:
            # 1. Enforce the existing delivery service's campaign rules.
            deliverable, delivery_reason = campaign_is_deliverable(
                campaign,
                today=today,
            )

            if not deliverable:
                logger.debug(
                    "Boost delivery check failed: campaign=%s reason=%s",
                    campaign.pk,
                    delivery_reason,
                )
                continue

            # 2. Check promoted post approval and ownership.
            if not _campaign_post_is_eligible(campaign):
                continue

            # 3. Require the persisted payment markers.
            if not _boost_payment_is_confirmed(campaign):
                continue

            # 4. Normalize the campaign for shared eligibility/scoring.
            normalized = normalize_tribe_boost_campaign(
                campaign,
                publisher="tribe",
                placement=placement,
            )

            if not _placement_is_eligible(normalized, placement):
                continue

            # 5. Apply shared campaign eligibility checks.
            result = check_campaign_eligibility(
                campaign,
                normalized,
                publisher="tribe",
                placement=placement,
                user_context=context,
                today=today,
                tribe_boost_payment_verified=(
                    _boost_payment_is_confirmed(campaign)
                ),
            )

            if not result.eligible:
                logger.debug(
                    "Boost campaign excluded: campaign=%s reasons=%s",
                    campaign.pk,
                    result.reasons,
                )
                continue

            # 6. Apply user-specific audience eligibility.
            audience_ok, audience_reason = check_audience_eligibility(
                user,
                campaign,
                today=today,
            )

            if not audience_ok:
                logger.debug(
                    "Boost audience excluded: campaign=%s reason=%s",
                    campaign.pk,
                    audience_reason,
                )
                continue

            # 7. Calculate the existing campaign delivery limits.
            delivery_limits = campaign_delivery_limits(
                campaign,
                today=today,
            )

            # 8. Score and rank eligible campaigns.
            relevance = score_campaign_relevance(
                user,
                normalized,
                interest_map=context["interest_map"],
            )

            objective_result = optimize_campaign_for_user(
                normalized,
                relevance_score=relevance,
                historical_metrics=context["historical_metrics"],
            )

            objective_score = getattr(
                objective_result,
                "score",
                0.0,
            )

            relevance_score = float(relevance or 0)
            objective_score = float(objective_score or 0)

            eligible.append({
                "campaign": campaign,
                "normalized": normalized,
                "delivery": delivery_limits,
                "relevance_score": relevance_score,
                "objective_score": objective_score,
                "selection_score": (
                    relevance_score + objective_score
                ),
            })

        except Exception:
            logger.exception(
                "Tribe Boost evaluation failed: campaign_id=%s",
                campaign.pk,
            )

    eligible.sort(
        key=lambda item: (
            -item["selection_score"],
            item["campaign"].pk,
        )
    )

    return eligible[:limit]