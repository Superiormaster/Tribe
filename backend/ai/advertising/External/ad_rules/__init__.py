"""Public API for advertising allocation and delivery rules."""

from .allocation import (
    calculate_platform_budgets,
    normalize_selected_placements,
)

from .pacing import (
    nigeria_today,
)

__all__ = [
    "build_campaign_allocation",
    "calculate_platform_budgets",
    "normalize_selected_placements",
    "calculate_daily_pacing",
    "is_placement_delivery_allowed",
    "nigeria_today",
]