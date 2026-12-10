"""
Copy-Paste Heist scoring system.

Calculates gameplay performance only.
Tribe's existing systems handle rewards and settlement.
"""

from decimal import Decimal, InvalidOperation, ROUND_HALF_UP


class HeistScoring:

    BASE_SCORE = Decimal("1000")

    DIFFICULTY_MULTIPLIERS = {
        "easy": Decimal("1.0"),
        "medium": Decimal("1.5"),
        "hard": Decimal("2.0"),
    }

    TIME_BONUS_PER_SECOND = Decimal("5")
    MAX_TIME_BONUS = Decimal("300")

    MOVE_PENALTY = Decimal("2")
    COPY_PENALTY = Decimal("5")
    PASTE_PENALTY = Decimal("5")
    INTERACT_PENALTY = Decimal("3")

    MAX_SCORE = Decimal("10000")

    @classmethod
    def calculate_score(
        cls,
        *,
        completed,
        difficulty,
        time_remaining=0,
        moves=0,
        copies=0,
        pastes=0,
        interactions=0,
    ):
        """
        Calculate one player's final gameplay score.

        Returns a dictionary containing the score breakdown.
        """

        if not isinstance(completed, bool):
            raise ValueError("completed must be a boolean.")

        difficulty = str(difficulty).strip().lower()

        if difficulty not in cls.DIFFICULTY_MULTIPLIERS:
            raise ValueError("Unsupported difficulty.")

        if not completed:
            return cls._build_result(
                completed=False,
                base_score=Decimal("0"),
                time_bonus=Decimal("0"),
                action_penalty=Decimal("0"),
                multiplier=cls.DIFFICULTY_MULTIPLIERS[difficulty],
            )

        time_remaining = cls._to_decimal(
            time_remaining,
            "time_remaining",
        )

        if time_remaining < 0:
            raise ValueError(
                "time_remaining cannot be negative."
            )

        action_counts = {
            "moves": moves,
            "copies": copies,
            "pastes": pastes,
            "interactions": interactions,
        }

        for name, count in action_counts.items():
            if (
                isinstance(count, bool)
                or not isinstance(count, int)
                or count < 0
            ):
                raise ValueError(
                    f"{name} must be a non-negative integer."
                )

        time_bonus = min(
            time_remaining * cls.TIME_BONUS_PER_SECOND,
            cls.MAX_TIME_BONUS,
        )

        action_penalty = (
            Decimal(moves) * cls.MOVE_PENALTY
            + Decimal(copies) * cls.COPY_PENALTY
            + Decimal(pastes) * cls.PASTE_PENALTY
            + Decimal(interactions) * cls.INTERACT_PENALTY
        )

        return cls._build_result(
            completed=True,
            base_score=cls.BASE_SCORE,
            time_bonus=time_bonus,
            action_penalty=action_penalty,
            multiplier=cls.DIFFICULTY_MULTIPLIERS[difficulty],
        )

    @classmethod
    def _build_result(
        cls,
        *,
        completed,
        base_score,
        time_bonus,
        action_penalty,
        multiplier,
    ):
        raw_score = max(
            Decimal("0"),
            (base_score + time_bonus - action_penalty)
            * multiplier,
        )

        final_score = min(
            raw_score,
            cls.MAX_SCORE,
        ).quantize(
            Decimal("1"),
            rounding=ROUND_HALF_UP,
        )

        return {
            "completed": completed,
            "base_score": str(base_score),
            "time_bonus": str(time_bonus),
            "action_penalty": str(action_penalty),
            "difficulty_multiplier": str(multiplier),
            "final_score": int(final_score),
        }

    @staticmethod
    def _to_decimal(value, field_name):
        try:
            result = Decimal(str(value))
        except (InvalidOperation, TypeError, ValueError):
            raise ValueError(
                f"{field_name} must be a valid number."
            )

        if not result.is_finite():
            raise ValueError(
                f"{field_name} must be finite."
            )

        return result