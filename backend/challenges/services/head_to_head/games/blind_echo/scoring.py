"""
Blind Echo scoring engine.

Calculates:
- Maze completion points.
- Exploration points.
- Movement efficiency.
- Sonar efficiency.
- Completion bonuses.

This module does not:
- Award TRBC.
- Modify reputation.
- Access wallets.
- Settle matches.
"""


# Base scoring values.
COMPLETION_POINTS = 500
EXIT_DISCOVERY_POINTS = 100
EXPLORATION_POINTS = 5
EFFICIENT_MOVEMENT_POINTS = 10
SONAR_EFFICIENCY_POINTS = 15

# Penalties.
EXCESS_MOVEMENT_PENALTY = 2
EXCESS_SONAR_PENALTY = 5

# Score boundaries.
MIN_SCORE = 0
MAX_SCORE = 2000


class ScoringError(Exception):
    """Raised when scoring data is invalid."""


def _validate_non_negative_integer(value, name):
    if (
        isinstance(value, bool)
        or not isinstance(value, int)
        or value < 0
    ):
        raise ScoringError(
            f"{name} must be a non-negative integer."
        )


def _clamp_score(score):
    """Keep the final score within permitted boundaries."""

    return max(
        MIN_SCORE,
        min(MAX_SCORE, score),
    )


def calculate_exploration_score(
    explored_cells,
    total_cells,
):
    """
    Calculate exploration points.

    Only unique explored cells should be supplied.

    Walls are not counted as explored walkable cells.
    """

    _validate_non_negative_integer(
        explored_cells,
        "explored_cells",
    )

    _validate_non_negative_integer(
        total_cells,
        "total_cells",
    )

    if total_cells == 0:
        raise ScoringError(
            "total_cells must be greater than zero."
        )

    if explored_cells > total_cells:
        raise ScoringError(
            "Explored cells cannot exceed total cells."
        )

    return explored_cells * EXPLORATION_POINTS


def calculate_movement_score(
    movement_count,
    shortest_path_length,
):
    """
    Reward efficient movement.

    Players receive efficiency points when their movement
    count is close to the shortest possible route.

    Excess movements receive a small penalty.
    """

    _validate_non_negative_integer(
        movement_count,
        "movement_count",
    )

    _validate_non_negative_integer(
        shortest_path_length,
        "shortest_path_length",
    )

    if shortest_path_length == 0:
        if movement_count == 0:
            return EFFICIENT_MOVEMENT_POINTS

        return 0

    if movement_count < shortest_path_length:
        raise ScoringError(
            "Movement count cannot be shorter than "
            "the shortest valid path."
        )

    extra_movements = (
        movement_count - shortest_path_length
    )

    if extra_movements == 0:
        return EFFICIENT_MOVEMENT_POINTS

    return max(
        0,
        EFFICIENT_MOVEMENT_POINTS
        - extra_movements * EXCESS_MOVEMENT_PENALTY,
    )


def calculate_sonar_score(
    sonar_used,
    sonar_available,
):
    """
    Reward efficient sonar usage.

    Using fewer sonar charges increases the efficiency score.
    """

    _validate_non_negative_integer(
        sonar_used,
        "sonar_used",
    )

    _validate_non_negative_integer(
        sonar_available,
        "sonar_available",
    )

    if sonar_used > sonar_available:
        raise ScoringError(
            "Sonar usage cannot exceed available charges."
        )

    if sonar_available == 0:
        return 0

    unused_charges = sonar_available - sonar_used

    return min(
        SONAR_EFFICIENCY_POINTS,
        unused_charges * 3,
    )


def calculate_completion_bonus(completed):
    """Award completion points when the player reaches the exit."""

    if not isinstance(completed, bool):
        raise ScoringError(
            "completed must be a boolean."
        )

    return COMPLETION_POINTS if completed else 0


def calculate_exit_discovery_bonus(exit_discovered):
    """Reward discovering the exit."""

    if not isinstance(exit_discovered, bool):
        raise ScoringError(
            "exit_discovered must be a boolean."
        )

    return (
        EXIT_DISCOVERY_POINTS
        if exit_discovered
        else 0
    )


def calculate_movement_penalty(
    movement_count,
    shortest_path_length,
):
    """Calculate the penalty for unnecessary movement."""

    _validate_non_negative_integer(
        movement_count,
        "movement_count",
    )

    _validate_non_negative_integer(
        shortest_path_length,
        "shortest_path_length",
    )

    extra_movements = max(
        0,
        movement_count - shortest_path_length,
    )

    return extra_movements * EXCESS_MOVEMENT_PENALTY


def calculate_sonar_penalty(
    sonar_used,
    sonar_available,
):
    """Calculate the penalty for sonar consumption."""

    _validate_non_negative_integer(
        sonar_used,
        "sonar_used",
    )

    _validate_non_negative_integer(
        sonar_available,
        "sonar_available",
    )

    if sonar_used > sonar_available:
        raise ScoringError(
            "Sonar usage cannot exceed available charges."
        )

    return sonar_used * EXCESS_SONAR_PENALTY


def calculate_score(
    explored_cells,
    total_cells,
    movement_count,
    shortest_path_length,
    sonar_used,
    sonar_available,
    completed,
    exit_discovered,
):
    """
    Calculate the complete Blind Echo gameplay score.

    Returns:
        A JSON-serializable score breakdown.
    """

    exploration = calculate_exploration_score(
        explored_cells=explored_cells,
        total_cells=total_cells,
    )

    movement = calculate_movement_score(
        movement_count=movement_count,
        shortest_path_length=shortest_path_length,
    )

    sonar = calculate_sonar_score(
        sonar_used=sonar_used,
        sonar_available=sonar_available,
    )

    completion = calculate_completion_bonus(
        completed=completed,
    )

    exit_discovery = calculate_exit_discovery_bonus(
        exit_discovered=exit_discovered,
    )

    movement_penalty = calculate_movement_penalty(
        movement_count=movement_count,
        shortest_path_length=shortest_path_length,
    )

    sonar_penalty = calculate_sonar_penalty(
        sonar_used=sonar_used,
        sonar_available=sonar_available,
    )

    raw_score = (
        exploration
        + movement
        + sonar
        + completion
        + exit_discovery
        - movement_penalty
        - sonar_penalty
    )

    final_score = _clamp_score(raw_score)

    return {
        "score": final_score,
        "breakdown": {
            "exploration": exploration,
            "movement_efficiency": movement,
            "sonar_efficiency": sonar,
            "completion": completion,
            "exit_discovery": exit_discovery,
            "movement_penalty": movement_penalty,
            "sonar_penalty": sonar_penalty,
        },
        "statistics": {
            "explored_cells": explored_cells,
            "total_cells": total_cells,
            "movement_count": movement_count,
            "shortest_path_length": shortest_path_length,
            "sonar_used": sonar_used,
            "sonar_available": sonar_available,
            "completed": completed,
            "exit_discovered": exit_discovered,
        },
    }