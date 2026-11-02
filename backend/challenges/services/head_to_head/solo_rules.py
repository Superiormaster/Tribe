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
        Determine the public Solo H2H result when the
        overall match expires before normal completion.
    
        At least two completed rounds are required to
        determine a timeout winner.
    
        An established round-win advantage determines
        the winner. Aggregate scores do not break a tie.
    
        This method determines the result only. It does
        not process refunds, rewards, or financial settlement.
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