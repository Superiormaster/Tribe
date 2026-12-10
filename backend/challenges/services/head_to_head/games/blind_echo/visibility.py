"""
Blind Echo visibility manager.

Controls which parts of the maze are visible to a player.

Security principle:
    The client must never receive the complete hidden maze.

Normal visibility:
    The player's current position and immediately
    adjacent cells.

Sonar visibility:
    Temporarily reveals cells around a sonar pulse.

Coordinates:
    [x, y]
"""


DEFAULT_VISION_RADIUS = 1
DEFAULT_SONAR_RADIUS = 3
MAX_SONAR_RADIUS = 8


def _normalize_position(position):
    """Convert a coordinate pair into a tuple."""

    if not isinstance(position, (list, tuple)):
        raise ValueError("Position must be a coordinate pair.")

    if len(position) != 2:
        raise ValueError("Position must contain two values.")

    x, y = position

    if (
        isinstance(x, bool)
        or isinstance(y, bool)
        or not isinstance(x, int)
        or not isinstance(y, int)
    ):
        raise ValueError("Position coordinates must be integers.")

    return x, y


def _validate_radius(radius, name):
    if (
        isinstance(radius, bool)
        or not isinstance(radius, int)
        or radius < 0
    ):
        raise ValueError(f"{name} must be a non-negative integer.")


def _inside_maze(position, width, height):
    x, y = position

    return (
        0 <= x < width
        and 0 <= y < height
    )


def _manhattan_distance(first, second):
    """Calculate Manhattan distance between two coordinates."""

    return (
        abs(first[0] - second[0])
        + abs(first[1] - second[1])
    )


def get_visible_cells(
    position,
    width,
    height,
    vision_radius=DEFAULT_VISION_RADIUS,
):
    """
    Get cells visible through normal player vision.

    Uses Manhattan distance.

    Returns:
        A set of coordinate tuples.
    """

    _validate_radius(vision_radius, "vision_radius")

    player_position = _normalize_position(position)

    if not _inside_maze(player_position, width, height):
        raise ValueError("Player position is outside the maze.")

    visible = set()

    player_x, player_y = player_position

    for y in range(
        max(0, player_y - vision_radius),
        min(height, player_y + vision_radius + 1),
    ):
        for x in range(
            max(0, player_x - vision_radius),
            min(width, player_x + vision_radius + 1),
        ):
            candidate = (x, y)

            if (
                _manhattan_distance(
                    player_position,
                    candidate,
                )
                <= vision_radius
            ):
                visible.add(candidate)

    return visible


def get_sonar_visible_cells(
    width,
    height,
    sonar_reveals,
    turn_number,
):
    """
    Get cells revealed by active sonar pulses.

    Expected sonar reveal format:

        {
            "center": [5, 5],
            "radius": 3,
            "expires_at_turn": 12,
        }

    A reveal is active while:

        turn_number <= expires_at_turn

    Returns:
        A set of coordinate tuples.
    """

    if (
        isinstance(turn_number, bool)
        or not isinstance(turn_number, int)
        or turn_number < 0
    ):
        raise ValueError(
            "turn_number must be a non-negative integer."
        )

    if not isinstance(sonar_reveals, (list, tuple)):
        raise ValueError("sonar_reveals must be a list.")

    visible = set()

    for reveal in sonar_reveals:
        if not isinstance(reveal, dict):
            raise ValueError("Each sonar reveal must be a dictionary.")

        center = _normalize_position(
            reveal.get("center")
        )

        radius = reveal.get(
            "radius",
            DEFAULT_SONAR_RADIUS,
        )

        expires_at_turn = reveal.get("expires_at_turn")

        _validate_radius(radius, "sonar radius")

        if radius > MAX_SONAR_RADIUS:
            raise ValueError(
                f"Sonar radius cannot exceed {MAX_SONAR_RADIUS}."
            )

        if (
            isinstance(expires_at_turn, bool)
            or not isinstance(expires_at_turn, int)
            or expires_at_turn < 0
        ):
            raise ValueError(
                "expires_at_turn must be a non-negative integer."
            )

        if turn_number > expires_at_turn:
            continue

        if not _inside_maze(center, width, height):
            raise ValueError(
                "Sonar center is outside the maze."
            )

        center_x, center_y = center

        for y in range(
            max(0, center_y - radius),
            min(height, center_y + radius + 1),
        ):
            for x in range(
                max(0, center_x - radius),
                min(width, center_x + radius + 1),
            ):
                candidate = (x, y)

                if (
                    _manhattan_distance(center, candidate)
                    <= radius
                ):
                    visible.add(candidate)

    return visible


def get_visible_walls(
    walls,
    visible_cells,
):
    """
    Return only walls located inside visible cells.

    Hidden wall coordinates are never returned.
    """

    wall_set = {
        _normalize_position(wall)
        for wall in walls
    }

    return wall_set.intersection(visible_cells)


def build_player_view(
    maze,
    position,
    sonar_reveals=None,
    turn_number=0,
    vision_radius=DEFAULT_VISION_RADIUS,
):
    """
    Build the visibility-limited maze view for one player.

    The complete wall list must remain server-side.

    Returns:
        A JSON-serializable dictionary containing only
        information the player is currently allowed to see.
    """

    if not isinstance(maze, dict):
        raise ValueError("Maze must be a dictionary.")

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
        raise ValueError("Maze dimensions are invalid.")

    if not isinstance(maze.get("walls"), list):
        raise ValueError("Maze walls must be a list.")

    player_position = _normalize_position(position)

    if not _inside_maze(player_position, width, height):
        raise ValueError("Player position is outside the maze.")

    if sonar_reveals is None:
        sonar_reveals = []

    normal_visibility = get_visible_cells(
        position=player_position,
        width=width,
        height=height,
        vision_radius=vision_radius,
    )

    sonar_visibility = get_sonar_visible_cells(
        width=width,
        height=height,
        sonar_reveals=sonar_reveals,
        turn_number=turn_number,
    )

    visible_cells = normal_visibility.union(
        sonar_visibility
    )

    visible_walls = get_visible_walls(
        walls=maze["walls"],
        visible_cells=visible_cells,
    )

    exit_position = _normalize_position(
        maze.get("exit")
    )

    exit_visible = exit_position in visible_cells

    return {
        "width": width,
        "height": height,
        "player_position": list(player_position),
        "visible_cells": [
            list(cell)
            for cell in sorted(
                visible_cells,
                key=lambda item: (item[1], item[0]),
            )
        ],
        "visible_walls": [
            list(wall)
            for wall in sorted(
                visible_walls,
                key=lambda item: (item[1], item[0]),
            )
        ],
        "exit_visible": exit_visible,
        "exit": (
            list(exit_position)
            if exit_visible
            else None
        ),
        "turn_number": turn_number,
    }