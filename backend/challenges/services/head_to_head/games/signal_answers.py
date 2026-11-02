import re
import unicodedata


class SignalAnswerNormalizer:

    @staticmethod
    def normalize(value):
        if value is None:
            return ""

        value = str(value)

        value = unicodedata.normalize(
            "NFKC",
            value,
        )

        value = value.strip().lower()

        value = re.sub(
            r"\s+",
            " ",
            value,
        )

        value = re.sub(
            r"[.!?,;:]+$",
            "",
            value,
        )

        return value

    @classmethod
    def matches(cls, submitted, expected):
        return (
            cls.normalize(submitted)
            == cls.normalize(expected)
        )