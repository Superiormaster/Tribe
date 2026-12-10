import random

from .puzzle_bank import SignalPuzzleBank


class SignalPuzzleSelector:
    """
    Selects approved Signal puzzles for matches.

    This class does not permanently store match history.
    The calling match service must persist used_puzzle_ids
    in the database.

    Selection and persistence must happen atomically
    inside the match service.
    """

    def __init__(self, bank):
        if not isinstance(bank, SignalPuzzleBank):
            raise TypeError(
                "SignalPuzzleSelector requires a "
                "SignalPuzzleBank instance."
            )

        self.bank = bank

    # --------------------------------------------------
    # SELECT ONE PUZZLE
    # --------------------------------------------------

    def select(
        self,
        *,
        used_puzzle_ids=None,
        category=None,
        difficulty=None,
        rng=None,
    ):
        """
        Select one unused puzzle.

        Args:
            used_puzzle_ids:
                Puzzle IDs already used in the match.

            category:
                Optional category restriction.

            difficulty:
                Optional difficulty restriction.

            rng:
                Optional random.Random instance for
                reproducible tests.

        Returns:
            A copy of the selected puzzle.
        """

        used_puzzle_ids = set(
            used_puzzle_ids or []
        )

        available = self.get_available(
            used_puzzle_ids=used_puzzle_ids,
            category=category,
            difficulty=difficulty,
        )

        if not available:
            raise ValueError(
                "No unused Signal puzzles remain "
                "for this match."
            )

        rng = rng or random.SystemRandom()

        selected = rng.choice(available)

        return selected

    # --------------------------------------------------
    # GET AVAILABLE PUZZLES
    # --------------------------------------------------

    def get_available(
        self,
        *,
        used_puzzle_ids=None,
        category=None,
        difficulty=None,
    ):
        """
        Return all eligible puzzles excluding those
        already used in the match.
        """

        used_puzzle_ids = set(
            used_puzzle_ids or []
        )

        puzzles = self.bank.filter(
            category=category,
            difficulty=difficulty,
        )

        return [
            puzzle
            for puzzle in puzzles
            if puzzle["id"] not in used_puzzle_ids
        ]

    # --------------------------------------------------
    # SELECT MULTIPLE PUZZLES
    # --------------------------------------------------

    def select_many(
        self,
        *,
        count,
        used_puzzle_ids=None,
        category=None,
        difficulty=None,
        rng=None,
    ):
        """
        Select multiple different puzzles.

        This is useful when a match needs to reserve
        several puzzles before its rounds begin.

        No puzzle ID will appear twice in the result.
        """

        if not isinstance(count, int) or isinstance(count, bool):
            raise ValueError(
                "Puzzle count must be an integer."
            )

        if count < 1:
            raise ValueError(
                "Puzzle count must be greater than zero."
            )

        used_puzzle_ids = set(
            used_puzzle_ids or []
        )

        available = self.get_available(
            used_puzzle_ids=used_puzzle_ids,
            category=category,
            difficulty=difficulty,
        )

        if len(available) < count:
            raise ValueError(
                f"Not enough unused Signal puzzles. "
                f"Requested {count}, "
                f"but only {len(available)} remain."
            )

        rng = rng or random.SystemRandom()

        selected = rng.sample(
            available,
            count,
        )

        return selected