"""
Blind Echo Practice-mode bot.

The bot:
- Uses visibility-limited player information.
- Remembers previously discovered cells.
- Remembers discovered walls.
- Explores unknown areas.
- Uses BFS to find routes through known walkable cells.
- Uses sonar when exploration becomes difficult.
- Submits when it reaches the exit.

The bot never receives the complete hidden maze.

Important:
    Returned actions must pass through the normal game
    engine validation and update process.

    This module does not directly modify match state,
    player positions, scores, rewards or settlements.
"""

from collections import deque


DIRECTIONS = {
    "up": (0, -1),
    "down": (0, 1),
    "left": (-1, 0),
    "right": (1, 0),
}

DEFAULT_MEMORY = {
    "known_open": [],
    "known_walls": [],
    "visited": [],
    "failed_moves": [],
    "last_action": None,
}


class BlindEchoBotError(Exception):
    """Raised when bot input or memory is invalid."""


def _normalize_position(position):
    if not isinstance(position, (list, tuple)) or len(position) != 2:
        raise BlindEchoBotError(
            "Position must contain exactly two coordinates."
        )

    x, y = position

    if (
        isinstance(x, bool)
        or isinstance(y, bool)
        or not isinstance(x, int)
        or not isinstance(y, int)
    ):
        raise BlindEchoBotError(
            "Position coordinates must be integers."
        )

    return x, y


def _normalize_positions(positions, name):
    if not isinstance(positions, list):
        raise BlindEchoBotError(
            f"{name} must be a list."
        )

    normalized = set()

    for position in positions:
        normalized.add(
            _normalize_position(position)
        )

    return normalized


def _get_neighbors(position, width, height):
    x, y = position

    candidates = [
        (x, y - 1, "up"),
        (x, y + 1, "down"),
        (x - 1, y, "left"),
        (x + 1, y, "right"),
    ]

    return [
        (nx, ny, direction)
        for nx, ny, direction in candidates
        if (
            0 <= nx < width
            and 0 <= ny < height
        )
    ]


def create_bot_memory():
    """Create fresh exploration memory for a bot."""

    return {
        "known_open": [],
        "known_walls": [],
        "visited": [],
        "failed_moves": [],
        "last_action": None,
    }


def _validate_memory(memory):
    if memory is None:
        return create_bot_memory()

    if not isinstance(memory, dict):
        raise BlindEchoBotError(
            "Bot memory must be a dictionary."
        )

    normalized = create_bot_memory()

    for key in (
        "known_open",
        "known_walls",
        "visited",
        "failed_moves",
    ):
        normalized[key] = list(
            _normalize_positions(
                memory.get(key, []),
                key,
            )
        )

    normalized["last_action"] = memory.get(
        "last_action"
    )

    return normalized


def _observe_player_view(player_view, memory):
    """
    Update bot memory using only currently visible information.

    Hidden cells and walls are not inferred.
    """

    if not isinstance(player_view, dict):
        raise BlindEchoBotError(
            "Player view must be a dictionary."
        )

    visible_cells = _normalize_positions(
        player_view.get("visible_cells", []),
        "visible_cells",
    )

    visible_walls = _normalize_positions(
        player_view.get("visible_walls", []),
        "visible_walls",
    )

    known_open = set(memory["known_open"])
    known_walls = set(memory["known_walls"])

    known_walls.update(visible_walls)

    # Every visible cell not identified as a wall is walkable.
    known_open.update(
        visible_cells - visible_walls
    )

    # A cell cannot simultaneously be known as open and blocked.
    known_open.difference_update(known_walls)

    memory["known_open"] = sorted(known_open)
    memory["known_walls"] = sorted(known_walls)

    return memory


def _record_current_position(position, memory):
    """Record the bot's current location as visited."""

    visited = set(memory["visited"])
    visited.add(position)

    memory["visited"] = sorted(visited)

    known_open = set(memory["known_open"])
    known_open.add(position)

    memory["known_open"] = sorted(known_open)


def _find_frontier_path(
    start,
    known_open,
    visited,
    width,
    height,
):
    """
    Find the shortest known route to an unexplored frontier.

    A frontier is a known walkable cell adjacent to at least
    one cell the bot has not discovered.

    Returns:
        A list of directions, or None if no frontier exists.
    """

    known_open = set(known_open)
    visited = set(visited)

    queue = deque([
        (start, [])
    ])

    explored = {start}

    while queue:
        current, path = queue.popleft()

        neighbors = _get_neighbors(
            current,
            width,
            height,
        )

        unexplored_neighbors = [
            neighbor
            for neighbor in neighbors
            if (
                (neighbor[0], neighbor[1])
                not in known_open
                and (neighbor[0], neighbor[1])
                not in visited
            )
        ]

        if unexplored_neighbors:
            return path

        for nx, ny, direction in neighbors:
            neighbor = (nx, ny)

            if neighbor not in known_open:
                continue

            if neighbor in explored:
                continue

            explored.add(neighbor)

            queue.append((
                neighbor,
                path + [direction],
            ))

    return None


def _find_known_route(
    start,
    target,
    known_open,
    width,
    height,
):
    """Find a route through discovered walkable cells."""

    known_open = set(known_open)

    queue = deque([
        (start, [])
    ])

    explored = {start}

    while queue:
        current, path = queue.popleft()

        if current == target:
            return path

        for nx, ny, direction in _get_neighbors(
            current,
            width,
            height,
        ):
            neighbor = (nx, ny)

            if neighbor not in known_open:
                continue

            if neighbor in explored:
                continue

            explored.add(neighbor)

            queue.append((
                neighbor,
                path + [direction],
            ))

    return None


def _get_first_move(path):
    if not path:
        return None

    return path[0]


def _create_action(action_type, **kwargs):
    """Create a JSON-serializable bot action."""

    return {
        "action": action_type,
        **kwargs,
    }


def choose_action(
    player_view,
    memory=None,
    sonar_charges=0,
    sonar_radius=3,
    exit_position=None,
    last_action_result=None,
):
    """
    Choose the bot's next Blind Echo action.

    Args:
        player_view:
            Visibility-limited view returned by build_player_view().

        memory:
            Bot's previously saved exploration memory.

        sonar_charges:
            Current remaining sonar charges.

        sonar_radius:
            Sonar radius configured by the game engine.

        exit_position:
            Exit coordinate, if legitimately discovered.

        last_action_result:
            Optional result of the bot's previous action.

            Expected format:
                {
                    "success": False,
                    "reason": "A wall blocks that direction."
                }

    Returns:
        {
            "action": {...},
            "memory": {...}
        }

    Action payloads are proposals. The game engine must validate
    and execute them through its normal action pipeline.
    """

    if not isinstance(player_view, dict):
        raise BlindEchoBotError(
            "Player view must be a dictionary."
        )

    width = player_view.get("width")
    height = player_view.get("height")

    if (
        isinstance(width, bool)
        or isinstance(height, bool)
        or not isinstance(width, int)
        or not isinstance(height, int)
        or width <= 0
        or height <= 0
    ):
        raise BlindEchoBotError(
            "Invalid player view dimensions."
        )

    if (
        isinstance(sonar_charges, bool)
        or not isinstance(sonar_charges, int)
        or sonar_charges < 0
    ):
        raise BlindEchoBotError(
            "sonar_charges must be a non-negative integer."
        )

    if (
        isinstance(sonar_radius, bool)
        or not isinstance(sonar_radius, int)
        or not 1 <= sonar_radius <= 8
    ):
        raise BlindEchoBotError(
            "Invalid sonar radius."
        )

    current_position = _normalize_position(
        player_view.get("player_position")
    )

    if not (
        0 <= current_position[0] < width
        and 0 <= current_position[1] < height
    ):
        raise BlindEchoBotError(
            "Bot position is outside the maze."
        )

    memory = _validate_memory(memory)

    memory = _observe_player_view(
        player_view,
        memory,
    )

    _record_current_position(
        current_position,
        memory,
    )

    # Record a failed movement so the bot does not repeatedly
    # attempt the same blocked direction.
    if last_action_result is not None:
        if not isinstance(last_action_result, dict):
            raise BlindEchoBotError(
                "last_action_result must be a dictionary."
            )

        if last_action_result.get("success") is False:
            previous_action = memory.get("last_action")

            if (
                isinstance(previous_action, dict)
                and previous_action.get("action") == "move"
            ):
                direction = previous_action.get("direction")

                if direction in DIRECTIONS:
                    dx, dy = DIRECTIONS[direction]

                    failed_position = (
                        current_position[0] + dx,
                        current_position[1] + dy,
                    )

                    failed_moves = set(
                        memory["failed_moves"]
                    )

                    failed_moves.add(failed_position)

                    memory["failed_moves"] = sorted(
                        failed_moves
                    )

    # Determine whether the exit is legitimately visible.
    discovered_exit = exit_position

    if discovered_exit is None and player_view.get("exit_visible"):
        discovered_exit = player_view.get("exit")

    if discovered_exit is not None:
        discovered_exit = _normalize_position(
            discovered_exit
        )

        if not (
            0 <= discovered_exit[0] < width
            and 0 <= discovered_exit[1] < height
        ):
            raise BlindEchoBotError(
                "Discovered exit is outside the maze."
            )

        if current_position == discovered_exit:
            action = _create_action("submit")
            memory["last_action"] = action

            return {
                "action": action,
                "memory": memory,
            }

        route_to_exit = _find_known_route(
            start=current_position,
            target=discovered_exit,
            known_open=memory["known_open"],
            width=width,
            height=height,
        )

        if route_to_exit:
            action = _create_action(
                "move",
                direction=_get_first_move(route_to_exit),
            )

            memory["last_action"] = action

            return {
                "action": action,
                "memory": memory,
            }

    # Search for a known route toward unexplored territory.
    frontier_path = _find_frontier_path(
        start=current_position,
        known_open=memory["known_open"],
        visited=memory["visited"],
        width=width,
        height=height,
    )

    if frontier_path:
        direction = _get_first_move(frontier_path)

        if direction is not None:
            action = _create_action(
                "move",
                direction=direction,
            )

            memory["last_action"] = action

            return {
                "action": action,
                "memory": memory,
            }

    # No known unexplored frontier remains.
    # Use sonar to reveal additional cells.
    if sonar_charges > 0:
        action = _create_action(
            "sonar",
            radius=sonar_radius,
        )

        memory["last_action"] = action

        return {
            "action": action,
            "memory": memory,
        }

    # Explore any remaining known walkable cell that has not
    # been visited, if one exists.
    known_open = set(memory["known_open"])
    visited = set(memory["visited"])

    remaining_cells = known_open - visited

    if remaining_cells:
        target = min(
            remaining_cells,
            key=lambda cell: (
                abs(cell[0] - current_position[0])
                + abs(cell[1] - current_position[1])
            ),
        )

        route = _find_known_route(
            start=current_position,
            target=target,
            known_open=known_open,
            width=width,
            height=height,
        )

        if route:
            action = _create_action(
                "move",
                direction=_get_first_move(route),
            )

            memory["last_action"] = action

            return {
                "action": action,
                "memory": memory,
            }

    # No known route or sonar charge remains.
    # The engine should handle this terminal/stalemate condition.
    action = _create_action("submit")

    memory["last_action"] = action

    return {
        "action": action,
        "memory": memory,
    }