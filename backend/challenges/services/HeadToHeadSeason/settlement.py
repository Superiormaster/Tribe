from decimal import Decimal

from django.core.exceptions import ValidationError
from django.db import transaction
from django.utils import timezone

from challenges.models import (
    HeadToHeadSeason,
    HeadToHeadSeasonFixture,
    HeadToHeadSeasonPlayer,
    HeadToHeadMatch,
    HeadToHeadRound,
)
from challenges.services.HeadToHeadSeason.leaderboard import (
    HeadToHeadSeasonLeaderboard,
)

from challenges.services.HeadToHeadSeason.fixture_rules import (
    HeadToHeadSeasonFixtureRules,
)


class HeadToHeadSeasonSettlement:
    """
    Settles Head-to-Head Season fixtures.

    Responsibilities:
        - Read completed round results.
        - Use HeadToHeadSeasonFixtureRules to determine outcomes.
        - Settle missed and incomplete fixtures.
        - Update season-player statistics.
        - Store the fixture result.
        - Determine whether every fixture is settled.

    This service does NOT:
        - Create fixtures or matches.
        - Run game rounds.
        - Generate rankings.
        - Distribute TRBC rewards.
    """

    RULES = HeadToHeadSeasonFixtureRules

    @classmethod
    @transaction.atomic
    def settle_fixture(
        cls,
        fixture_id,
        now=None,
        force=False,
    ):
        fixture = (
            HeadToHeadSeasonFixture.objects
            .select_for_update()
            .select_related(
                "season",
                "player_one",
                "player_two",
            )
            .get(pk=fixture_id)
        )

        if (
            fixture.status
            == HeadToHeadSeasonFixture.STATUS_COMPLETED
        ):
            return fixture

        if (
            fixture.status
            == HeadToHeadSeasonFixture.STATUS_CANCELLED
        ):
            raise ValidationError(
                "Cancelled fixtures cannot be settled."
            )

        now = now or timezone.now()

        # ----------------------------------------------------------
        # Fixture deadline validation
        # ----------------------------------------------------------

        if (
            not force
            and fixture.expires_at
            and fixture.expires_at > now
        ):
            if not fixture.match_id:
                raise ValidationError(
                    "Fixture cannot be settled before its deadline."
                )

        # ----------------------------------------------------------
        # Match settlement
        # ----------------------------------------------------------

        if fixture.match_id:
            match = (
                HeadToHeadMatch.objects
                .select_for_update()
                .get(pk=fixture.match_id)
            )

            if match.status == HeadToHeadMatch.STATUS_COMPLETED:

                result = cls._result_from_completed_match(
                    fixture=fixture,
                    match=match,
                )

            elif match.status in (
                HeadToHeadMatch.STATUS_EXPIRED,
                HeadToHeadMatch.STATUS_CANCELLED,
            ):
            
                if (
                    not force
                    and fixture.expires_at
                    and fixture.expires_at > now
                ):
                    raise ValidationError(
                        "An unfinished fixture cannot be settled "
                        "before its deadline."
                    )
            
                # An expired match that actually started should be
                # settled using its completed rounds.
                if (
                    match.status == HeadToHeadMatch.STATUS_EXPIRED
                    and match.started_at
                ):
                    result = cls._result_from_incomplete_match(
                        fixture=fixture,
                        match=match,
                    )
            
                else:
                    # Cancelled or never-started matches use
                    # the existing participation/no-show rules.
                    result = cls._result_from_missed_match(
                        fixture=fixture,
                    )

            else:

                if (
                    not force
                    and fixture.expires_at
                    and fixture.expires_at > now
                ):
                    raise ValidationError(
                        "The match is still in progress."
                    )

                result = cls._result_from_missed_match(
                    fixture=fixture,
                )

        else:

            if (
                not force
                and fixture.expires_at
                and fixture.expires_at > now
            ):
                raise ValidationError(
                    "Fixture cannot be settled before its deadline."
                )

            result = cls._result_from_missed_match(
                fixture=fixture,
            )

        # ----------------------------------------------------------
        # Apply result exactly once
        # ----------------------------------------------------------

        cls._apply_result(
            fixture=fixture,
            result=result,
        )

        fixture.status = (
            HeadToHeadSeasonFixture.STATUS_COMPLETED
        )

        fixture.completed_at = now

        fixture.metadata = {
            **(fixture.metadata or {}),
            "settlement": {
                "result": result["result"],
                "reason": result["reason"],
                "settled_at": now.isoformat(),
                "player_one_points": str(
                    result["player_one_points"]
                ),
                "player_two_points": str(
                    result["player_two_points"]
                ),
            },
        }

        fixture.save(
            update_fields=[
                "status",
                "player_one_points",
                "player_two_points",
                "winner",
                "completed_at",
                "metadata",
                "updated_at",
            ]
        )

        # ----------------------------------------------------------
        # Refresh the season leaderboard after fixture settlement.
        # This recalculates and persists every player's rank.
        # ----------------------------------------------------------
        
        HeadToHeadSeasonLeaderboard.refresh(
            fixture.season_id
        ) 
  
        # ----------------------------------------------------------
        # Generate the next Swiss round when the current round
        # has been completely settled.
        # ----------------------------------------------------------
  
        if fixture.season.format == HeadToHeadSeason.FORMAT_SWISS:
            from challenges.services.HeadToHeadSeason.scheduler import (
                HeadToHeadSeasonScheduler,
            )
  
            HeadToHeadSeasonScheduler.generate_next_swiss_round(
                fixture.season_id
            )
        
        return fixture

    # --------------------------------------------------------------
    # Completed match
    # --------------------------------------------------------------

    @classmethod
    def _result_from_completed_match(
        cls,
        *,
        fixture,
        match,
    ):
        """
        Determine the fixture outcome from exactly three completed
        rounds of the fixture's selected game type.
        """

        rules = cls.RULES

        if match.total_rounds != rules.TOTAL_ROUNDS:
            raise ValidationError(
                "A season fixture must contain exactly three rounds."
            )

        rounds = list(
            match.rounds
            .select_for_update()
            .order_by("round_number")
        )

        if len(rounds) != rules.TOTAL_ROUNDS:
            raise ValidationError(
                "All three rounds must exist before settlement."
            )

        expected_numbers = [1, 2, 3]
        actual_numbers = [
            round_obj.round_number
            for round_obj in rounds
        ]

        if actual_numbers != expected_numbers:
            raise ValidationError(
                "Fixture rounds must be numbered 1, 2, and 3."
            )

        player_one_round_wins = 0
        player_two_round_wins = 0
        round_draws = 0

        player_one_score = Decimal("0")
        player_two_score = Decimal("0")

        for round_obj in rounds:
            if (
                round_obj.status
                != round_obj.STATUS_COMPLETED
            ):
                raise ValidationError(
                    "Every round must be completed before "
                    "the fixture can be settled."
                )

            if round_obj.round_type != fixture.game_type:
                raise ValidationError(
                    "All three rounds must use the fixture's "
                    "selected game type."
                )

            round_one_score = Decimal(
                str(round_obj.player_one_score or 0)
            )
            round_two_score = Decimal(
                str(round_obj.player_two_score or 0)
            )

            player_one_score += round_one_score
            player_two_score += round_two_score

            if round_obj.winner_id == match.player_one_id:
                player_one_round_wins += 1

            elif round_obj.winner_id == match.player_two_id:
                player_two_round_wins += 1

            elif (
                round_obj.winner_id is None
                and round_one_score == round_two_score
            ):
                round_draws += 1

            else:
                raise ValidationError(
                    "A completed round has an invalid or "
                    "inconsistent result."
                )

        rule_result = rules.determine_result(
            player_one_round_wins=player_one_round_wins,
            player_two_round_wins=player_two_round_wins,
            player_one_round_draws=round_draws,
            player_two_round_draws=round_draws,
            player_one_score=player_one_score,
            player_two_score=player_two_score,
        )

        return cls._normalize_result(
            fixture=fixture,
            rule_result=rule_result,
            reason="completed_match",
        )

    # --------------------------------------------------------------
    # Expired, cancelled, or unentered fixture
    # --------------------------------------------------------------

    @classmethod
    def _result_from_missed_match(cls, *, fixture):
        """
        Apply the configured no-show and incomplete-match rules.

        The rules class determines the season points and outcome.
        """

        player_one_entered = cls._player_entered(
            fixture=fixture,
            user_id=fixture.player_one.user_id,
        )

        player_two_entered = cls._player_entered(
            fixture=fixture,
            user_id=fixture.player_two.user_id,
        )

        rule_result = cls.RULES.determine_missed_result(
            player_one_entered=player_one_entered,
            player_two_entered=player_two_entered,
        )

        return cls._normalize_result(
            fixture=fixture,
            rule_result=rule_result,
            reason="missed_or_incomplete_match",
        )

    # --------------------------------------------------------------
    # Convert the central rules result into settlement format
    # --------------------------------------------------------------

    @staticmethod
    def _normalize_result(
        *,
        fixture,
        rule_result,
        reason,
    ):
        winner = rule_result["winner"]

        if winner == "player_one":
            winner_id = fixture.player_one.user_id

        elif winner == "player_two":
            winner_id = fixture.player_two.user_id

        else:
            winner_id = None

        return {
            "result": rule_result["result"],
            "reason": reason,
            "player_one_points": rule_result[
                "player_one_points"
            ],
            "player_two_points": rule_result[
                "player_two_points"
            ],
            "winner_id": winner_id,
            "player_one_score": rule_result[
                "player_one_score"
            ],
            "player_two_score": rule_result[
                "player_two_score"
            ],
        }

    # --------------------------------------------------------------
    # Participation detection
    # --------------------------------------------------------------

    @staticmethod
    def _player_entered(*, fixture, user_id):
        """
        Read player participation from matchmaking metadata.

        This assumes matchmaking.py stores user IDs in:
            fixture.metadata["ready_players"]
        """

        metadata = fixture.metadata or {}

        ready_players = {
            str(player_id)
            for player_id in metadata.get(
                "ready_players",
                [],
            )
        }

        return str(user_id) in ready_players

    # --------------------------------------------------------------
    # Apply result and update statistics exactly once
    # --------------------------------------------------------------

    @classmethod
    def _apply_result(
        cls,
        *,
        fixture,
        result,
    ):
        player_ids = sorted([
            fixture.player_one_id,
            fixture.player_two_id,
        ])

        players = list(
            HeadToHeadSeasonPlayer.objects
            .select_for_update()
            .filter(id__in=player_ids)
            .order_by("id")
        )

        if len(players) != 2:
            raise ValidationError(
                "Both season-player records must exist."
            )

        player_by_id = {
            player.id: player
            for player in players
        }

        player_one = player_by_id[fixture.player_one_id]
        player_two = player_by_id[fixture.player_two_id]

        player_one_points = result["player_one_points"]
        player_two_points = result["player_two_points"]

        player_one_score = result["player_one_score"]
        player_two_score = result["player_two_score"]

        result_type = result["result"]

        # Season points are awarded once per fixture, not per round.
        player_one.points += player_one_points
        player_two.points += player_two_points

        # Record total game scores across the three rounds.
        player_one.score_for += player_one_score
        player_one.score_against += player_two_score

        player_two.score_for += player_two_score
        player_two.score_against += player_one_score

        # ----------------------------------------------------------
        # Wins, losses, and draws
        # ----------------------------------------------------------

        if result_type == cls.RULES.RESULT_PLAYER_ONE_WIN:
            player_one.wins += 1
            player_two.losses += 1

        elif result_type == cls.RULES.RESULT_PLAYER_TWO_WIN:
            player_two.wins += 1
            player_one.losses += 1

        else:
            player_one.draws += 1
            player_two.draws += 1

        # ----------------------------------------------------------
        # Played vs missed
        # ----------------------------------------------------------

        if result_type == cls.RULES.RESULT_DOUBLE_NO_SHOW:
            player_one.matches_missed += 1
            player_two.matches_missed += 1

        elif result_type == cls.RULES.RESULT_PLAYER_ONE_NO_SHOW:
            player_one.matches_missed += 1
            player_two.matches_played += 1

        elif result_type == cls.RULES.RESULT_PLAYER_TWO_NO_SHOW:
            player_two.matches_missed += 1
            player_one.matches_played += 1

        else:
            player_one.matches_played += 1
            player_two.matches_played += 1

        player_one.save(
            update_fields=[
                "matches_played",
                "matches_missed",
                "wins",
                "draws",
                "losses",
                "points",
                "score_for",
                "score_against",
                "updated_at",
            ]
        )

        player_two.save(
            update_fields=[
                "matches_played",
                "matches_missed",
                "wins",
                "draws",
                "losses",
                "points",
                "score_for",
                "score_against",
                "updated_at",
            ]
        )

        fixture.player_one_points = player_one_points
        fixture.player_two_points = player_two_points
        fixture.winner_id = result["winner_id"]

    # --------------------------------------------------------------
    # Bulk settlement
    # --------------------------------------------------------------

    @classmethod
    def settle_expired_fixtures(cls, *, season_id):
        """
        Settle every overdue fixture that has not already been settled.
        """

        now = timezone.now()

        fixture_ids = list(
            HeadToHeadSeasonFixture.objects
            .filter(
                season_id=season_id,
                expires_at__lte=now,
                status__in=[
                    HeadToHeadSeasonFixture.STATUS_SCHEDULED,
                    HeadToHeadSeasonFixture.STATUS_READY,
                ],
            )
            .order_by("expires_at")
            .values_list("id", flat=True)
        )

        settled = 0

        for fixture_id in fixture_ids:
            try:
                fixture = cls.settle_fixture(fixture_id)

            except (
                ValidationError,
                HeadToHeadSeasonFixture.DoesNotExist,
                HeadToHeadMatch.DoesNotExist,
            ):
                continue

            if (
                fixture.status
                == HeadToHeadSeasonFixture.STATUS_COMPLETED
            ):
                settled += 1

        return settled

    # --------------------------------------------------------------
    # Season completion check
    # --------------------------------------------------------------

    @staticmethod
    def all_fixtures_settled(season_id):
        season = HeadToHeadSeason.objects.get(
            pk=season_id
        )
    
        if season.format == HeadToHeadSeason.FORMAT_SWISS:
            from challenges.services.HeadToHeadSeason.scheduler import (
                HeadToHeadSeasonScheduler,
            )
    
            return (
                HeadToHeadSeasonScheduler.is_swiss_complete(
                    season
                )
            )
    
        return not (
            HeadToHeadSeasonFixture.objects
            .filter(season=season)
            .exclude(
                status__in=[
                    HeadToHeadSeasonFixture.STATUS_COMPLETED,
                    HeadToHeadSeasonFixture.STATUS_CANCELLED,
                ]
            )
            .exists()
        )

    @classmethod
    def _result_from_incomplete_match(
        cls,
        *,
        fixture,
        match,
    ):
        """
        Settle a season match that expired after starting,
        using only its completed rounds.
        """
    
        rounds = list(
            match.rounds
            .select_for_update()
            .filter(
                status=HeadToHeadRound.STATUS_COMPLETED
            )
            .order_by("round_number")
        )
    
        # No completed rounds: use the existing participation rules.
        if not rounds:
            return cls._result_from_missed_match(
                fixture=fixture,
            )
    
        if len(rounds) >= cls.RULES.TOTAL_ROUNDS:
            raise ValidationError(
                "A match with three completed rounds must use "
                "normal completed-match settlement."
            )
    
        player_one_round_wins = 0
        player_two_round_wins = 0
        round_draws = 0
    
        player_one_score = Decimal("0")
        player_two_score = Decimal("0")
    
        for round_obj in rounds:
            if round_obj.round_type != fixture.game_type:
                raise ValidationError(
                    "Completed rounds must use the fixture's "
                    "selected game type."
                )
    
            score_one = Decimal(
                str(round_obj.player_one_score or 0)
            )
            score_two = Decimal(
                str(round_obj.player_two_score or 0)
            )
    
            player_one_score += score_one
            player_two_score += score_two
    
            if round_obj.winner_id == match.player_one_id:
                player_one_round_wins += 1
    
            elif round_obj.winner_id == match.player_two_id:
                player_two_round_wins += 1
    
            elif (
                round_obj.winner_id is None
                and score_one == score_two
            ):
                round_draws += 1
    
            else:
                raise ValidationError(
                    "A completed round has an invalid result."
                )
    
        rule_result = cls.RULES.determine_incomplete_result(
            player_one_round_wins=player_one_round_wins,
            player_two_round_wins=player_two_round_wins,
            player_one_round_draws=round_draws,
            player_two_round_draws=round_draws,
            player_one_score=player_one_score,
            player_two_score=player_two_score,
        )
    
        return cls._normalize_result(
            fixture=fixture,
            rule_result=rule_result,
            reason="gameplay_timeout_after_completed_rounds",
        )

    @classmethod
    @transaction.atomic
    def settle_and_check_season(cls, season_id):
        settled = cls.settle_expired_fixtures(
            season_id=season_id,
        )

        complete = cls.all_fixtures_settled(
            season_id=season_id,
        )

        return {
            "settled": settled,
            "complete": complete,
        }