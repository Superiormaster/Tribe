from copy import deepcopy

from .puzzle_validator import SignalPuzzleValidator


class SignalPuzzleBank:
    """
    Central repository for approved Signal puzzles.

    Only structurally valid puzzles can enter the bank.

    Puzzle selection and match-level duplicate prevention
    are handled separately by SignalPuzzleSelector.
    """

    def __init__(self, puzzles=None):
        self._puzzles = {}
        self._categories = {}

        if puzzles is not None:
            self.load(puzzles)

    # --------------------------------------------------
    # LOAD PUZZLES
    # --------------------------------------------------

    def load(self, puzzles):
        """
        Validate and load a complete puzzle collection.

        Existing puzzles are replaced only after the
        incoming collection passes validation.
        """

        SignalPuzzleValidator.validate_bank(puzzles)

        new_puzzles = {}

        for puzzle in puzzles:
            puzzle_id = puzzle["id"]

            new_puzzles[puzzle_id] = deepcopy(puzzle)

        self._puzzles = new_puzzles

        self._rebuild_indexes()

        return len(self._puzzles)

    # --------------------------------------------------
    # ADD A SINGLE PUZZLE
    # --------------------------------------------------

    def add(self, puzzle):
        """
        Validate and add one puzzle.

        Existing puzzle IDs cannot be overwritten.
        """

        SignalPuzzleValidator.validate(puzzle)

        puzzle_id = puzzle["id"]

        if puzzle_id in self._puzzles:
            raise ValueError(
                f"Puzzle already exists: {puzzle_id}"
            )

        self._puzzles[puzzle_id] = deepcopy(puzzle)

        self._rebuild_indexes()

        return puzzle_id

    # --------------------------------------------------
    # RETRIEVE BY ID
    # --------------------------------------------------

    def get(self, puzzle_id):
        """
        Retrieve one puzzle by its unique ID.

        Returns a copy so external code cannot modify
        the approved puzzle stored in the bank.
        """

        puzzle = self._puzzles.get(puzzle_id)

        if puzzle is None:
            return None

        return deepcopy(puzzle)

    # --------------------------------------------------
    # CHECK EXISTENCE
    # --------------------------------------------------

    def contains(self, puzzle_id):
        return puzzle_id in self._puzzles

    # --------------------------------------------------
    # FILTER PUZZLES
    # --------------------------------------------------

    def filter(
        self,
        *,
        category=None,
        difficulty=None,
    ):
        """
        Return puzzles matching the supplied filters.

        Both filters are optional.
        """

        if category is not None:
            if category not in SignalPuzzleValidator.CATEGORIES:
                raise ValueError(
                    f"Unsupported Signal category: {category}"
                )

        if difficulty is not None:
            if difficulty not in SignalPuzzleValidator.DIFFICULTIES:
                raise ValueError(
                    f"Unsupported Signal difficulty: {difficulty}"
                )

        results = []

        for puzzle in self._puzzles.values():

            if (
                category is not None
                and puzzle["category"] != category
            ):
                continue

            if (
                difficulty is not None
                and puzzle["difficulty"] != difficulty
            ):
                continue

            results.append(deepcopy(puzzle))

        return results

    # --------------------------------------------------
    # CATEGORY ACCESS
    # --------------------------------------------------

    def get_category(self, category):
        """
        Return all puzzles belonging to one category.
        """

        return self.filter(category=category)

    # --------------------------------------------------
    # DIFFICULTY ACCESS
    # --------------------------------------------------

    def get_difficulty(self, difficulty):
        """
        Return all puzzles belonging to one difficulty.
        """

        return self.filter(difficulty=difficulty)

    # --------------------------------------------------
    # REBUILD CATEGORY INDEX
    # --------------------------------------------------

    def _rebuild_indexes(self):
        self._categories = {}

        for puzzle_id, puzzle in self._puzzles.items():
            category = puzzle["category"]

            self._categories.setdefault(
                category,
                [],
            ).append(puzzle_id)

    # --------------------------------------------------
    # CATEGORY COUNTS
    # --------------------------------------------------

    def category_counts(self):
        """
        Return the number of puzzles in each category.
        """

        return {
            category: len(puzzle_ids)
            for category, puzzle_ids in self._categories.items()
        }

    # --------------------------------------------------
    # DIFFICULTY COUNTS
    # --------------------------------------------------

    def difficulty_counts(self):
        """
        Return the number of puzzles at each difficulty.
        """

        counts = {
            difficulty: 0
            for difficulty in SignalPuzzleValidator.DIFFICULTIES
        }

        for puzzle in self._puzzles.values():
            counts[puzzle["difficulty"]] += 1

        return counts

    # --------------------------------------------------
    # TOTAL COUNT
    # --------------------------------------------------

    def count(self):
        return len(self._puzzles)

    # --------------------------------------------------
    # ALL PUZZLE IDS
    # --------------------------------------------------

    def get_all_ids(self):
        return list(self._puzzles.keys())

    # --------------------------------------------------
    # CLEAR BANK
    # --------------------------------------------------

    def clear(self):
        """
        Clear the in-memory bank.

        This does not delete any external puzzle files
        or database records.
        """

        self._puzzles.clear()
        self._categories.clear()