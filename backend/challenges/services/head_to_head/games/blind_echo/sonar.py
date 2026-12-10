"""
Blind Echo sonar manager.

Handles:
- Sonar charge validation.
- Sonar pulse creation.
- Reveal radius.
- Reveal duration.
- Expired pulse cleanup.

Expected sonar reveal format:

{
    "center": [5, 5],
    "radius": 3,
    "created_at_turn": 4,
    "expires_at_turn": 6,
}

Coordinates:
    [x, y]
"""

DEFAULT_SONAR_CHARGES = 5
DEFAULT_SONAR_RADIUS = 3
DEFAULT_REVEAL_DURATION = 2

MIN_SONAR_CHARGES = 0
MAX_SONAR_CHARGES = 20

MIN_SONAR_RADIUS = 1
MAX_SONAR_RADIUS = 8

MIN_REVEAL_DURATION = 1
MAX_REVEAL_DURATION = 5


class SonarError(Exception):
    """Raised when a sonar operation is invalid."""


def _validate_integer(value, name, minimum=None, maximum=None):
    if isinstance(value, bool) or not isinstance(value, int):
        raise SonarError(f"{name} must be an integer.")

    if minimum is not None and value < minimum:
        raise SonarError(
            f"{name} cannot be less than {minimum}."
        )

    if maximum is not None and value > maximum:
        raise SonarError(
            f"{name} cannot exceed {maximum}."
        )


def _normalize_position(position):
    if not isinstance(position, (list, tuple)) or len(position) != 2:
        raise SonarError(
            "Position must contain exactly two coordinates."
        )

    x, y = position

    if (
        isinstance(x, bool)
        or isinstance(y, bool)
        or not isinstance(x, int)
        or not isinstance(y, int)
    ):
        raise SonarError(
            "Position coordinates must be integers."
        )

    return [x, y]


def _validate_maze_position(position, width, height):
    normalized = _normalize_position(position)

    if not (
        0 <= normalized[0] < width
        and 0 <= normalized[1] < height
    ):
        raise SonarError(
            "Sonar position is outside the maze."
        )

    return normalized


def validate_sonar_action(
    maze,
    position,
    charges,
    turn_number,
    radius=DEFAULT_SONAR_RADIUS,
):
    """
    Validate whether a player can activate sonar.

    Returns:
        (True, None) when valid.
        (False, error_message) when invalid.
    """

    try:
        if not isinstance(maze, dict):
            raise SonarError(
                "Maze must be a dictionary."
            )

        width = maze.get("width")
        height = maze.get("height")

        _validate_integer(
            width,
            "Maze width",
            minimum=1,
        )

        _validate_integer(
            height,
            "Maze height",
            minimum=1,
        )

        _validate_integer(
            charges,
            "Sonar charges",
            minimum=MIN_SONAR_CHARGES,
            maximum=MAX_SONAR_CHARGES,
        )

        _validate_integer(
            turn_number,
            "Turn number",
            minimum=0,
        )

        _validate_integer(
            radius,
            "Sonar radius",
            minimum=MIN_SONAR_RADIUS,
            maximum=MAX_SONAR_RADIUS,
        )

        _validate_maze_position(
            position,
            width,
            height,
        )

        if charges <= 0:
            raise SonarError(
                "No sonar charges remaining."
            )

        return True, None

    except SonarError as exc:
        return False, str(exc)


def create_sonar_reveal(
    position,
    turn_number,
    radius=DEFAULT_SONAR_RADIUS,
    reveal_duration=DEFAULT_REVEAL_DURATION,
):
    """
    Create a sonar reveal record.

    The sonar pulse remains active through its expiration turn.

    Example:
        created_at_turn = 4
        reveal_duration = 2
        expires_at_turn = 6
    """

    center = _normalize_position(position)

    _validate_integer(
        turn_number,
        "Turn number",
        minimum=0,
    )

    _validate_integer(
        radius,
        "Sonar radius",
        minimum=MIN_SONAR_RADIUS,
        maximum=MAX_SONAR_RADIUS,
    )

    _validate_integer(
        reveal_duration,
        "Reveal duration",
        minimum=MIN_REVEAL_DURATION,
        maximum=MAX_REVEAL_DURATION,
    )

    return {
        "center": center,
        "radius": radius,
        "created_at_turn": turn_number,
        "expires_at_turn": turn_number + reveal_duration,
    }


def activate_sonar(
    maze,
    position,
    charges,
    turn_number,
    radius=DEFAULT_SONAR_RADIUS,
    reveal_duration=DEFAULT_REVEAL_DURATION,
):
    """
    Validate and activate a sonar pulse.

    Does not mutate the supplied charges or reveal list.

    Returns:
        On success:
            (True, updated_charges, reveal, None)

        On failure:
            (False, original_charges, None, error_message)
    """

    valid, error = validate_sonar_action(
        maze=maze,
        position=position,
        charges=charges,
        turn_number=turn_number,
        radius=radius,
    )

    if not valid:
        return False, charges, None, error

    try:
        reveal = create_sonar_reveal(
            position=position,
            turn_number=turn_number,
            radius=radius,
            reveal_duration=reveal_duration,
        )

        return (
            True,
            charges - 1,
            reveal,
            None,
        )

    except SonarError as exc:
        return False, charges, None, str(exc)


def get_active_reveals(
    sonar_reveals,
    turn_number,
):
    """
    Return sonar reveals that have not expired.

    A reveal remains active when:

        turn_number <= expires_at_turn
    """

    _validate_integer(
        turn_number,
        "Turn number",
        minimum=0,
    )

    if not isinstance(sonar_reveals, list):
        raise SonarError(
            "Sonar reveals must be a list."
        )

    active = []

    for reveal in sonar_reveals:
        if not isinstance(reveal, dict):
            raise SonarError(
                "Invalid sonar reveal record."
            )

        expires_at_turn = reveal.get("expires_at_turn")

        _validate_integer(
            expires_at_turn,
            "Reveal expiration turn",
            minimum=0,
        )

        if turn_number <= expires_at_turn:
            active.append(reveal)

    return active


def remove_expired_reveals(
    sonar_reveals,
    turn_number,
):
    """
    Remove expired sonar records.

    Returns a new list without modifying the original.
    """

    return get_active_reveals(
        sonar_reveals=sonar_reveals,
        turn_number=turn_number,
    )


def get_remaining_charges(charges):
    """Validate and return the remaining sonar charges."""

    _validate_integer(
        charges,
        "Sonar charges",
        minimum=MIN_SONAR_CHARGES,
        maximum=MAX_SONAR_CHARGES,
    )

    return charges