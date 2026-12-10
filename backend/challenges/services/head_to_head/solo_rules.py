from decimal import Decimal, InvalidOperation

class HeadToHeadSoloRules:
    """
    Rules for determining public Solo Head-to-Head results.
    
    This class determines match outcomes only.
    
    It does not:
        - Process financial transactions.
        - Refund entry fees.
        - Update match models.
        - Update player statistics.
        - Settle season fixtures.
    
    The shared HeadToHeadEngine handles game mechanics.
    """
    
    RESULT_PLAYER_ONE_WIN = "player_one_win"
    RESULT_PLAYER_TWO_WIN = "player_two_win"
    RESULT_NO_WINNER = "no_winner"
    
    RESULT_MATCH_COMPLETED = "match_completed"
    RESULT_MATCH_TIMEOUT = "match_timeout"
    RESULT_BOTH_INCOMPLETE = "both_incomplete"
    
    MIN_ROUNDS_FOR_TIMEOUT_RESULT = 2
    
    @staticmethod
    def _validate_round_stat(value, field_name):
        if (
            not isinstance(value, int)
            or isinstance(value, bool)
            or value < 0
        ):
            raise ValueError(
                f"{field_name} must be a non-negative integer."
            )
    
    @staticmethod
    def _validate_score(value, field_name):
        try:
            score = Decimal(str(value))
        except (InvalidOperation, TypeError, ValueError):
            raise ValueError(
                f"{field_name} must be a valid number."
            )
    
        if not score.is_finite():
            raise ValueError(
                f"{field_name} must be finite."
            )
    
        return score
    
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
        match_timed_out=False,
    ):
        """
        Determine the winner using completed round wins.
    
        Aggregate scores do not break a tie in round wins.
        """
    
        cls._validate_round_stat(
            player_one_round_wins,
            "player_one_round_wins",
        )
    
        cls._validate_round_stat(
            player_two_round_wins,
            "player_two_round_wins",
        )
    
        cls._validate_round_stat(
            player_one_round_draws,
            "player_one_round_draws",
        )
    
        cls._validate_round_stat(
            player_two_round_draws,
            "player_two_round_draws",
        )
    
        player_one_score = cls._validate_score(
            player_one_score,
            "player_one_score",
        )
    
        player_two_score = cls._validate_score(
            player_two_score,
            "player_two_score",
        )
    
        if (
            player_one_round_wins
            > player_two_round_wins
        ):
            result = cls.RESULT_PLAYER_ONE_WIN
            winner = "player_one"
    
        elif (
            player_two_round_wins
            > player_one_round_wins
        ):
            result = cls.RESULT_PLAYER_TWO_WIN
            winner = "player_two"
    
        else:
            result = cls.RESULT_NO_WINNER
            winner = None
    
        return {
            "result": result,
            "winner": winner,
            "player_one_score": player_one_score,
            "player_two_score": player_two_score,
            "player_one_round_wins": player_one_round_wins,
            "player_two_round_wins": player_two_round_wins,
            "player_one_round_draws": player_one_round_draws,
            "player_two_round_draws": player_two_round_draws,
            "match_timed_out": match_timed_out,
            "prize_awarded": winner is not None,
            "completion_reason": (
                cls.RESULT_MATCH_TIMEOUT
                if match_timed_out
                else cls.RESULT_MATCH_COMPLETED
            ),
        }
    
    @classmethod
    def determine_incomplete_result(
        cls,
        *,
        completed_rounds,
        player_one_round_wins,
        player_two_round_wins,
        player_one_round_draws=0,
        player_two_round_draws=0,
        player_one_score=Decimal("0"),
        player_two_score=Decimal("0"),
    ):
        """
        Determine the Solo H2H result after match timeout.
    
        At least two completed rounds are required
        to determine a timeout winner.
    
        Aggregate scores never break a tie in round wins.
        """
    
        cls._validate_round_stat(
            completed_rounds,
            "completed_rounds",
        )
    
        if completed_rounds < cls.MIN_ROUNDS_FOR_TIMEOUT_RESULT:
            return {
                "result": cls.RESULT_BOTH_INCOMPLETE,
                "winner": None,
                "player_one_score": cls._validate_score(
                    player_one_score,
                    "player_one_score",
                ),
                "player_two_score": cls._validate_score(
                    player_two_score,
                    "player_two_score",
                ),
                "match_timed_out": True,
                "completed_rounds": completed_rounds,
                "prize_awarded": False,
            }
    
        result = cls.determine_result(
            player_one_round_wins=player_one_round_wins,
            player_two_round_wins=player_two_round_wins,
            player_one_round_draws=player_one_round_draws,
            player_two_round_draws=player_two_round_draws,
            player_one_score=player_one_score,
            player_two_score=player_two_score,
            match_timed_out=True,
        )
    
        result["completed_rounds"] = completed_rounds
    
        return result