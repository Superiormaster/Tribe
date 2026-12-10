"""
Copy-Paste Heist level generator.

Generates reproducible room configurations and validates
their structure before they can be used in a match.

Note:
Structural validation does not guarantee solvability.
"""

import random
import secrets

from .level_validator import HeistLevelValidator


class HeistLevelGenerator:

    DIFFICULTIES = {
        "easy": {
            "width": 8,
            "height": 8,
        },
        "medium": {
            "width": 9,
            "height": 9,
        },
        "hard": {
            "width": 10,
            "height": 10,
        },
    }

    MIN_DIMENSION = 8
    MAX_DIMENSION = 50

    @classmethod
    def generate(
        cls,
        difficulty="easy",
        seed=None,
        width=None,
        height=None,
    ):
        """
        Generate one Copy-Paste Heist level.

        Args:
            difficulty: easy, medium, or hard.
            seed: Optional seed for reproducible generation.
            width: Optional room width override.
            height: Optional room height override.

        Returns:
            A validated level dictionary.
        """

        difficulty = str(difficulty).strip().lower()

        if difficulty not in cls.DIFFICULTIES:
            raise ValueError("Unsupported difficulty.")

        if seed is None:
            seed = secrets.randbits(32)

        if (
            isinstance(seed, bool)
            or not isinstance(seed, int)
        ):
            raise ValueError("Seed must be an integer.")

        defaults = cls.DIFFICULTIES[difficulty]

        width = defaults["width"] if width is None else width
        height = defaults["height"] if height is None else height

        cls._validate_dimensions(width, height)

        rng = random.Random(seed)

        level = cls._build_level(
            rng=rng,
            seed=seed,
            difficulty=difficulty,
            width=width,
            height=height,
        )

        valid, error = HeistLevelValidator.validate(level)

        if not valid:
            raise ValueError(
                f"Generated level failed validation: {error}"
            )

        return level

    @classmethod
    def generate_many(
        cls,
        count,
        difficulty="easy",
        starting_seed=None,
    ):
        """
        Generate multiple levels with unique seeds.

        Returns:
            A list of validated level dictionaries.
        """

        if (
            isinstance(count, bool)
            or not isinstance(count, int)
            or count < 1
        ):
            raise ValueError("Count must be a positive integer.")

        if starting_seed is not None:
            if (
                isinstance(starting_seed, bool)
                or not isinstance(starting_seed, int)
            ):
                raise ValueError(
                    "Starting seed must be an integer."
                )

        levels = []

        for index in range(count):
            seed = (
                starting_seed + index
                if starting_seed is not None
                else secrets.randbits(32)
            )

            level = cls.generate(
                difficulty=difficulty,
                seed=seed,
            )

            levels.append(level)

        return levels

    @classmethod
    def _build_level(
        cls,
        rng,
        seed,
        difficulty,
        width,
        height,
    ):
        """
        Construct the room using reserved, non-overlapping positions.
        """

        player_start = [0, 0]
        exit_position = [width - 1, height - 1]

        reserved_positions = {
            tuple(player_start),
            tuple(exit_position),
        }

        object_position = cls._choose_position(
            rng,
            width,
            height,
            reserved_positions,
        )

        reserved_positions.add(tuple(object_position))

        laser_position = cls._choose_position(
            rng,
            width,
            height,
            reserved_positions,
        )

        reserved_positions.add(tuple(laser_position))

        switch_position = cls._choose_position(
            rng,
            width,
            height,
            reserved_positions,
        )

        reserved_positions.add(tuple(switch_position))

        door_position = [width - 2, height - 1]

        if tuple(door_position) in reserved_positions:
            door_position = cls._choose_position(
                rng,
                width,
                height,
                reserved_positions,
            )

        level_id = f"CPH-{difficulty.upper()}-{seed}"

        return {
            "id": level_id,
            "game": "copy_paste_heist",
            "difficulty": difficulty,
            "seed": seed,

            "width": width,
            "height": height,

            "player_start": player_start,
            "exit": exit_position,

            "objects": [
                {
                    "id": "block_1",
                    "type": "block",
                    "position": object_position,
                    "copyable": True,
                    "movable": True,
                    "blocks_laser": True,
                },
            ],

            "hazards": [
                {
                    "id": "laser_1",
                    "type": "laser",
                    "position": laser_position,
                    "active": True,
                },
            ],

            "switches": [
                {
                    "id": "switch_1",
                    "type": "door_switch",
                    "position": switch_position,
                    "active": False,
                    "controls": "door_1",
                },
            ],

            "doors": [
                {
                    "id": "door_1",
                    "type": "locked_door",
                    "position": door_position,
                    "locked": True,
                    "open": False,
                },
            ],

            "walls": [],
        }

    @classmethod
    def _choose_position(
        cls,
        rng,
        width,
        height,
        reserved_positions,
    ):
        """
        Select an unoccupied coordinate inside the room.
        """

        available = [
            [x, y]
            for y in range(height)
            for x in range(width)
            if (x, y) not in reserved_positions
        ]

        if not available:
            raise ValueError(
                "No available positions remain in the room."
            )

        return list(rng.choice(available))

    @classmethod
    def _validate_dimensions(cls, width, height):
        for name, value in (
            ("width", width),
            ("height", height),
        ):
            if (
                isinstance(value, bool)
                or not isinstance(value, int)
            ):
                raise ValueError(
                    f"{name} must be an integer."
                )

            if not (
                cls.MIN_DIMENSION
                <= value
                <= cls.MAX_DIMENSION
            ):
                raise ValueError(
                    f"{name} must be between "
                    f"{cls.MIN_DIMENSION} and "
                    f"{cls.MAX_DIMENSION}."
                )