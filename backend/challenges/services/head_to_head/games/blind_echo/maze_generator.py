"""
Blind Echo maze generator.

Generates a connected maze with:
- A guaranteed route from start to exit.
- Randomized exploration paths.
- Server-controlled wall positions.
- Reproducible generation through an optional seed.

Coordinate format:
    [x, y]

Maze representation:
    {
        "width": 12,
        "height": 12,
        "walls": [[1, 0], [2, 0]],
        "start": [0, 0],
        "exit": [11, 11],
    }

A coordinate not included in "walls" is walkable.
"""

import random


MIN_DIMENSION = 5
MAX_DIMENSION = 40

DEFAULT_WIDTH = 12
DEFAULT_HEIGHT = 12


class MazeGenerationError(Exception):
    """Raised when a valid maze cannot be generated."""


def _validate_dimension(value, name):
    """
    Validate a maze dimension.

    Booleans are rejected because bool is a subclass of int in Python.
    """

    if isinstance(value, bool) or not isinstance(value, int):
        raise ValueError(f"{name} must be an integer.")

    if value < MIN_DIMENSION:
        raise ValueError(
            f"{name} must be at least {MIN_DIMENSION}."
        )

    if value > MAX_DIMENSION:
        raise ValueError(
            f"{name} cannot exceed {MAX_DIMENSION}."
        )


def _get_neighbors(position, width, height):
    """Return valid orthogonal neighboring coordinates."""

    x, y = position

    candidates = (
        (x - 1, y),
        (x + 1, y),
        (x, y - 1),
        (x, y + 1),
    )

    return [
        position
        for position in candidates
        if (
            0 <= position[0] < width
            and 0 <= position[1] < height
        )
    ]


def _generate_walkable_cells(width, height, rng):
    """
    Generate a connected set of walkable cells.

    Uses randomized depth-first exploration.

    Every newly visited cell is connected to the cell from
    which it was reached. Therefore, all visited cells remain
    connected to the starting position.

    Exploration stops when the exit is reached.
    """

    start = (0, 0)
    exit_position = (width - 1, height - 1)

    stack = [start]
    visited = {start}

    while stack:
        current = stack[-1]

        if current == exit_position:
            break

        neighbors = _get_neighbors(
            current,
            width,
            height,
        )

        unvisited = [
            neighbor
            for neighbor in neighbors
            if neighbor not in visited
        ]

        if not unvisited:
            stack.pop()
            continue

        next_position = rng.choice(unvisited)

        visited.add(next_position)
        stack.append(next_position)

    if exit_position not in visited:
        raise MazeGenerationError(
            "Maze generation failed to connect the exit."
        )

    return visited


def generate_maze(
    width=DEFAULT_WIDTH,
    height=DEFAULT_HEIGHT,
    seed=None,
):
    """
    Generate a Blind Echo maze.

    Args:
        width:
            Maze width.

        height:
            Maze height.

        seed:
            Optional random seed. Supplying the same dimensions
            and seed produces the same maze.

    Returns:
        A JSON-serializable maze dictionary.
    """

    _validate_dimension(width, "width")
    _validate_dimension(height, "height")

    rng = random.Random(seed)

    start = (0, 0)
    exit_position = (width - 1, height - 1)

    walkable_cells = _generate_walkable_cells(
        width=width,
        height=height,
        rng=rng,
    )

    walls = []

    for y in range(height):
        for x in range(width):
            position = (x, y)

            if position not in walkable_cells:
                walls.append([x, y])

    return {
        "width": width,
        "height": height,
        "walls": walls,
        "start": [start[0], start[1]],
        "exit": [
            exit_position[0],
            exit_position[1],
        ],
    }


# Short alias for callers that prefer generate().
generate = generate_maze