"""
Blind Echo movement manager.

Validates movement against the authoritative server-side maze.

Supported movement directions:
    up
    down
    left
    right

Coordinates:
    [x, y]

Movement is restricted to one orthogonal cell per action.
"""

DIRECTIONS = {
    "up": (0, -1),
    "down": (0, 1),
    "left": (-1, 0),
    "right": (1, 0),
}


class MovementError(Exception):
    """Raised when a movement operation is invalid."""


def _normalize_position(position):
    """Validate and normalize a coordinate pair."""

    if not isinstance(position, (list, tuple)):
        raise MovementError(
            "Position must be a coordinate pair."
        )

    if len(position) != 2:
        raise MovementError(
            "Position must contain exactly two values."
        )

    x, y = position

    if (
        isinstance(x, bool)
        or isinstance(y, bool)
        or not isinstance(x, int)
        or not isinstance(y, int)
    ):
        raise MovementError(
            "Position coordinates must be integers."
        )

    return x, y


def _validate_maze(maze):
    """Validate the maze data needed for movement."""

    if not isinstance(maze, dict):
        raise MovementError(
            "Maze must be a dictionary."
        )

    width = maze.get("width")
    height = maze.get("height")

    if (
        isinstance(width, bool)
        or isinstance(height, bool)
        or not isinstance(width, int)
        or not isinstance(height, int)
        or width <= 0
        or height <= 0
    ):
        raise MovementError(
            "Maze dimensions are invalid."
        )

    walls = maze.get("walls")

    if not isinstance(walls, list):
        raise MovementError(
            "Maze walls must be a list."
        )

    normalized_walls = set()

    for wall in walls:
        normalized_wall = _normalize_position(wall)

        if not (
            0 <= normalized_wall[0] < width
            and 0 <= normalized_wall[1] < height
        ):
            raise MovementError(
                "Maze contains a wall outside its boundaries."
            )

        normalized_walls.add(normalized_wall)

    return width, height, normalized_walls


def get_destination(position, direction):
    """
    Calculate the destination of a movement action.

    Returns:
        Destination as a coordinate tuple.
    """

    current = _normalize_position(position)

    if direction not in DIRECTIONS:
        raise MovementError(
            "Invalid movement direction."
        )

    dx, dy = DIRECTIONS[direction]

    return (
        current[0] + dx,
        current[1] + dy,
    )


def validate_movement(
    maze,
    current_position,
    direction,
):
    """
    Validate a movement action without changing game state.

    Returns:
        (True, destination, None) when valid.
        (False, None, error_message) when invalid.
    """

    try:
        width, height, walls = _validate_maze(maze)

        current = _normalize_position(
            current_position
        )

        if not (
            0 <= current[0] < width
            and 0 <= current[1] < height
        ):
            raise MovementError(
                "Current position is outside the maze."
            )

        if current in walls:
            raise MovementError(
                "Player cannot move from a wall position."
            )

        destination = get_destination(
            current,
            direction,
        )

        if not (
            0 <= destination[0] < width
            and 0 <= destination[1] < height
        ):
            raise MovementError(
                "Movement would leave the maze."
            )

        if destination in walls:
            raise MovementError(
                "A wall blocks that direction."
            )

        return True, destination, None

    except MovementError as exc:
        return False, None, str(exc)


def move_player(
    maze,
    current_position,
    direction,
):
    """
    Calculate a validated new player position.

    This function does not mutate the supplied position
    or maze.

    Returns:
        (True, [x, y], None) when movement succeeds.
        (False, None, error_message) when movement fails.
    """

    valid, destination, error = validate_movement(
        maze=maze,
        current_position=current_position,
        direction=direction,
    )

    if not valid:
        return False, None, error

    return True, list(destination), None


def is_at_exit(position, exit_position):
    """Check whether the player has reached the exit."""

    current = _normalize_position(position)
    exit_coordinate = _normalize_position(exit_position)

    return current == exit_coordinate