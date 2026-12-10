import random
import secrets


class MemoryPuzzleGenerator:
    """
    Generates server-authoritative Tribe Memory puzzles.

    The client must NEVER receive `server_state`.

    server_state contains:
        - seed
        - original board
        - changed board
        - changed positions

    public_state contains only information the client
    is allowed to see.
    """

    DIFFICULTIES = {
        "easy": {
            "board_size": 6,
            "changes": 1,
            "observe_seconds": 6,
            "answer_seconds": 25,
        },
        "medium": {
            "board_size": 9,
            "changes": 2,
            "observe_seconds": 7,
            "answer_seconds": 20,
        },
        "hard": {
            "board_size": 12,
            "changes": 3,
            "observe_seconds": 8,
            "answer_seconds": 15,
        },
    }

    SYMBOLS = (
        "circle",
        "square",
        "triangle",
        "star",
        "diamond",
        "hexagon",
        "moon",
        "sun",
        "heart",
        "bolt",
        "cross",
        "wave",
    )

    COLORS = (
        "red",
        "blue",
        "green",
        "yellow",
        "purple",
        "orange",
    )

    @classmethod
    def generate(cls, *, difficulty="medium"):
        config = cls.DIFFICULTIES.get(difficulty)

        if config is None:
            raise ValueError(
                "Unsupported Memory difficulty."
            )

        seed = secrets.randbits(64)
        rng = random.Random(seed)

        original_board = cls._generate_board(
            rng=rng,
            size=config["board_size"],
        )

        changed_positions = cls._choose_changed_positions(
            rng=rng,
            size=config["board_size"],
            count=config["changes"],
        )

        changed_board = cls._apply_changes(
            rng=rng,
            board=original_board,
            changed_positions=changed_positions,
        )

        return {
            "server_state": {
                "version": 1,
                "seed": seed,
                "difficulty": difficulty,
                "board_size": config["board_size"],
                "changes_required": config["changes"],
                "observe_seconds": config["observe_seconds"],
                "answer_seconds": config["answer_seconds"],
                "original_board": original_board,
                "changed_board": changed_board,
                "changed_positions": changed_positions,
            },
            "public_state": {
                "version": 1,
                "game": "memory",
                "difficulty": difficulty,
                "phase": "observe",
                "board_size": config["board_size"],
                "changes_required": config["changes"],
                "observe_seconds": config["observe_seconds"],
                "answer_seconds": config["answer_seconds"],
                "board": original_board,
            },
        }

    @classmethod
    def _generate_board(cls, *, rng, size):
        """
        Generate visually distinct tiles.

        Symbols are sampled without replacement so that
        the initial board does not contain duplicate symbols.
        Colors may repeat.
        """

        if size > len(cls.SYMBOLS):
            raise ValueError(
                "Board size exceeds available Memory symbols."
            )

        symbols = rng.sample(
            cls.SYMBOLS,
            size,
        )

        return [
            {
                "position": position,
                "symbol": symbols[position],
                "color": rng.choice(cls.COLORS),
            }
            for position in range(size)
        ]

    @staticmethod
    def _choose_changed_positions(
        *,
        rng,
        size,
        count,
    ):
        if count < 1:
            raise ValueError(
                "Memory must contain at least one change."
            )

        if count > size:
            raise ValueError(
                "Memory change count cannot exceed board size."
            )

        return sorted(
            rng.sample(
                range(size),
                count,
            )
        )

    @classmethod
    def _apply_changes(
        cls,
        *,
        rng,
        board,
        changed_positions,
    ):
        changed_board = [
            dict(item)
            for item in board
        ]

        for position in changed_positions:
            original = board[position]

            change_type = rng.choice(
                (
                    "symbol",
                    "color",
                    "both",
                )
            )

            new_symbol = original["symbol"]
            new_color = original["color"]

            if change_type in ("symbol", "both"):
                alternatives = [
                    symbol
                    for symbol in cls.SYMBOLS
                    if symbol != original["symbol"]
                ]

                new_symbol = rng.choice(
                    alternatives
                )

            if change_type in ("color", "both"):
                alternatives = [
                    color
                    for color in cls.COLORS
                    if color != original["color"]
                ]

                new_color = rng.choice(
                    alternatives
                )

            changed_board[position] = {
                "position": position,
                "symbol": new_symbol,
                "color": new_color,
            }

        return changed_board