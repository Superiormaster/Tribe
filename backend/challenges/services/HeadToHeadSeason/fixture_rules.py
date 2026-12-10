from decimal import Decimal


class HeadToHeadSeasonFixtureRules:
    """
    Central rules for determining Head-to-Head Season fixture results.

    Each fixture contains three rounds of the same game type.

    Normal fixture scoring:
        Win  = 3 season points
        Draw = 1 season point per player
        Loss = 0 season points

    The number of rounds won determines the fixture result.
    Individual rounds do not award season points independently.
    """

    TOTAL_ROUNDS = 3

    POINT_WIN = Decimal("3")
    POINT_DRAW = Decimal("1")
    POINT_LOSS = Decimal("0")

    RESULT_PLAYER_ONE_WIN = "player_one_win"
    RESULT_PLAYER_TWO_WIN = "player_two_win"
    RESULT_DRAW = "draw"

    RESULT_DOUBLE_NO_SHOW = "double_no_show"
    RESULT_PLAYER_ONE_NO_SHOW = "player_one_no_show"
    RESULT_PLAYER_TWO_NO_SHOW = "player_two_no_show"
    RESULT_BOTH_INCOMPLETE = "both_incomplete"

    @classmethod
    def determine_result(
        cls,
        *,
        player_one_round_wins,
        player_two_round_wins,
        player_one_round_draws=0,
        player_two_round_draws=0,
        player_one_score=Decimal("0"),
        player_two_score=Decimal("0"),
    ):
        """
        Determine the fixture outcome from the three round results.

        Draw policy:
            If both players win the same number of rounds,
            the fixture is a draw.

        Aggregate scores do not break a tie in round wins.

        The caller must ensure that all three rounds have finished
        and that the supplied round statistics are valid.
        """

        values = (
            player_one_round_wins,
            player_two_round_wins,
            player_one_round_draws,
            player_two_round_draws,
        )

        if any(
            not isinstance(value, int) or value < 0
            for value in values
        ):
            raise ValueError(
                "Round statistics must be non-negative integers."
            )

        if (
            player_one_round_wins
            + player_two_round_wins
            + max(
                player_one_round_draws,
                player_two_round_draws,
            )
            != cls.TOTAL_ROUNDS
        ):
            raise ValueError(
                "The fixture must contain exactly three resolved rounds."
            )

        if (
            player_one_round_draws
            != player_two_round_draws
        ):
            raise ValueError(
                "Both players must have the same number of drawn rounds."
            )

        player_one_score = Decimal(str(player_one_score))
        player_two_score = Decimal(str(player_two_score))

        if (
            player_one_round_wins
            > player_two_round_wins
        ):
            return cls._result(
                result=cls.RESULT_PLAYER_ONE_WIN,
                player_one_points=cls.POINT_WIN,
                player_two_points=cls.POINT_LOSS,
                winner="player_one",
                player_one_score=player_one_score,
                player_two_score=player_two_score,
            )

        if (
            player_two_round_wins
            > player_one_round_wins
        ):
            return cls._result(
                result=cls.RESULT_PLAYER_TWO_WIN,
                player_one_points=cls.POINT_LOSS,
                player_two_points=cls.POINT_WIN,
                winner="player_two",
                player_one_score=player_one_score,
                player_two_score=player_two_score,
            )

        return cls._result(
            result=cls.RESULT_DRAW,
            player_one_points=cls.POINT_DRAW,
            player_two_points=cls.POINT_DRAW,
            winner=None,
            player_one_score=player_one_score,
            player_two_score=player_two_score,
        )

    @classmethod
    def determine_missed_result(
        cls,
        *,
        player_one_entered,
        player_two_entered,
    ):
        """
        Determine the result when a fixture was not completed.

        Rules:
            Neither entered:
                Draw; one point each.

            Player one entered, player two did not:
                Player one wins; three points.

            Player two entered, player one did not:
                Player two wins; three points.

            Both entered but neither completed:
                Draw; one point each.
        """

        if not player_one_entered and not player_two_entered:
            return cls._result(
                result=cls.RESULT_DOUBLE_NO_SHOW,
                player_one_points=cls.POINT_DRAW,
                player_two_points=cls.POINT_DRAW,
                winner=None,
                player_one_score=Decimal("0"),
                player_two_score=Decimal("0"),
            )

        if player_one_entered and not player_two_entered:
            return cls._result(
                result=cls.RESULT_PLAYER_TWO_NO_SHOW,
                player_one_points=cls.POINT_WIN,
                player_two_points=cls.POINT_LOSS,
                winner="player_one",
                player_one_score=Decimal("0"),
                player_two_score=Decimal("0"),
            )

        if player_two_entered and not player_one_entered:
            return cls._result(
                result=cls.RESULT_PLAYER_ONE_NO_SHOW,
                player_one_points=cls.POINT_LOSS,
                player_two_points=cls.POINT_WIN,
                winner="player_two",
                player_one_score=Decimal("0"),
                player_two_score=Decimal("0"),
            )

        return cls._result(
            result=cls.RESULT_BOTH_INCOMPLETE,
            player_one_points=cls.POINT_DRAW,
            player_two_points=cls.POINT_DRAW,
            winner=None,
            player_one_score=Decimal("0"),
            player_two_score=Decimal("0"),
        )

    @staticmethod
    def _result(
        *,
        result,
        player_one_points,
        player_two_points,
        winner,
        player_one_score,
        player_two_score,
    ):
        return {
            "result": result,
            "player_one_points": player_one_points,
            "player_two_points": player_two_points,
            "winner": winner,
            "player_one_score": player_one_score,
            "player_two_score": player_two_score,
        }

    @classmethod
    def determine_incomplete_result(
        cls,
        *,
        player_one_round_wins,
        player_two_round_wins,
        player_one_round_draws=0,
        player_two_round_draws=0,
        player_one_score=Decimal("0"),
        player_two_score=Decimal("0"),
    ):
        """
        Determine the fixture outcome when the gameplay deadline
        expires before all three rounds are completed.
    
        Only completed rounds count.
    
        More completed-round wins = fixture win.
        Equal completed-round wins = fixture draw.
        """
    
        values = (
            player_one_round_wins,
            player_two_round_wins,
            player_one_round_draws,
            player_two_round_draws,
        )
    
        if any(
            not isinstance(value, int) or value < 0
            for value in values
        ):
            raise ValueError(
                "Round statistics must be non-negative integers."
            )
    
        resolved_rounds = (
            player_one_round_wins
            + player_two_round_wins
            + player_one_round_draws
        )
    
        if (
            player_one_round_draws
            != player_two_round_draws
        ):
            raise ValueError(
                "Both players must have the same number of drawn rounds."
            )
    
        if not 1 <= resolved_rounds < cls.TOTAL_ROUNDS:
            raise ValueError(
                "An incomplete fixture must have one or two "
                "completed rounds."
            )
    
        player_one_score = Decimal(str(player_one_score))
        player_two_score = Decimal(str(player_two_score))
    
        if player_one_round_wins > player_two_round_wins:
            return cls._result(
                result=cls.RESULT_PLAYER_ONE_WIN,
                player_one_points=cls.POINT_WIN,
                player_two_points=cls.POINT_LOSS,
                winner="player_one",
                player_one_score=player_one_score,
                player_two_score=player_two_score,
            )
    
        if player_two_round_wins > player_one_round_wins:
            return cls._result(
                result=cls.RESULT_PLAYER_TWO_WIN,
                player_one_points=cls.POINT_LOSS,
                player_two_points=cls.POINT_WIN,
                winner="player_two",
                player_one_score=player_one_score,
                player_two_score=player_two_score,
            )
    
        return cls._result(
            result=cls.RESULT_DRAW,
            player_one_points=cls.POINT_DRAW,
            player_two_points=cls.POINT_DRAW,
            winner=None,
            player_one_score=player_one_score,
            player_two_score=player_two_score,
        )