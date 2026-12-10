from decimal import Decimal, ROUND_HALF_UP


# ============================================================
# FOOTBALL CHALLENGE PARTICIPATION
# ============================================================

FOOTBALL_PARTICIPATION_MODES = {
    "free": {
        "label": "Free",
        "description": (
            "Earn points for correct predictions. "
            "No TRBC reward is available."
        ),
        "requires_entry_amount": False,
        "earns_trbc": False,
    },
    "trbc": {
        "label": "TRBC",
        "description": (
            "Earn points for correct predictions and a TRBC "
            "reward when all selected predictions are correct."
        ),
        "requires_entry_amount": True,
        "earns_trbc": True,
    },
}


# ============================================================
# CONFIGURABLE ENTRY AND REWARD LIMITS
# ============================================================

FOOTBALL_REWARD_LIMITS = {
    # Minimum and maximum participant entry amount.
    "min_entry": Decimal("10"),
    "max_entry": Decimal("1000"),

    # Minimum and maximum total TRBC reward.
    "min_reward": Decimal("10"),
    "max_reward": Decimal("2000"),

    # Maximum combined reward multiplier.
    "max_multiplier": Decimal("2.0"),

    # Bonus added for each additional selected prediction.
    # This is a platform reward rule, not football odds.
    "additional_selection_bonus": Decimal("0.10"),

    # Decimal precision for TRBC amounts.
    "decimal_places": 2,
}


# ============================================================
# FOOTBALL SELECTION RULES
# ============================================================

FOOTBALL_SELECTION_RULES = {
    "result": {
        "label": "Match Result",
        "description": (
            "Predict whether the home team wins, "
            "the match draws, or the away team wins."
        ),
        "points": Decimal("3"),
        "base_multiplier": Decimal("1.0"),
    },

    "exact_score": {
        "label": "Exact Score",
        "description": "Predict the exact final score.",
        "points": Decimal("5"),
        "bonus_points": Decimal("3"),
        "base_multiplier": Decimal("2.0"),
    },

    "both_teams_score": {
        "label": "Both Teams To Score",
        "description": "Predict whether both teams will score.",
        "points": Decimal("5"),
        "base_multiplier": Decimal("1.3"),
    },

    "total_goals": {
        "label": "Total Goals",
        "description": "Predict the total number of goals.",
        "points": Decimal("5"),
        "base_multiplier": Decimal("1.5"),
    },
}


FOOTBALL_SELECTION_ORDER = [
    "result",
    "exact_score",
    "total_goals",
    "both_teams_score",
]


# ============================================================
# CONFIGURATION HELPERS
# ============================================================

def get_selection_rule(selection_type):
    """
    Return the configured rule for a selection type.
    """
    return FOOTBALL_SELECTION_RULES.get(selection_type)


def get_participation_mode(mode):
    """
    Return the configured participation mode.
    """
    return FOOTBALL_PARTICIPATION_MODES.get(mode)


def get_entry_limits():
    """
    Return the configured participant entry limits.
    """
    return {
        "min_entry": FOOTBALL_REWARD_LIMITS["min_entry"],
        "max_entry": FOOTBALL_REWARD_LIMITS["max_entry"],
    }


def get_reward_limits():
    """
    Return the configured TRBC reward limits.
    """
    return {
        "min_reward": FOOTBALL_REWARD_LIMITS["min_reward"],
        "max_reward": FOOTBALL_REWARD_LIMITS["max_reward"],
        "max_multiplier": FOOTBALL_REWARD_LIMITS["max_multiplier"],
        "additional_selection_bonus": (
            FOOTBALL_REWARD_LIMITS[
                "additional_selection_bonus"
            ]
        ),
    }


def _get_quantizer():
    """
    Return the configured decimal precision.
    """
    decimal_places = FOOTBALL_REWARD_LIMITS["decimal_places"]

    if not isinstance(decimal_places, int) or decimal_places < 0:
        raise ValueError(
            "decimal_places must be a non-negative integer."
        )

    return Decimal("1").scaleb(-decimal_places)


def _quantize_amount(amount):
    """
    Round a TRBC amount to the configured decimal precision.
    """
    return Decimal(str(amount)).quantize(
        _get_quantizer(),
        rounding=ROUND_HALF_UP,
    )


# ============================================================
# POINT CALCULATION
# ============================================================

def calculate_max_points(selections):
    """
    Calculate the maximum points available for the selected
    prediction types.

    This is independent of participation mode and TRBC rewards.
    """
    total = Decimal("0")

    for selection in selections:
        rule = get_selection_rule(selection)

        if rule is None:
            raise ValueError(
                f"Unsupported football selection: {selection}"
            )

        total += rule["points"]
        total += rule.get("bonus_points", Decimal("0"))

    return total


# ============================================================
# INDIVIDUAL SELECTION MULTIPLIER
# ============================================================

def get_effective_multiplier(selection_type):
    """
    Return the configured difficulty multiplier for one
    prediction type.

    This is a difficulty value used by Tribe's reward formula.
    It is not a real-world football odd or probability.

    The hardest configured prediction has the highest
    effective multiplier.
    """
    rule = get_selection_rule(selection_type)

    if rule is None:
        raise ValueError(
            f"Unsupported football selection: {selection_type}"
        )

    configured_max_multiplier = FOOTBALL_REWARD_LIMITS[
        "max_multiplier"
    ]

    if configured_max_multiplier < Decimal("1"):
        raise ValueError(
            "max_multiplier must be at least 1."
        )

    base_multiplier = rule["base_multiplier"]

    if base_multiplier <= 0:
        raise ValueError(
            "Selection base_multiplier must be greater than zero."
        )

    highest_base_multiplier = max(
        item["base_multiplier"]
        for item in FOOTBALL_SELECTION_RULES.values()
    )

    relative_multiplier = (
        base_multiplier / highest_base_multiplier
    ) * configured_max_multiplier

    return min(
        configured_max_multiplier,
        max(Decimal("1"), relative_multiplier),
    )


# ============================================================
# COMBINED MULTIPLIER
# ============================================================

def calculate_combined_multiplier(selections):
    """
    Calculate one combined multiplier for the entire entry.

    The hardest selected prediction establishes the starting
    multiplier.

    Every additional selected prediction contributes the
    configured additional-selection bonus.

    The combined multiplier cannot exceed max_multiplier.

    No football odds or external odds provider are used.
    """
    selections = list(selections)

    if not selections:
        raise ValueError(
            "At least one selection is required."
        )

    if len(selections) != len(set(selections)):
        raise ValueError(
            "Duplicate selections are not allowed."
        )

    for selection in selections:
        if get_selection_rule(selection) is None:
            raise ValueError(
                f"Unsupported football selection: {selection}"
            )

    max_multiplier = FOOTBALL_REWARD_LIMITS["max_multiplier"]
    additional_bonus = FOOTBALL_REWARD_LIMITS[
        "additional_selection_bonus"
    ]

    if max_multiplier < Decimal("1"):
        raise ValueError(
            "max_multiplier must be at least 1."
        )

    if additional_bonus < 0:
        raise ValueError(
            "additional_selection_bonus cannot be negative."
        )

    # The hardest selected prediction sets the starting value.
    starting_multiplier = max(
        get_effective_multiplier(selection)
        for selection in selections
    )

    # Each additional selection contributes a controlled bonus.
    additional_count = len(selections) - 1

    combined_multiplier = (
        starting_multiplier
        + (
            additional_bonus
            * Decimal(additional_count)
        )
    )

    # Enforce the configured ceiling.
    combined_multiplier = min(
        combined_multiplier,
        max_multiplier,
    )

    return combined_multiplier


# ============================================================
# TRBC REWARD CALCULATION
# ============================================================

def calculate_trbc_reward(entry_amount, selection_type):
    """
    Calculate one potential combined TRBC reward for an entry.

    The entry amount is the total amount for the entire entry.

    selection_type accepts either:
      - A single selection string.
      - A list or tuple of selected prediction types.

    The reward is calculated once using the combined multiplier.
    It is not calculated separately for each selection.

    This function calculates a potential reward only. The caller
    must verify participation mode, prediction correctness,
    and settlement status independently.
    """
    try:
        entry_amount = Decimal(str(entry_amount))
    except Exception as exc:
        raise ValueError(
            "Enter a valid TRBC amount."
        ) from exc

    if not entry_amount.is_finite():
        raise ValueError(
            "Entry amount must be a finite decimal."
        )

    min_entry = FOOTBALL_REWARD_LIMITS["min_entry"]
    max_entry = FOOTBALL_REWARD_LIMITS["max_entry"]
    min_reward = FOOTBALL_REWARD_LIMITS["min_reward"]
    max_reward = FOOTBALL_REWARD_LIMITS["max_reward"]

    if entry_amount < min_entry or entry_amount > max_entry:
        raise ValueError(
            f"Entry amount must be between {min_entry} "
            f"and {max_entry} TRBC."
        )

    # Preserve the existing function interface.
    if isinstance(selection_type, str):
        selections = [selection_type]
    else:
        selections = list(selection_type)

    # Calculate one multiplier for the entire entry.
    multiplier = calculate_combined_multiplier(
        selections
    )

    calculated_reward = _quantize_amount(
        entry_amount * multiplier
    )

    # Apply the configured reward limits.
    potential_reward = max(
        min_reward,
        min(calculated_reward, max_reward),
    )

    potential_reward = _quantize_amount(
        potential_reward
    )

    potential_gain = _quantize_amount(
        potential_reward - entry_amount
    )

    return {
        "entry_amount": _quantize_amount(
            entry_amount
        ),
        "selections": selections,
        "selection_count": len(selections),
        "combined_multiplier": multiplier,
        "calculated_reward_before_limits": (
            calculated_reward
        ),
        "potential_reward": potential_reward,
        "potential_gain": potential_gain,
        "reward_was_capped": (
            calculated_reward != potential_reward
        ),
        "requires_all_correct": True,
    }

# ============================================================
# PUBLIC FOOTBALL RULES
# ============================================================

def get_public_football_rules():
    """
    Return the rules that the backend can expose through an API.

    Decimal values are converted to strings to avoid floating-
    point precision problems in JSON responses.
    """
    selections = {}

    for selection_type in FOOTBALL_SELECTION_ORDER:
        rule = FOOTBALL_SELECTION_RULES[selection_type]

        selections[selection_type] = {
            "label": rule["label"],
            "description": rule["description"],
            "points": str(rule["points"]),
            "bonus_points": str(
                rule.get("bonus_points", Decimal("0"))
            ),
            "base_multiplier": str(rule["base_multiplier"]),
            "effective_multiplier": str(
                get_effective_multiplier(selection_type)
            ),
        }

    return {
        "participation_modes": {
            mode: {
                "label": config["label"],
                "description": config["description"],
                "requires_entry_amount": config[
                    "requires_entry_amount"
                ],
                "earns_trbc": config["earns_trbc"],
            }
            for mode, config in FOOTBALL_PARTICIPATION_MODES.items()
        },
        "limits": {
            "min_entry": str(
                FOOTBALL_REWARD_LIMITS["min_entry"]
            ),
            "max_entry": str(
                FOOTBALL_REWARD_LIMITS["max_entry"]
            ),
            "min_reward": str(
                FOOTBALL_REWARD_LIMITS["min_reward"]
            ),
            "max_reward": str(
                FOOTBALL_REWARD_LIMITS["max_reward"]
            ),
            "max_multiplier": str(
                FOOTBALL_REWARD_LIMITS["max_multiplier"]
            ),
            "additional_selection_bonus": str(
                FOOTBALL_REWARD_LIMITS[
                    "additional_selection_bonus"
                ]
            ),
        },
        "selections": selections,
        "selection_order": FOOTBALL_SELECTION_ORDER,
        "trbc_reward_requires_all_correct": True,
    }