

class HeadToHeadSeasonService:

    @staticmethod
    @transaction.atomic
    def create_fixture_round(
        *,
        season,
        match,
        round_number,
    ):
        from challenges.services.head_to_head.engine import (
            HeadToHeadEngine,
        )

        if round_number < 1:
            raise ValueError(
                "Invalid round number."
            )

        try:
            round_type = season.game_types[
                round_number - 1
            ]
        except IndexError:
            raise ValueError(
                "No game type configured for this round."
            )

        return HeadToHeadEngine.create_round(
            match=match,
            round_number=round_number,
            round_type=round_type,
        )