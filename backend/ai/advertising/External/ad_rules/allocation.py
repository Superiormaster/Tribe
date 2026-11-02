"""
Cross-platform budget allocation.

Key rule:
Every advertiser-selected placement remains eligible to serve ads,
even when the total budget cannot cover all fixed placement prices.
In that case the engine allocates a proportional share of the budget
to each selected placement; CPM and daily pacing limit delivery.

Critical payload contract:
- `selected_targets` is the preferred explicit list of all placements
  selected by the advertiser across ALL platforms.
- Alternatively, `targets` may be used if it contains that same complete
  cross-platform selected-target list.
- `pricing.targets` is used as a selected-target list only when
  PRICING_TARGETS_ARE_SELECTED is explicitly enabled.
- Never treat a general pricing catalog as advertiser authorization.
"""

from decimal import Decimal
from .config import (
    DEFAULT_PLATFORM_ORDER,
    PRICING_TARGETS_ARE_SELECTED,
)
from .normalization import (
    get_budget,
    get_campaign_id,
    get_currency,
    money,
    normalize_platform,
    normalize_text,
    to_decimal,
)
from datetime import datetime
from zoneinfo import ZoneInfo

ZERO = Decimal("0")
HUNDRED = Decimal("100")


def nigeria_today():
    """Return today's date in Nigeria's Africa/Lagos timezone."""
    return datetime.now(ZoneInfo("Africa/Lagos")).date()

def _read_target_list(campaign):
    if not isinstance(campaign, dict):
        return [], "invalid_campaign"

    # Preferred explicit API contract.
    targets = campaign.get("selected_targets")
    if isinstance(targets, list):
        return targets, "selected_targets"

    # Use `targets` only when central API guarantees this is the complete
    # advertiser-selected list, not merely the requested placement.
    targets = campaign.get("targets")
    if isinstance(targets, list) and campaign.get("targets_scope") == "all_selected":
        return targets, "targets"

    # Optional compatibility mode; enable only if pricing.targets really
    # contains selected placements and not every available catalog price.
    if PRICING_TARGETS_ARE_SELECTED:
        pricing = campaign.get("pricing")
        if isinstance(pricing, dict) and isinstance(pricing.get("targets"), list):
            return pricing["targets"], "pricing.targets"

    return [], "missing_selected_targets"


def normalize_selected_placements(campaign):
    """
    Return validated advertiser-selected placements.

    Each target must contain platform, placement, placement_price and
    a currency matching the campaign budget currency.
    Duplicate platform/placement pairs are removed.
    """
    raw_targets, source = _read_target_list(campaign)
    campaign_currency = get_currency(campaign)
    placements = []
    errors = []
    seen = set()

    for index, target in enumerate(raw_targets):
        if not isinstance(target, dict):
            errors.append({"index": index, "reason": "target_not_object"})
            continue

        platform = normalize_platform(target.get("platform"))
        placement = normalize_text(target.get("placement"))
        price = to_decimal(
            target.get("placement_price", target.get("price"))
        )
        currency = str(
            target.get("currency") or campaign_currency
        ).strip().upper()

        if platform not in {"tribe", "superior-news"}:
            errors.append({"index": index, "reason": "unsupported_platform"})
            continue
        if not placement:
            errors.append({"index": index, "reason": "missing_placement"})
            continue
        if price is None or price <= ZERO:
            errors.append({
                "index": index,
                "platform": platform,
                "placement": placement,
                "reason": "missing_or_invalid_price",
            })
            continue
        if currency != campaign_currency:
            errors.append({
                "index": index,
                "platform": platform,
                "placement": placement,
                "reason": "currency_mismatch",
                "target_currency": currency,
                "campaign_currency": campaign_currency,
            })
            continue

        key = (platform, placement)
        if key in seen:
            continue
        seen.add(key)

        placements.append({
            "platform": platform,
            "placement": placement,
            "price": price,
            "currency": currency,
        })

    return {
        "placements": placements,
        "errors": errors,
        "source": source,
        "currency": campaign_currency,
    }


def calculate_platform_budgets(campaign, selected_placements=None):
    """
    Split the campaign budget proportionally across platforms based on
    the sum of selected fixed placement prices on each platform.

    Example: selected price totals are Superior News ₦300k and Tribe
    ₦200k, with a ₦250k budget. Superior News receives ₦150k and Tribe
    receives ₦100k. This happens BEFORE Tribe filters the Superior News
    placements out of its own ad-serving response.

    The allocation is a budget envelope; it is not proof of payment.
    """
    budget = get_budget(campaign)
    campaign_id = get_campaign_id(campaign)
    currency = get_currency(campaign)

    if budget is None:
        return {
            "success": False,
            "campaign_id": campaign_id,
            "currency": currency,
            "error": "Campaign budget is missing, invalid, or negative.",
        }

    if selected_placements is None:
        normalized = normalize_selected_placements(campaign)
        selected_placements = normalized["placements"]
        errors = normalized["errors"]
        source = normalized["source"]
    else:
        errors = []
        source = "provided"

    if not selected_placements:
        return {
            "success": False,
            "campaign_id": campaign_id,
            "currency": currency,
            "budget": money(budget),
            "error": (
                "No complete selected-placement list was supplied. "
                "Do not allocate using the general catalog."
            ),
            "target_source": source,
            "target_errors": errors,
        }

    platform_costs = {}
    for item in selected_placements:
        platform = normalize_platform(item["platform"])
        price = to_decimal(item.get("price", item.get("placement_price")))
        if price is None:
            continue
        platform_costs[platform] = platform_costs.get(platform, ZERO) + price

    total_selected_cost = sum(platform_costs.values(), ZERO)
    if total_selected_cost <= ZERO:
        return {
            "success": False,
            "campaign_id": campaign_id,
            "currency": currency,
            "error": "Selected placement total must be greater than zero.",
            "target_source": source,
            "target_errors": errors,
        }

    platform_budgets = {}
    for platform, fixed_cost in platform_costs.items():
        # Proportional allocation means all platforms with selected
        # placements receive a budget share, even if budget < total cost.
        platform_budgets[platform] = budget * fixed_cost / total_selected_cost

    # Correct Decimal rounding drift by assigning the tiny remainder to
    # the platform with the largest selected cost.
    allocated_sum = sum(platform_budgets.values(), ZERO)
    remainder = budget - allocated_sum
    if remainder:
        largest_platform = max(platform_costs, key=platform_costs.get)
        platform_budgets[largest_platform] += remainder

    return {
        "success": True,
        "campaign_id": campaign_id,
        "currency": currency,
        "budget": money(budget),
        "selected_placement_total": money(total_selected_cost),
        "budget_covers_all_fixed_prices": budget >= total_selected_cost,
        "budget_shortfall_vs_fixed_prices": money(
            max(ZERO, total_selected_cost - budget)
        ),
        "platforms": {
            platform: {
                "selected_fixed_price_total": money(platform_costs[platform]),
                "budget_allocation": money(platform_budgets[platform]),
                "allocation_share_percent": money(
                    platform_costs[platform] / total_selected_cost * HUNDRED
                ),
                "budget_is_confirmed_payment": False,
            }
            for platform in platform_costs
        },
        "total_allocated_budget": money(
            sum(platform_budgets.values(), ZERO)
        ),
        "unallocated_budget": money(
            budget - sum(platform_budgets.values(), ZERO)
        ),
        "target_source": source,
        "target_errors": errors,
        "allocation_method": "proportional_to_selected_fixed_placement_prices",
    }