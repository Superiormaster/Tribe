class MemoryAnswerNormalizer:
    """
    Validates and canonicalizes Memory board positions.

    Client contract:

        {
            "positions": [0, 4]
        }

    Positions are zero-based.
    """

    @staticmethod
    def normalize_positions(value):
        if not isinstance(value, (list, tuple)):
            raise ValueError(
                "Memory positions must be a list."
            )

        normalized = []

        for position in value:
            if isinstance(position, bool):
                raise ValueError(
                    "Memory positions must be integers."
                )

            if not isinstance(position, int):
                raise ValueError(
                    "Memory positions must be integers."
                )

            normalized.append(position)

        if len(normalized) != len(set(normalized)):
            raise ValueError(
                "Memory positions cannot contain duplicates."
            )

        return sorted(normalized)

    @classmethod
    def matches(cls, submitted, expected):
        return (
            cls.normalize_positions(submitted)
            == cls.normalize_positions(expected)
        )