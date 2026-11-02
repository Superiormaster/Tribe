from decimal import Decimal


class HeadToHeadScoring:

    @staticmethod
    def add_match_score(match, user, points):
        points = Decimal(points)

        if points < 0:
            raise ValueError(
                "Score cannot be negative."
            )

        match.add_score(
            user_id=user.id,
            points=points,
        )

    @staticmethod
    def set_round_score(round_obj, user, points):
        points = Decimal(points)

        if points < 0:
            raise ValueError(
                "Score cannot be negative."
            )

        if user.id == round_obj.match.player_one_id:
            round_obj.player_one_score = points
            return

        if user.id == round_obj.match.player_two_id:
            round_obj.player_two_score = points
            return

        raise ValueError(
            "User is not a participant in this round."
        )

    @staticmethod
    def determine_round_winner(round_obj):
        if (
            round_obj.player_one_score
            == round_obj.player_two_score
        ):
            return None

        if (
            round_obj.player_one_score
            > round_obj.player_two_score
        ):
            return round_obj.match.player_one

        return round_obj.match.player_two

    @staticmethod
    def determine_match_winner(match):
        if (
            match.player_one_score
            == match.player_two_score
        ):
            return None

        if (
            match.player_one_score
            > match.player_two_score
        ):
            return match.player_one

        return match.player_two