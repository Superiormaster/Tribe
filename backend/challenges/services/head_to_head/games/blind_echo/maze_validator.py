"""
Blind Echo maze validator.

Validates:
- Maze dimensions.
- Coordinate formats and boundaries.
- Wall positions and duplicates.
- Start and exit positions.
- Start-to-exit connectivity.

Coordinate format:
    [x, y]

A coordinate not included in "walls" is walkable.
"""

from collections import deque


MIN_DIMENSION = 5
MAX_DIMENSION = 40


class MazeValidationError(Exception):
    """Raised when a maze fails validation."""


def _is_integer(value):
    """Reject booleans, even though bool is a subclass of int."""

    return isinstance(value, int) and not isinstance(value, bool)


def _validate_dimension(value, name):
    if not _is_integer(value):
        raise MazeValidationError(
            f"{name} must be an integer."
        )

    if not MIN_DIMENSION <= value <= MAX_DIMENSION:
        raise MazeValidationError(
            f"{name} must be between "
            f"{MIN_DIMENSION} and {MAX_DIMENSION}."
        )


def _validate_coordinate(
    coordinate,
    name,
    width,
    height,
):
    """Validate and normalize a coordinate."""

    if not isinstance(coordinate, (list, tuple)):
        raise MazeValidationError(
            f"{name} must be a coordinate pair."
        )

    if len(coordinate) != 2:
        raise MazeValidationError(
            f"{name} must contain exactly two values."
        )

    x, y = coordinate

    if not _is_integer(x) or not _is_integer(y):
        raise MazeValidationError(
            f"{name} coordinates must be integers."
        )

    if not (0 <= x < width and 0 <= y < height):
        raise MazeValidationError(
            f"{name} is outside the maze boundaries."
        )

    return x, y


def _get_neighbors(position, width, height):
    """Return orthogonal neighboring coordinates."""

    x, y = position

    candidates = (
        (x - 1, y),
        (x + 1, y),
        (x, y - 1),
        (x, y + 1),
    )

    return [
        neighbor
        for neighbor in candidates
        if (
            0 <= neighbor[0] < width
            and 0 <= neighbor[1] < height
        )
    ]


def is_solvable(
    width,
    height,
    walls,
    start,
    exit_position,
):
    """
    Check whether a walkable route exists from start to exit.

    Uses breadth-first search.

    Returns:
        True if the exit is reachable.
        False otherwise.
    """

    blocked = set(walls)

    if start in blocked or exit_position in blocked:
        return False

    queue = deque([start])
    visited = {start}

    while queue:
        current = queue.popleft()

        if current == exit_position:
            return True

        for neighbor in _get_neighbors(
            current,
            width,
            height,
        ):
            if neighbor in blocked or neighbor in visited:
                continue

            visited.add(neighbor)
            queue.append(neighbor)

    return False


def validate_maze(maze):
    """
    Validate a complete Blind Echo maze.

    Args:
        maze:
            Dictionary returned by generate_maze().

    Returns:
        (True, None) when valid.
        (False, error_message) when invalid.
    """

    if not isinstance(maze, dict):
        return False, "Maze must be a dictionary."

    required_fields = {
        "width",
        "height",
        "walls",
        "start",
        "exit",
    }

    missing_fields = required_fields - set(maze.keys())

    if missing_fields:
        return False, (
            "Missing maze fields: "
            + ", ".join(sorted(missing_fields))
        )

    try:
        width = maze["width"]
        height = maze["height"]

        _validate_dimension(width, "width")
        _validate_dimension(height, "height")

        if not isinstance(maze["walls"], list):
            raise MazeValidationError(
                "walls must be a list."
            )

        start = _validate_coordinate(
            maze["start"],
            "start",
            width,
            height,
        )

        exit_position = _validate_coordinate(
            maze["exit"],
            "exit",
            width,
            height,
        )

        if start == exit_position:
            raise MazeValidationError(
                "Start and exit cannot be the same position."
            )

        walls = set()

        for index, wall in enumerate(maze["walls"]):
            position = _validate_coordinate(
                wall,
                f"walls[{index}]",
                width,
                height,
            )

            if position in walls:
                raise MazeValidationError(
                    f"Duplicate wall coordinate: {list(position)}."
                )

            walls.add(position)

        if start in walls:
            raise MazeValidationError(
                "The starting position cannot be a wall."
            )

        if exit_position in walls:
            raise MazeValidationError(
                "The exit position cannot be a wall."
            )

        if not is_solvable(
            width=width,
            height=height,
            walls=walls,
            start=start,
            exit_position=exit_position,
        ):
            raise MazeValidationError(
                "No walkable route exists from start to exit."
            )

        return True, None

    except MazeValidationError as exc:
        return False, str(exc)


def ensure_valid_maze(maze):
    """
    Validate a maze and raise an exception if it is invalid.

    Useful when the game engine must reject invalid maze state
    before starting a match.
    """

    valid, error = validate_maze(maze)

    if not valid:
        raise MazeValidationError(error)

    return maze