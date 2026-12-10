from django.core.exceptions import ValidationError
from django.db import transaction
from django.utils import timezone

from challenges.models import (
    HeadToHeadMatch,
    HeadToHeadSeason,
    HeadToHeadSeasonFixture,
    HeadToHeadSeasonPlayer,
)

from challenges.services.HeadToHeadSeason.settlement import (
    HeadToHeadSeasonSettlement,
)

from challenges.services.HeadToHeadSeason.leaderboard import (
    HeadToHeadSeasonLeaderboard,
)

from challenges.services.head_to_head.engine import (
    HeadToHeadEngine,
)


class HeadToHeadSeasonTimeoutService:
    """
    Handles season-level expiration.

    This is separate from individual HeadToHeadMatch timeout.

    Responsibilities:
        - Detect expired OPEN and LIVE seasons.
        - Determine whether any match was actually played.
        - Settle remaining season fixtures when matches were played.
        - Complete seasons without TRBC rewards.
        - Preserve season points and leaderboard results.
        - Record a detailed timeout explanation.

    This service does NOT:
        - Distribute TRBC.
        - Charge entry fees.
        - Modify Practice game behavior.
        - Change individual match timeout rules.
    """

    TIMEOUT_REASON = "season_timeout"

    TIMEOUT_NOTICE = (
        "This season has ended because its scheduled end time "
        "has passed. Season results and points have been finalized "
        "where applicable. However, this season ended through "
        "timeout and is not eligible for TRBC rewards. Only season "
        "points are counted. No TRBC reward will be distributed "
        "for this season."
    )

    NO_MATCH_NOTICE = (
        "This season has ended because its scheduled end time "
        "has passed. No match was played before the deadline, "
        "so no season points or TRBC rewards were awarded."
    )

    ELIGIBLE_STATUSES = [
        HeadToHeadSeason.STATUS_OPEN,
        HeadToHeadSeason.STATUS_LIVE,
    ]

    # ----------------------------------------------------------
    # Public entry point
    # ----------------------------------------------------------

    @classmethod
    @transaction.atomic
    def process_expired_season(
        cls,
        season_id,
        now=None,
    ):
        now = now or timezone.now()

        season = (
            HeadToHeadSeason.objects
            .select_for_update()
            .get(pk=season_id)
        )

        if season.status == HeadToHeadSeason.STATUS_COMPLETED:
            return {
                "season_id": season.id,
                "status": season.status,
                "already_completed": True,
                "timed_out": (
                    (season.metadata or {}).get(
                        "completion",
                        {},
                    ).get("reason") == cls.TIMEOUT_REASON
                ),
                "rewards_paid": False,
            }

        if season.status not in cls.ELIGIBLE_STATUSES:
            return {
                "season_id": season.id,
                "status": season.status,
                "already_completed": False,
                "timed_out": False,
                "processed": False,
            }

        if not season.ends_at or season.ends_at > now:
            return {
                "season_id": season.id,
                "status": season.status,
                "already_completed": False,
                "timed_out": False,
                "processed": False,
                "reason": "season_not_expired",
            }

        fixtures = list(
            HeadToHeadSeasonFixture.objects
            .select_for_update()
            .filter(season=season)
            .select_related(
                "match",
                "player_one",
                "player_two",
            )
            .order_by("id")
        )

        players = list(
            HeadToHeadSeasonPlayer.objects
            .select_for_update()
            .filter(season=season)
            .select_related("user")
        )

        # ------------------------------------------------------
        # Determine whether a match was actually played.
        # ------------------------------------------------------

        played_match_exists = cls._has_played_match(
            fixtures=fixtures,
            players=players,
        )

        # ------------------------------------------------------
        # No match was played.
        # ------------------------------------------------------

        if not played_match_exists:
            return cls._complete_without_matches(
                season=season,
                fixtures=fixtures,
                now=now,
            )

        # ------------------------------------------------------
        # Matches were played.
        # Finalize all remaining fixtures.
        # ------------------------------------------------------

        cls._settle_remaining_fixtures(
            fixtures=fixtures,
            now=now,
        )

        # Refresh the leaderboard after all fixture points
        # and statistics have been applied.
        leaderboard = HeadToHeadSeasonLeaderboard.refresh(
            season.id
        )

        # ------------------------------------------------------
        # Complete the season without TRBC rewards.
        # ------------------------------------------------------

        cls._complete_season(
            season=season,
            now=now,
            notice=cls.TIMEOUT_NOTICE,
            played_matches=True,
            leaderboard=leaderboard,
        )

        return {
            "season_id": season.id,
            "status": season.status,
            "timed_out": True,
            "played_matches": True,
            "player_count": len(players),
            "rewards_paid": False,
            "reward_eligible": False,
            "notice": cls.TIMEOUT_NOTICE,
        }

    # ----------------------------------------------------------
    # Match activity detection
    # ----------------------------------------------------------

    @staticmethod
    def _has_played_match(*, fixtures, players):
        """
        Determine whether at least one actual match was played.

        A scheduled fixture or a match merely created in WAITING
        or READY state does not count as a played match.

        A match counts as played if it has started, is currently
        live, or has completed.
        """

        for fixture in fixtures:
            match = fixture.match

            if not match:
                continue

            if match.started_at is not None:
                return True

            if match.status in [
                HeadToHeadMatch.STATUS_LIVE,
                HeadToHeadMatch.STATUS_COMPLETED,
            ]:
                return True

        # This is an additional safeguard for previously settled
        # season statistics.
        return any(
            player.matches_played > 0
            for player in players
        )

    # ----------------------------------------------------------
    # No-match completion
    # ----------------------------------------------------------

    @classmethod
    def _complete_without_matches(
        cls,
        *,
        season,
        fixtures,
        now,
    ):
        """
        Complete a season where no match was played.

        No fixture points are awarded.

        Remaining fixtures are cancelled rather than passed
        through missed-match scoring.
        """

        for fixture in fixtures:
            if fixture.status in [
                HeadToHeadSeasonFixture.STATUS_COMPLETED,
                HeadToHeadSeasonFixture.STATUS_CANCELLED,
            ]:
                continue

            match = fixture.match

            if match and match.status in [
                HeadToHeadMatch.STATUS_WAITING,
                HeadToHeadMatch.STATUS_READY,
                HeadToHeadMatch.STATUS_LIVE,
            ]:
                match.status = HeadToHeadMatch.STATUS_EXPIRED
                match.completed_at = now

                match.save(
                    update_fields=[
                        "status",
                        "completed_at",
                    ]
                )

            fixture.status = (
                HeadToHeadSeasonFixture.STATUS_CANCELLED
            )
            fixture.completed_at = now

            fixture.metadata = {
                **(fixture.metadata or {}),
                "completion": {
                    "reason": cls.TIMEOUT_REASON,
                    "played": False,
                    "points_awarded": False,
                    "reward_eligible": False,
                },
            }

            fixture.save(
                update_fields=[
                    "status",
                    "completed_at",
                    "metadata",
                ]
            )

        cls._complete_season(
            season=season,
            now=now,
            notice=cls.NO_MATCH_NOTICE,
            played_matches=False,
            leaderboard=[],
        )

        return {
            "season_id": season.id,
            "status": season.status,
            "timed_out": True,
            "played_matches": False,
            "points_awarded": False,
            "rewards_paid": False,
            "reward_eligible": False,
            "notice": cls.NO_MATCH_NOTICE,
        }

    # ----------------------------------------------------------
    # Remaining fixture settlement
    # ----------------------------------------------------------

    @classmethod
    def _settle_remaining_fixtures(
        cls,
        *,
        fixtures,
        now,
    ):
        """
        Finalize outstanding fixtures at the season deadline.

        Completed matches retain their normal fixture results.

        Matches still in progress are stopped and processed using
        the season's existing incomplete/missed fixture rules.

        The force=True argument allows the season deadline to
        settle fixtures whose individual expires_at is later than
        the season deadline.
        """

        for fixture in fixtures:
            if fixture.status in [
                HeadToHeadSeasonFixture.STATUS_COMPLETED,
                HeadToHeadSeasonFixture.STATUS_CANCELLED,
            ]:
                continue

            match = fixture.match

            if match:
                if match.status == HeadToHeadMatch.STATUS_LIVE:
                    HeadToHeadEngine.finish_match(
                        match_id=match.id,
                        reason="season_timeout",
                    )

                    match.refresh_from_db()

                    if match.status not in [
                        HeadToHeadMatch.STATUS_COMPLETED,
                        HeadToHeadMatch.STATUS_EXPIRED,
                        HeadToHeadMatch.STATUS_CANCELLED,
                    ]:
                        match.status = HeadToHeadMatch.STATUS_EXPIRED
                        match.completed_at = now

                        match.save(
                            update_fields=[
                                "status",
                                "completed_at",
                            ]
                        )

                elif match.status in [
                    HeadToHeadMatch.STATUS_WAITING,
                    HeadToHeadMatch.STATUS_READY,
                ]:
                    match.status = HeadToHeadMatch.STATUS_EXPIRED
                    match.completed_at = now

                    match.save(
                        update_fields=[
                            "status",
                            "completed_at",
                        ]
                    )

            # The fixture settlement service must support force=True.
            HeadToHeadSeasonSettlement.settle_fixture(
                fixture.id,
                now=now,
                force=True,
            )

    # ----------------------------------------------------------
    # Final season completion
    # ----------------------------------------------------------

    @classmethod
    def _complete_season(
        cls,
        *,
        season,
        now,
        notice,
        played_matches,
        leaderboard,
    ):
        metadata = season.metadata or {}
    
        metadata["completion"] = {
            "reason": cls.TIMEOUT_REASON,
            "completed_at": now.isoformat(),
            "played_matches": played_matches,
            "reward_eligible": False,
            "rewards_paid": False,
            "reward_currency": None,
            "points_finalized": played_matches,
            "notice": notice,
        }
    
        season.metadata = metadata
        season.status = HeadToHeadSeason.STATUS_COMPLETED
    
        season.save(
            update_fields=[
                "status",
                "metadata",
                "updated_at",
            ]
        )