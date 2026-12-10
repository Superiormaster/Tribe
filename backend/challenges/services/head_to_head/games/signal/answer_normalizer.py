import re
import unicodedata


class SignalAnswerNormalizer:
    """
    Normalizes player answers before comparing them
    with the expected Signal puzzle answer.

    This class does not determine whether an answer is
    logically correct. It only standardizes its format.
    """

    @staticmethod
    def normalize(value):
        if value is None:
            return ""

        value = str(value)

        # Normalize Unicode characters.
        value = unicodedata.normalize(
            "NFKC",
            value,
        )

        # Remove surrounding whitespace and standardize case.
        value = value.strip().lower()

        # Replace multiple spaces with a single space.
        value = re.sub(
            r"\s+",
            " ",
            value,
        )

        # Remove punctuation at the end of the answer.
        value = re.sub(
            r"[.!?,;:]+$",
            "",
            value,
        )

        return value

    @classmethod
    def matches(cls, submitted, expected):
        """
        Compare a submitted answer with the expected answer.
        """

        return (
            cls.normalize(submitted)
            == cls.normalize(expected)
        )