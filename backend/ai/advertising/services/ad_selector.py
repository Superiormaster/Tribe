"""
Shared campaign selector for Superior Ads and Tribe Boost.

Supports:
- Existing SQLAlchemy campaign models through select_campaigns().
- Existing Django feed integration through select_combined_campaigns().
- Flask-sourced Boost candidate dictionaries.
- Shared audience filtering, relevance scoring and objective ranking.

Financial accounting and tracking remain source-specific.

IMPORTANT:
- This selector does not record impressions or spend TRBC.
- Flask remains authoritative for Boost budget and delivery accounting.
- The caller must enforce authoritative delivery allowance before serving.
"""

import logging
from datetime import date
from decimal import Decimal, InvalidOperation

from .campaign_normalizer import (
    CAMPAIGN_TYPE_ADVERTISING,
    CAMPAIGN_TYPE_TRIBE_BOOST,
    normalize_campaign,
    CampaignNormalizationError,
)

from .campaign_eligibility import check_campaign_eligibility

logger = logging.getLogger(__name__)

DEFAULT_LIMIT = 3
MAX_LIMIT = 10

SUPPORTED_PLACEMENTS = {
    "in_feed",
    "community_feed",
    "reels",
    "challenges",
    "sports",
}

BOOST_SOURCE = "tribe_boost"
BOOST_CURRENCY = "TRBC"

BOOST_OBJECTIVES = {
    "engagement": "engagements",
    "reach": "unique_reach",
    "traffic": "qualified_views",
}


def _normalize_text(value):
    if value is None:
        return ""

    return " ".join(str(value).strip().casefold().split())


def _safe_limit(value):
    try:
        value = int(value)
    except (TypeError, ValueError):
        return DEFAULT_LIMIT

    return max(0, min(value, MAX_LIMIT))


def _get(value, *names, default=None):
    """Read a field from either a dictionary or an object."""
    for name in names:
        if isinstance(value, dict):
            result = value.get(name)
        else:
            result = getattr(value, name, None)

        if result is not None:
            return result

    return default


def _safe_score(value):
    """Convert a score to a finite Decimal-compatible number."""
    try:
        score = Decimal(str(value))
    except (InvalidOperation, TypeError, ValueError):
        return 0.0

    if not score.is_finite():
        return 0.0

    return float(score)


def _campaign_id(campaign):
    return _get(
        campaign,
        "campaign_id",
        "tribe_campaign_id",
        "id",
        "reference",
        default="",
    )


def _campaign_reference(campaign):
    return str(
        _get(
            campaign,
            "reference",
            "campaign_id",
            "tribe_campaign_id",
            "id",
            default="",
        )
    )


def _boost_placement_allowed(campaign, placement):
    """
    Check placement against explicit Boost restrictions when supplied.

    The Flask candidate response should provide placements if a campaign
    is restricted to particular feed surfaces. If placements are absent,
    do not infer an unsupported restriction here; the caller must still
    validate the actual post content for the requested placement.
    """
    placements = _get(campaign, "placements")

    if placements is None:
        placements = _get(
            _get(campaign, "delivery_config", default={}),
            "placements",
        )

    if placements is None:
        return True

    if isinstance(placements, str):
        placements = [placements]

    if not isinstance(placements, (list, tuple, set)):
        return False

    normalized = {
        _normalize_text(item)
        for item in placements
        if item is not None
    }

    return placement in normalized


def _boost_has_valid_objective(campaign):
    objective = _normalize_text(
        _get(campaign, "objective")
    )

    currency = str(
        _get(campaign, "currency", default="")
    ).strip().upper()

    if objective not in BOOST_OBJECTIVES:
        return False

    if currency != BOOST_CURRENCY:
        return False

    if _get(campaign, "budget_trbc") is None:
        return False

    if _get(campaign, "spent_trbc") is None:
        return False

    return True


def _boost_is_servable(campaign, placement):
    """
    Validate the basic shape of a Flask-sourced Boost candidate.

    This is not a substitute for the Flask service's authoritative
    budget, schedule and delivery-allowance checks.
    """
    if not isinstance(campaign, dict):
        return False

    if campaign.get("source") != BOOST_SOURCE:
        return False

    if not _campaign_reference(campaign):
        return False

    if not _boost_has_valid_objective(campaign):
        return False

    if not _boost_placement_allowed(campaign, placement):
        return False

    status = _normalize_text(campaign.get("status"))

    if status and status not in {"accepted", "scheduled", "active"}:
        return False

    post = campaign.get("post")

    if not isinstance(post, dict):
        return False

    if not _get(post, "id", "post_id", default=campaign.get("tribe_post_id")):
        return False

    # Reels must actually contain a reel/short-video post.
    if placement == "reels":
        content_type = _normalize_text(
            _get(
                post,
                "content_type",
                default=campaign.get("content_type", ""),
            )
        )

        if content_type not in {"reel", "reels", "short_video"}:
            return False

    return True


def _serialize_campaign(campaign, campaign_type, serializer):
    if serializer is None:
        if isinstance(campaign, dict):
            result = dict(campaign)
        else:
            raise ValueError(
                f"Missing serializer for {campaign_type}."
            )
    else:
        result = serializer(campaign)

    if not isinstance(result, dict):
        raise ValueError(
            f"{campaign_type} serializer must return a dictionary."
        )

    result = dict(result)
    result["campaign_type"] = campaign_type
    result["tracking_system"] = (
        "superior_ads"
        if campaign_type == CAMPAIGN_TYPE_ADVERTISING
        else "tribe_boost"
    )

    return result


def _score_campaign(
    campaign,
    *,
    user,
    user_context,
    relevance_scorer,
    objective_optimizer,
):
    """
    Apply the project's scoring functions without assuming that their
    signatures are identical.

    Preferred callable signatures:
      relevance_scorer(user, campaign, interest_map=...)
      objective_optimizer(campaign, relevance_score=...)

    The caller can wrap existing functions in adapters if necessary.
    """
    relevance = 0.0
    objective_score = 0.0

    if relevance_scorer is not None:
        relevance = _safe_score(
            relevance_scorer(
                user,
                campaign,
                interest_map=user_context.get("interest_map"),
            )
        )

    if objective_optimizer is not None:
        result = objective_optimizer(
            campaign,
            relevance_score=relevance,
            historical_metrics=user_context.get(
                "historical_metrics", {}
            ),
        )

        # Some optimizers return a score, others return a structured
        # result. Support numeric results and common score dictionaries.
        if isinstance(result, dict):
            result = result.get(
                "score",
                result.get("optimization_score", 0),
            )

        objective_score = _safe_score(result)

    return relevance, objective_score


def _rank_candidates(
    candidates,
    *,
    user,
    user_context,
    relevance_scorer,
    objective_optimizer,
):
    ranked = []

    for campaign in candidates:
        try:
            relevance, objective_score = _score_campaign(
                campaign,
                user=user,
                user_context=user_context,
                relevance_scorer=relevance_scorer,
                objective_optimizer=objective_optimizer,
            )
        except Exception:
            logger.exception(
                "Campaign scoring failed: reference=%s",
                _campaign_reference(campaign),
            )
            continue

        result = dict(campaign)
        result["_relevance_score"] = relevance
        result["_objective_score"] = objective_score
        result["_selection_score"] = relevance + objective_score
        ranked.append(result)

    ranked.sort(
        key=lambda item: (
            item.get("_selection_score", 0.0),
            str(item.get("campaign_type", "")),
            str(item.get("reference", item.get("id", ""))),
        ),
        reverse=True,
    )

    return ranked


def select_combined_campaigns(
    *,
    advertising_campaigns,
    boost_campaigns,
    publisher,
    placement,
    user=None,
    user_context=None,
    limit=DEFAULT_LIMIT,
    today=None,
    advertising_serializer=None,
    boost_serializer=None,
    audience_checker=None,
    relevance_scorer=None,
    objective_optimizer=None,
):
    """
    Merge already-fetched advertising and Boost candidates.

    Use this entry point from the existing Django feed integration.

    advertising_campaigns:
        Already-selected ordinary Superior Ads dictionaries/objects.

    boost_campaigns:
        Dictionaries returned by get_boost_campaign_list().

    audience_checker:
        Optional callable accepting (user, campaign), returning either
        bool or (bool, reason). Use the project's check_audience_eligibility
        through a small adapter.

    IMPORTANT:
        The caller must ensure that ordinary advertising candidates have
        passed their existing delivery checks and Boost candidates have
        passed authoritative Flask delivery-allowance checks.
    """
    placement = _normalize_text(placement)
    publisher = _normalize_text(publisher)
    limit = _safe_limit(limit)
    today = today or date.today()
    user_context = dict(user_context or {})

    if limit == 0 or placement not in SUPPORTED_PLACEMENTS:
        return []

    candidates = []
    seen = set()

    for campaign in advertising_campaigns or []:
        try:
            serialized = _serialize_campaign(
                campaign,
                CAMPAIGN_TYPE_ADVERTISING,
                advertising_serializer,
            )
        except Exception:
            logger.exception("Could not serialize Superior Ads campaign.")
            continue

        reference = _campaign_reference(serialized)
        key = (CAMPAIGN_TYPE_ADVERTISING, reference)

        if key in seen:
            continue

        seen.add(key)
        serialized.setdefault("publisher", publisher)
        serialized.setdefault("placement", placement)
        candidates.append(serialized)

    for campaign in boost_campaigns or []:
        if not _boost_is_servable(campaign, placement):
            continue

        if audience_checker is not None:
            try:
                audience_result = audience_checker(user, campaign)

                if isinstance(audience_result, tuple):
                    allowed = bool(audience_result[0])
                else:
                    allowed = bool(audience_result)

                if not allowed:
                    continue
            except Exception:
                logger.exception(
                    "Boost audience check failed: reference=%s",
                    _campaign_reference(campaign),
                )
                continue

        try:
            serialized = _serialize_campaign(
                campaign,
                CAMPAIGN_TYPE_TRIBE_BOOST,
                boost_serializer,
            )
        except Exception:
            logger.exception(
                "Could not serialize Boost campaign: reference=%s",
                _campaign_reference(campaign),
            )
            continue

        reference = _campaign_reference(serialized)
        key = (CAMPAIGN_TYPE_TRIBE_BOOST, reference)

        if key in seen:
            continue

        seen.add(key)
        serialized.setdefault("publisher", publisher)
        serialized.setdefault("placement", placement)
        serialized.setdefault("objective_metric", BOOST_OBJECTIVES[
            _normalize_text(serialized.get("objective"))
        ])
        serialized.setdefault("currency", BOOST_CURRENCY)
        candidates.append(serialized)

    ranked = _rank_candidates(
        candidates,
        user=user,
        user_context=user_context,
        relevance_scorer=relevance_scorer,
        objective_optimizer=objective_optimizer,
    )

    selected = ranked[:limit]

    logger.info(
        "Combined campaign selection: publisher=%s placement=%s "
        "ordinary=%s boosts=%s candidates=%s selected=%s",
        publisher,
        placement,
        sum(
            item.get("campaign_type") == CAMPAIGN_TYPE_ADVERTISING
            for item in candidates
        ),
        sum(
            item.get("campaign_type") == CAMPAIGN_TYPE_TRIBE_BOOST
            for item in candidates
        ),
        len(candidates),
        len(selected),
    )

    return selected


def _get_campaign_candidates(model, *, allowed_statuses, today):
    query = model.query.filter(
        model.status.in_(allowed_statuses)
    )
    return query.all()


def _eligible_candidates(
    campaigns,
    *,
    campaign_type,
    publisher,
    placement,
    user_context,
    today,
):
    eligible = []

    for campaign_obj in campaigns:
        try:
            normalized = normalize_campaign(
                campaign_obj,
                campaign_type=campaign_type,
                publisher=publisher,
                placement=placement,
            )

            result = check_campaign_eligibility(
                campaign_obj,
                normalized,
                publisher=publisher,
                placement=placement,
                user_context=user_context,
                today=today,
            )
        except CampaignNormalizationError:
            logger.exception(
                "Campaign normalization failed: type=%s id=%s",
                campaign_type,
                getattr(campaign_obj, "id", None),
            )
            continue
        except Exception:
            logger.exception(
                "Campaign eligibility failed: type=%s id=%s",
                campaign_type,
                getattr(campaign_obj, "id", None),
            )
            continue

        if not result.eligible:
            continue

        eligible.append({
            "object": campaign_obj,
            "normalized": normalized,
            "campaign_type": campaign_type,
        })

    return eligible


def select_campaigns(
    *,
    AdvertisingCampaign,
    TribeBoostCampaign,
    advertising_serializer,
    boost_serializer,
    publisher,
    placement,
    user_context=None,
    limit=DEFAULT_LIMIT,
    today=None,
    relevance_scorer=None,
    objective_optimizer=None,
):
    """
    Backwards-compatible local-model selector.

    This mode expects both SQLAlchemy models and is not the entry point
    for Flask-sourced Boost campaigns in the Django feed.
    """
    placement = _normalize_text(placement)
    publisher = _normalize_text(publisher)
    limit = _safe_limit(limit)

    if limit == 0 or placement not in SUPPORTED_PLACEMENTS:
        return []

    today = today or date.today()
    user_context = user_context or {}

    try:
        advertising_objects = _get_campaign_candidates(
            AdvertisingCampaign,
            allowed_statuses={"active"},
            today=today,
        )
    except Exception:
        logger.exception("Could not fetch Superior Ads campaigns.")
        advertising_objects = []

    try:
        boost_objects = _get_campaign_candidates(
            TribeBoostCampaign,
            allowed_statuses={"accepted", "scheduled", "active"},
            today=today,
        )
    except Exception:
        logger.exception("Could not fetch Tribe Boost campaigns.")
        boost_objects = []

    eligible = (
        _eligible_candidates(
            advertising_objects,
            campaign_type=CAMPAIGN_TYPE_ADVERTISING,
            publisher=publisher,
            placement=placement,
            user_context=user_context,
            today=today,
        )
        + _eligible_candidates(
            boost_objects,
            campaign_type=CAMPAIGN_TYPE_TRIBE_BOOST,
            publisher=publisher,
            placement=placement,
            user_context=user_context,
            today=today,
        )
    )

    serialized = []

    for item in eligible:
        campaign_type = item["campaign_type"]
        serializer = (
            advertising_serializer
            if campaign_type == CAMPAIGN_TYPE_ADVERTISING
            else boost_serializer
        )

        try:
            result = _serialize_campaign(
                item["object"],
                campaign_type,
                serializer,
            )
        except Exception:
            logger.exception("Campaign serialization failed.")
            continue

        serialized.append(result)

    ranked = _rank_candidates(
        serialized,
        user=None,
        user_context=user_context,
        relevance_scorer=relevance_scorer,
        objective_optimizer=objective_optimizer,
    )

    return ranked[:limit]

def select_combined_django_campaigns(
    *,
    advertising_campaigns,
    boost_candidates,
    publisher,
    placement,
    limit=DEFAULT_LIMIT,
    advertising_serializer=None,
):
    """
    Combine existing Superior Ads dictionaries with eligible Django
    Tribe Boost candidates.

    Boost candidates must already have passed campaign eligibility,
    audience filtering and source-specific scoring in boost_service.

    This function does not authorize final delivery or spend TRBC.
    """
    placement = _normalize_text(placement)
    publisher = _normalize_text(publisher)
    limit = _safe_limit(limit)

    if limit == 0 or placement not in SUPPORTED_PLACEMENTS:
        return []

    combined = []
    seen = set()

    # Preserve the existing Superior Ads selection path.
    for ad in advertising_campaigns or []:
        if not isinstance(ad, dict):
            continue

        item = dict(ad)
        item["campaign_type"] = CAMPAIGN_TYPE_ADVERTISING
        item["tracking_system"] = "superior_ads"
        item.setdefault("publisher", publisher)
        item.setdefault("placement", placement)

        reference = _campaign_reference(item)
        key = (CAMPAIGN_TYPE_ADVERTISING, reference)

        if key in seen:
            continue

        seen.add(key)
        combined.append(item)

    # Add locally stored Django Boost campaigns.
    for candidate in boost_candidates or []:
        campaign = candidate.get("campaign")
        normalized = candidate.get("normalized")

        if campaign is None or normalized is None:
            continue

        try:
            item = {
                "id": campaign.pk,
                "reference": str(campaign.pk),
                "campaign_type": CAMPAIGN_TYPE_TRIBE_BOOST,
                "tracking_system": "tribe",
                "publisher": publisher,
                "placement": placement,
                "objective": normalized.objective,
                "delivery": candidate.get("delivery", {}),
                "currency": normalized.currency,
                "budget_trbc": str(normalized.budget),
                "spent_trbc": str(normalized.spent),
                "selection_score": candidate.get(
                    "selection_score",
                    0.0,
                ),
                "relevance_score": candidate.get(
                    "relevance_score",
                    0.0,
                ),
                "objective_score": candidate.get(
                    "objective_score",
                    0.0,
                ),
                "post": {
                    "id": campaign.post_id,
                    "content_type": campaign.post.content_type,
                    "caption": campaign.post.caption or "",
                },
            }

            reference = _campaign_reference(item)
            key = (CAMPAIGN_TYPE_TRIBE_BOOST, reference)

            if key in seen:
                continue

            seen.add(key)
            combined.append(item)

        except Exception:
            logger.exception(
                "Could not serialize Django Boost candidate: campaign_id=%s",
                getattr(campaign, "pk", None),
            )

    combined.sort(
        key=lambda item: (
            -_safe_score(item.get("selection_score", 0)),
            str(item.get("campaign_type", "")),
            str(item.get("reference", "")),
        )
    )

    return combined[:limit]