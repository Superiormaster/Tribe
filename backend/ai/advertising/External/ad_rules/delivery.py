"""CPM-based advertising delivery estimates."""

from decimal import Decimal, ROUND_DOWN, ROUND_HALF_UP

from .normalization import (
    normalize_platform,
    normalize_text,
    to_decimal,
)
from .config import CPM_RATES

ZERO = Decimal("0")
THOUSAND = Decimal("1000")


def get_cpm_rate(
    *,
    platform,
    placement,
    cpm_rates=None,
):
    """
    Return the configured CPM for a platform/placement.

    Example:
        get_cpm_rate(platform="tribe", placement="sports")
        -> Decimal("7000")
    """
    rates = CPM_RATES if cpm_rates is None else cpm_rates

    normalized_platform = normalize_platform(platform)
    normalized_placement = normalize_text(placement)

    platform_rates = rates.get(normalized_platform)

    if not isinstance(platform_rates, dict):
        return None

    # Match normalized placement names so capitalization and
    # surrounding whitespace do not cause failed lookups.
    for configured_placement, configured_cpm in platform_rates.items():
        if normalize_text(configured_placement) == normalized_placement:
            cpm = to_decimal(configured_cpm)

            if cpm is not None and cpm > ZERO:
                return cpm

    return None


def estimate_impressions(
    delivery_budget,
    *,
    platform,
    placement,
    cpm_rates=None,
):
    """
    Estimate the total impressions supported by an allocated budget.

    Formula:
        impressions = budget / CPM * 1000

    Returns None when the budget or CPM is invalid.
    """
    budget = to_decimal(delivery_budget)

    cpm = get_cpm_rate(
        platform=platform,
        placement=placement,
        cpm_rates=cpm_rates,
    )

    if budget is None or budget <= ZERO:
        return None

    if cpm is None or cpm <= ZERO:
        return None

    estimated = (budget / cpm) * THOUSAND

    # Do not estimate more impressions than the budget supports.
    return int(
        estimated.quantize(
            Decimal("1"),
            rounding=ROUND_DOWN,
        )
    )


def estimate_reach(
    impressions,
    average_frequency=None,
):
    """
    Estimate unique reach from impressions and average frequency.

    Reach is a forecast, not an impression cap.
    """
    if impressions is None:
        return None

    try:
        impression_count = int(impressions)
    except (TypeError, ValueError):
        return None

    if impression_count < 0:
        return None

    frequency = to_decimal(average_frequency)

    if frequency is None or frequency <= ZERO:
        return None

    estimated = Decimal(impression_count) / frequency

    return int(
        estimated.quantize(
            Decimal("1"),
            rounding=ROUND_HALF_UP,
        )
    )