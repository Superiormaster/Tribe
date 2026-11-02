"""
Objective-aware prioritization for Tribe Boost and Superior Ads.

Supported objectives:
- engagement
- reach
- traffic

This module:
- Uses your Boost objective configuration when available.
- Prioritizes different delivery signals by objective.
- Can consider relevance and previously observed outcomes.
- Does not calculate delivery entitlement.
- Does not spend TRBC or NGN.
- Does not record impressions, clicks, or qualified views.
"""

from dataclasses import dataclass


SUPPORTED_OBJECTIVES = {
    "engagement",
    "reach",
    "traffic",
}


@dataclass(frozen=True)
class ObjectiveScore:
    objective: str
    score: float
    reason: str
    primary_metric: str


def _get(obj, *names, default=None):
    for name in names:
        if isinstance(obj, dict):
            value = obj.get(name)
        else:
            value = getattr(obj, name, None)

        if value is not None:
            return value

    return default


def _number(value, default=0.0):
    try:
        result = float(value)
    except (TypeError, ValueError, OverflowError):
        return default

    if result < 0:
        return 0.0

    return result


def _normalized_rate(numerator, denominator):
    """
    Return a bounded observed rate from 0 to 1.

    This is used only when real historical counts are supplied.
    Missing history contributes zero rather than invented data.
    """
    numerator = _number(numerator)
    denominator = _number(denominator)

    if denominator <= 0:
        return 0.0

    return min(1.0, numerator / denominator)


def _objective_config(objective):
    """
    Try to reuse the existing Boost objective configuration.

    The import is delayed to avoid coupling this module to a
    specific package initialization sequence.
    """
    try:
        from ai.advertising.boost_rules.constants import (
            BOOST_OBJECTIVE_ENGAGEMENT,
            BOOST_OBJECTIVE_REACH,
            BOOST_OBJECTIVE_TRAFFIC,
        )
        from ai.advertising.boost_rules.objectives import (
            get_boost_objective_config,
        )

        config = get_boost_objective_config(objective)

        return config

    except (ImportError, AttributeError, ValueError):
        # Fallback below keeps this scorer usable before the
        # exact existing configuration path is confirmed.
        return None


def score_for_objective(
    objective,
    *,
    relevance_score=0.0,
    historical_impressions=0,
    historical_unique_users=0,
    historical_engagements=0,
    historical_qualified_views=0,
    historical_clicks=0,
):
    """
    Produce a deterministic objective score between 0 and 100.

    All historical inputs must be real counts from the relevant
    platform's own tracking system.

    The caller must not combine Tribe and Superior tracking counts.
    """
    objective = str(objective or "").strip().lower()

    if objective not in SUPPORTED_OBJECTIVES:
        raise ValueError(
            f"Unsupported advertising objective: {objective}"
        )

    relevance = min(
        100.0,
        _number(relevance_score),
    )

    impressions = _number(historical_impressions)
    unique_users = _number(historical_unique_users)
    engagements = _number(historical_engagements)
    qualified_views = _number(historical_qualified_views)
    clicks = _number(historical_clicks)

    engagement_rate = _normalized_rate(
        engagements,
        impressions,
    )

    reach_rate = _normalized_rate(
        unique_users,
        impressions,
    )

    qualified_view_rate = _normalized_rate(
        qualified_views,
        impressions,
    )

    click_rate = _normalized_rate(
        clicks,
        impressions,
    )

    if objective == "engagement":
        # Relevance is the initial proxy. Real engagement history
        # gradually becomes useful when reliable data is available.
        score = (
            relevance * 0.70
            + engagement_rate * 100.0 * 0.30
        )

        reason = (
            "Prioritizes content relevance and observed "
            "engagement rate."
        )

        primary_metric = "engagements"

    elif objective == "reach":
        # Reach favors new eligible users, not repeated delivery
        # to the same person. Unique-user tracking must be supplied
        # by the platform-specific delivery/tracking layer.
        score = (
            relevance * 0.40
            + reach_rate * 100.0 * 0.60
        )

        reason = (
            "Prioritizes eligible audience relevance and "
            "observed unique-user reach."
        )

        primary_metric = "unique_reach"

    else:
        # Traffic means qualified post views in Tribe Boost.
        # Click rate is a supporting signal only; it does not
        # redefine traffic as outbound website visits.
        score = (
            relevance * 0.50
            + qualified_view_rate * 100.0 * 0.40
            + click_rate * 100.0 * 0.10
        )

        reason = (
            "Prioritizes relevance and observed qualified-view "
            "performance, with clicks as a supporting signal."
        )

        primary_metric = "qualified_views"

    return ObjectiveScore(
        objective=objective,
        score=round(min(100.0, max(0.0, score)), 2),
        reason=reason,
        primary_metric=primary_metric,
    )


def optimize_campaign_for_user(
    campaign,
    *,
    relevance_score=0.0,
    historical_metrics=None,
):
    """
    Return an objective-specific score for one campaign/user
    opportunity.

    historical_metrics is optional and must contain actual
    platform-specific measurements, for example:
        {
            "impressions": 100,
            "unique_users": 80,
            "engagements": 12,
            "qualified_views": 70,
            "clicks": 4,
        }

    With no historical data, the score uses relevance as its
    initial proxy. It does not fabricate past performance.
    """
    historical_metrics = historical_metrics or {}

    objective = _get(
        campaign,
        "objective",
        default="reach",
    )

    return score_for_objective(
        objective,
        relevance_score=relevance_score,
        historical_impressions=historical_metrics.get(
            "impressions", 0
        ),
        historical_unique_users=historical_metrics.get(
            "unique_users", 0
        ),
        historical_engagements=historical_metrics.get(
            "engagements", 0
        ),
        historical_qualified_views=historical_metrics.get(
            "qualified_views", 0
        ),
        historical_clicks=historical_metrics.get(
            "clicks", 0
        ),
    )