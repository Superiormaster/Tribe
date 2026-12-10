import re
from decimal import Decimal, InvalidOperation


class SignalPuzzleValidator:
    """
    Validates Signal puzzles before they enter the
    approved puzzle collection.

    This validator checks structural correctness.
    Human review and answer testing are still required
    to establish that a puzzle is logically correct.
    """

    CATEGORIES = {
        "sequence": "SEQ",
        "transformation": "TRN",
        "relationship": "REL",
        "classification": "CLS",
        "constraint": "CST",
        "deduction": "DED",
    }

    DIFFICULTIES = {
        "easy": "E",
        "medium": "M",
        "hard": "H",
    }

    ANSWER_TYPES = {
        "number",
        "text",
    }

    REQUIRED_FIELDS = {
        "id",
        "category",
        "difficulty",
        "prompt",
        "examples",
        "answer",
        "answer_type",
        "signals",
    }

    @classmethod
    def validate(cls, puzzle):
        """
        Validate one puzzle.

        Returns True if structurally valid.
        Raises ValueError if validation fails.
        """

        if not isinstance(puzzle, dict):
            raise ValueError(
                "A Signal puzzle must be a dictionary."
            )

        missing_fields = (
            cls.REQUIRED_FIELDS - puzzle.keys()
        )

        if missing_fields:
            raise ValueError(
                f"Missing required fields: "
                f"{', '.join(sorted(missing_fields))}"
            )

        cls._validate_id(puzzle)
        cls._validate_category(puzzle)
        cls._validate_difficulty(puzzle)
        cls._validate_prompt(puzzle)
        cls._validate_answer(puzzle)
        cls._validate_examples(puzzle)
        cls._validate_signals(puzzle)

        return True

    # --------------------------------------------------
    # ID
    # --------------------------------------------------

    @classmethod
    def _validate_id(cls, puzzle):
        puzzle_id = puzzle["id"]

        if not isinstance(puzzle_id, str):
            raise ValueError(
                "Puzzle ID must be a string."
            )

        category = puzzle["category"]
        difficulty = puzzle["difficulty"]

        if category not in cls.CATEGORIES:
            raise ValueError(
                "Cannot validate puzzle ID with "
                "an unsupported category."
            )

        if difficulty not in cls.DIFFICULTIES:
            raise ValueError(
                "Cannot validate puzzle ID with "
                "an unsupported difficulty."
            )

        category_code = cls.CATEGORIES[category]
        difficulty_code = cls.DIFFICULTIES[difficulty]

        pattern = (
            rf"^SIG-{category_code}-"
            rf"{difficulty_code}-\d{{4,}}$"
        )

        if not re.fullmatch(pattern, puzzle_id):
            raise ValueError(
                f"Invalid puzzle ID: {puzzle_id}. "
                f"Expected format: "
                f"SIG-{category_code}-"
                f"{difficulty_code}-0001."
            )

    # --------------------------------------------------
    # CATEGORY
    # --------------------------------------------------

    @classmethod
    def _validate_category(cls, puzzle):
        if puzzle["category"] not in cls.CATEGORIES:
            raise ValueError(
                f"Unsupported puzzle category: "
                f"{puzzle['category']}"
            )

    # --------------------------------------------------
    # DIFFICULTY
    # --------------------------------------------------

    @classmethod
    def _validate_difficulty(cls, puzzle):
        if puzzle["difficulty"] not in cls.DIFFICULTIES:
            raise ValueError(
                f"Unsupported puzzle difficulty: "
                f"{puzzle['difficulty']}"
            )

    # --------------------------------------------------
    # PROMPT
    # --------------------------------------------------

    @staticmethod
    def _validate_prompt(puzzle):
        prompt = puzzle["prompt"]

        if not isinstance(prompt, str):
            raise ValueError(
                "Puzzle prompt must be a string."
            )

        if not prompt.strip():
            raise ValueError(
                "Puzzle prompt cannot be empty."
            )

    # --------------------------------------------------
    # ANSWER
    # --------------------------------------------------

    @classmethod
    def _validate_answer(cls, puzzle):
        answer = puzzle["answer"]
        answer_type = puzzle["answer_type"]

        if answer_type not in cls.ANSWER_TYPES:
            raise ValueError(
                f"Unsupported answer type: {answer_type}"
            )

        if answer is None:
            raise ValueError(
                "Puzzle answer cannot be empty."
            )

        answer = str(answer).strip()

        if not answer:
            raise ValueError(
                "Puzzle answer cannot be empty."
            )

        if answer_type == "number":
            try:
                Decimal(answer)
            except InvalidOperation:
                raise ValueError(
                    "A numeric puzzle must have "
                    "a valid numeric answer."
                )

    # --------------------------------------------------
    # EXAMPLES
    # --------------------------------------------------

    @staticmethod
    def _validate_examples(puzzle):
        examples = puzzle["examples"]

        if not isinstance(examples, list):
            raise ValueError(
                "Puzzle examples must be a list."
            )

        for index, example in enumerate(examples):
            if not isinstance(example, dict):
                raise ValueError(
                    f"Example {index + 1} must be a dictionary."
                )

            if not example:
                raise ValueError(
                    f"Example {index + 1} cannot be empty."
                )

            for key, value in example.items():
                if not isinstance(key, str) or not key.strip():
                    raise ValueError(
                        f"Example {index + 1} has an invalid field name."
                    )

                if value is None:
                    raise ValueError(
                        f"Example {index + 1} contains a null value."
                    )

    # --------------------------------------------------
    # SIGNALS / HINTS
    # --------------------------------------------------

    @staticmethod
    def _validate_signals(puzzle):
        signals = puzzle["signals"]

        if not isinstance(signals, list):
            raise ValueError(
                "Puzzle signals must be a list."
            )

        if not signals:
            raise ValueError(
                "A puzzle must contain at least one signal."
            )

        for index, signal in enumerate(signals):
            if not isinstance(signal, dict):
                raise ValueError(
                    f"Signal {index + 1} must be a dictionary."
                )

            if "question" not in signal:
                raise ValueError(
                    f"Signal {index + 1} is missing its question."
                )

            if "answer" not in signal:
                raise ValueError(
                    f"Signal {index + 1} is missing its answer."
                )

            question = signal["question"]

            if not isinstance(question, str) or not question.strip():
                raise ValueError(
                    f"Signal {index + 1} has an invalid question."
                )

            if not isinstance(signal["answer"], bool):
                raise ValueError(
                    f"Signal {index + 1} answer must be boolean."
                )

    # --------------------------------------------------
    # COMPLETE PUZZLE BANK
    # --------------------------------------------------

    @classmethod
    def validate_bank(cls, puzzles):
        """
        Validate an entire puzzle collection.

        Also checks that puzzle IDs are unique.
        """

        if not isinstance(puzzles, (list, tuple)):
            raise ValueError(
                "The Signal puzzle bank must be a list or tuple."
            )

        if not puzzles:
            raise ValueError(
                "The Signal puzzle bank cannot be empty."
            )

        used_ids = set()

        for index, puzzle in enumerate(puzzles):
            try:
                cls.validate(puzzle)
            except ValueError as error:
                raise ValueError(
                    f"Invalid puzzle at bank position "
                    f"{index + 1}: {error}"
                ) from error

            puzzle_id = puzzle["id"]

            if puzzle_id in used_ids:
                raise ValueError(
                    f"Duplicate Signal puzzle ID: {puzzle_id}"
                )

            used_ids.add(puzzle_id)

        return True