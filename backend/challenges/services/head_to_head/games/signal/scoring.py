"""
Signal Puzzle Scoring.

Calculates the gameplay score for individual Signal
puzzle attempts.

This module does not handle:
    - TRBC transactions.
    - Wallet balances.
    - Reputation rewards.
    - Match settlement.
    - Season points.
    - Financial rewards.

Those responsibilities belong to Tribe's existing
game and settlement services.
"""

from decimal import Decimal, ROUND_HALF_UP

from .answer_normalizer import SignalAnswerNormalizer


class SignalScoring:
    """
    Calculates Signal puzzle attempt scores.
    """

    # --------------------------------------------------
    # BASE SCORE
    # --------------------------------------------------

    BASE_SCORE = 100

    # --------------------------------------------------
    # DIFFICULTY MULTIPLIERS
    # --------------------------------------------------

    DIFFICULTY_MULTIPLIERS = {
        "easy": Decimal("1.0"),
        "medium": Decimal("1.5"),
        "hard": Decimal("2.0"),
    }

    # --------------------------------------------------
    # TIME BONUS SETTINGS
    # --------------------------------------------------

    TIME_BONUS_PER_SECOND = Decimal("1")

    MAX_TIME_BONUS = Decimal("30")

    # --------------------------------------------------
    # SCORE PRECISION
    # --------------------------------------------------

    SCORE_PRECISION = Decimal("1")

    # --------------------------------------------------
    # CHECK ANSWER
    # --------------------------------------------------

    @staticmethod
    def is_correct(
        submitted_answer,
        expected_answer,
    ):
        """
        Determine whether a submitted answer is correct.

        Uses SignalAnswerNormalizer for consistent
        answer comparison.
        """

        return SignalAnswerNormalizer.matches(
            submitted_answer,
            expected_answer,
        )

    # --------------------------------------------------
    # GET DIFFICULTY MULTIPLIER
    # --------------------------------------------------

    @classmethod
    def get_difficulty_multiplier(cls, difficulty):
        """
        Return the multiplier for a difficulty level.
        """

        multiplier = cls.DIFFICULTY_MULTIPLIERS.get(
            difficulty
        )

        if multiplier is None:
            raise ValueError(
                f"Unsupported Signal difficulty: {difficulty}"
            )

        return multiplier

    # --------------------------------------------------
    # CALCULATE TIME BONUS
    # --------------------------------------------------

    @classmethod
    def calculate_time_bonus(
        cls,
        time_remaining,
    ):
        """
        Calculate the time bonus.

        One bonus point is awarded per remaining second,
        capped at MAX_TIME_BONUS.

        Invalid or negative time values are rejected.
        """

        try:
            time_remaining = Decimal(
                str(time_remaining)
            )
        except Exception as exc:
            raise ValueError(
                "Time remaining must be numeric."
            ) from exc

        if not time_remaining.is_finite():
            raise ValueError(
                "Time remaining must be finite."
            )

        if time_remaining < 0:
            raise ValueError(
                "Time remaining cannot be negative."
            )

        bonus = (
            time_remaining
            * cls.TIME_BONUS_PER_SECOND
        )

        return min(
            bonus,
            cls.MAX_TIME_BONUS,
        )

    # --------------------------------------------------
    # CALCULATE SCORE
    # --------------------------------------------------

    @classmethod
    def calculate_score(
        cls,
        *,
        submitted_answer,
        expected_answer,
        difficulty,
        time_remaining=0,
    ):
        """
        Calculate the score for one puzzle attempt.

        Incorrect answers receive zero points.

        Correct answers receive:

            (Base score + time bonus)
            x difficulty multiplier

        Returns a dictionary containing the result
        and score breakdown.
        """

        difficulty_multiplier = (
            cls.get_difficulty_multiplier(
                difficulty
            )
        )

        correct = cls.is_correct(
            submitted_answer,
            expected_answer,
        )

        if not correct:
            return {
                "correct": False,
                "base_score": 0,
                "time_bonus": 0,
                "difficulty_multiplier": str(
                    difficulty_multiplier
                ),
                "final_score": 0,
            }

        time_bonus = cls.calculate_time_bonus(
            time_remaining
        )

        base_score = Decimal(
            cls.BASE_SCORE
        )

        final_score = (
            base_score + time_bonus
        ) * difficulty_multiplier

        final_score = final_score.quantize(
            cls.SCORE_PRECISION,
            rounding=ROUND_HALF_UP,
        )

        return {
            "correct": True,
            "base_score": int(base_score),
            "time_bonus": int(time_bonus),
            "difficulty_multiplier": str(
                difficulty_multiplier
            ),
            "final_score": int(final_score),
        }

    # --------------------------------------------------
    # CALCULATE TOTAL SCORE
    # --------------------------------------------------

    @classmethod
    def calculate_total_score(cls, attempts):
        """
        Calculate the combined score from multiple
        puzzle attempts.

        Each attempt must contain a final_score.

        This method does not determine match winners
        or perform match settlement.
        """

        if not isinstance(attempts, (list, tuple)):
            raise ValueError(
                "Attempts must be a list or tuple."
            )

        total = Decimal("0")

        for attempt in attempts:

            if not isinstance(attempt, dict):
                raise ValueError(
                    "Each attempt must be a dictionary."
                )

            try:
                score = Decimal(
                    str(attempt["final_score"])
                )
            except (KeyError, TypeError, ValueError):
                raise ValueError(
                    "Each attempt must contain a "
                    "numeric final_score."
                )

            if not score.is_finite() or score < 0:
                raise ValueError(
                    "Attempt scores must be finite "
                    "and non-negative."
                )

            total += score

        return int(
            total.quantize(
                cls.SCORE_PRECISION,
                rounding=ROUND_HALF_UP,
            )
        )