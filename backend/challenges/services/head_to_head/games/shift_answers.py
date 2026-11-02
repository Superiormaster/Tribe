# challenges/services/head_to_head/games/shift_answers.py


class ShiftAnswerNormalizer:
    """
    Validates and normalizes Tribe Shift decisions.

    Client submits:

        {
            "choice": "A"
        }

    The server decides:
        - whether the choice is valid
        - the resulting points
        - the next state
        - the next board
        - the multiplier
    """

    ALLOWED_CHOICES = (
        "A",
        "B",
        "C",
    )

    @classmethod
    def normalize_choice(cls, value):
        if not isinstance(value, str):
            raise ValueError(
                "Shift choice must be a string."
            )

        choice = value.strip().upper()

        if choice not in cls.ALLOWED_CHOICES:
            raise ValueError(
                "Invalid Shift choice."
            )

        return choice

    @classmethod
    def normalize_action(cls, value):
        if not isinstance(value, dict):
            raise ValueError(
                "Shift action requires an object."
            )

        if "choice" not in value:
            raise ValueError(
                "Shift choice is required."
            )

        return {
            "choice": cls.normalize_choice(
                value["choice"]
            )
        }