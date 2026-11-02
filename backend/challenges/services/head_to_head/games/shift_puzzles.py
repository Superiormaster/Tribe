# challenges/services/head_to_head/games/shift_puzzles.py

import random
import secrets


class ShiftPuzzleGenerator:
    """
    Server-authoritative generator for Tribe Shift.

    A Shift round consists of multiple decisions.

    Each decision changes the player's internal position,
    which influences the next decision.

    The server stores the complete puzzle configuration.

    The client receives only the current public decision.
    """

    DIFFICULTIES = {
        "easy": {
            "turns": 4,
            "starting_energy": 3,
            "starting_position": 0,
            "risk_bonus": 8,
            "safe_points": 3,
        },
        "medium": {
            "turns": 5,
            "starting_energy": 3,
            "starting_position": 0,
            "risk_bonus": 10,
            "safe_points": 3,
        },
        "hard": {
            "turns": 6,
            "starting_energy": 3,
            "starting_position": 0,
            "risk_bonus": 12,
            "safe_points": 3,
        },
    }

    MAX_POSITION = 6
    MIN_POSITION = -6

    @classmethod
    def generate(
        cls,
        *,
        difficulty="medium",
    ):
        config = cls.DIFFICULTIES.get(
            difficulty
        )

        if config is None:
            raise ValueError(
                "Unsupported Shift difficulty."
            )

        seed = secrets.randbits(64)
        rng = random.Random(seed)

        return {
            "server_state": {
                "version": 1,
                "seed": seed,
                "difficulty": difficulty,
                "turns": config["turns"],
                "starting_energy": (
                    config["starting_energy"]
                ),
                "starting_position": (
                    config["starting_position"]
                ),
                "risk_bonus": (
                    config["risk_bonus"]
                ),
                "safe_points": (
                    config["safe_points"]
                ),

                # Used by the game engine.
                "max_position": cls.MAX_POSITION,
                "min_position": cls.MIN_POSITION,

                # The initial strategic environment.
                "initial_environment": (
                    cls._generate_environment(
                        rng=rng,
                        difficulty=difficulty,
                    )
                ),
            },

            "public_state": {
                "version": 1,
                "game": "shift",
                "difficulty": difficulty,
                "turns": config["turns"],
                "current_turn": 1,
            },
        }

    @classmethod
    def _generate_environment(
        cls,
        *,
        rng,
        difficulty,
    ):
        """
        Generates deterministic strategic conditions.

        These values are not hidden answers.

        They define how choices interact with the
        player's current position and momentum.
        """

        config = cls.DIFFICULTIES[difficulty]

        pressure = rng.randint(
            -2,
            2,
        )

        volatility = rng.randint(
            1,
            3,
        )

        return {
            "pressure": pressure,
            "volatility": volatility,
            "safe_points": config[
                "safe_points"
            ],
            "risk_bonus": config[
                "risk_bonus"
            ],
        }

    @staticmethod
    def choice_effect(choice):
        """
        Strategic movement caused by a choice.

        A:
            conservative movement

        B:
            balanced movement

        C:
            aggressive movement
        """

        return {
            "A": {
                "position": -1,
                "energy": 1,
            },
            "B": {
                "position": 0,
                "energy": 0,
            },
            "C": {
                "position": 1,
                "energy": -1,
            },
        }[choice]

    @classmethod
    def calculate_outcome(
        cls,
        *,
        choice,
        position,
        energy,
        environment,
        opponent_position,
        turn,
    ):
        """
        Deterministically calculate the result of a
        decision.

        There is NO randomness here.

        The outcome depends on:
            - current position
            - energy
            - environment
            - opponent position
            - current turn
            - chosen option
        """

        effect = cls.choice_effect(
            choice
        )

        new_position = (
            position
            + effect["position"]
        )

        new_energy = max(
            0,
            energy + effect["energy"],
        )

        pressure = environment[
            "pressure"
        ]

        volatility = environment[
            "volatility"
        ]

        safe_points = environment[
            "safe_points"
        ]

        risk_bonus = environment[
            "risk_bonus"
        ]

        # Safe option.
        if choice == "A":
            points = safe_points

        # Balanced option.
        elif choice == "B":
            points = (
                safe_points
                + max(
                    0,
                    position
                    + pressure
                )
            )

        # Aggressive option.
        else:
            advantage = (
                position
                - opponent_position
                + energy
                + pressure
            )

            if advantage >= volatility:
                points = (
                    safe_points
                    + risk_bonus
                )
            else:
                # Risk is deterministic, not random.
                points = max(
                    0,
                    safe_points
                    - volatility,
                )

        # Position boundaries.
        new_position = max(
            cls.MIN_POSITION,
            min(
                cls.MAX_POSITION,
                new_position,
            ),
        )

        return {
            "points": points,
            "position": new_position,
            "energy": new_energy,
            "choice": choice,
            "turn": turn,
        }