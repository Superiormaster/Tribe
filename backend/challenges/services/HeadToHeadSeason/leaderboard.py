from decimal import Decimal

from django.core.exceptions import ValidationError
from django.db import transaction

from challenges.models import (
    HeadToHeadSeason,
    HeadToHeadSeasonPlayer,
)


class HeadToHeadSeasonLeaderboard:
    """
    Calculates and maintains the leaderboard for a
    Head-to-Head season.

    Ranking order:
        1. Points descending
        2. Score difference descending
        3. Score for descending
        4. Wins descending
        5. Player ID ascending

    This service does NOT:
        - generate fixtures
        - create matches
        - run Signal/Memory/Shift
        - settle fixtures
        - distribute TRBC rewards
    """

    ACTIVE_STATUSES = (
        HeadToHeadSeasonPlayer.STATUS_ACTIVE,
        HeadToHeadSeasonPlayer.STATUS_COMPLETED,
    )

    # ------------------------------------------------------------------
    # Refresh leaderboard
    # ------------------------------------------------------------------

    @classmethod
    @transaction.atomic
    def refresh(cls, season_id):
        """
        Recalculate and persist player ranks.

        Returns:
            list[HeadToHeadSeasonPlayer]
        """

        season = (
            HeadToHeadSeason.objects
            .select_for_update()
            .get(pk=season_id)
        )

        players = list(
            HeadToHeadSeasonPlayer.objects
            .select_for_update()
            .filter(
                season=season,
                status__in=cls.ACTIVE_STATUSES,
            )
        )

        players.sort(
            key=cls._ranking_key
        )

        for rank, player in enumerate(
            players,
            start=1,
        ):
            player.rank = rank

        for player in players:
            player.save(
                update_fields=[
                    "rank",
                    "updated_at",
                ]
            )

        return players

    # ------------------------------------------------------------------
    # Ranking
    # ------------------------------------------------------------------

    @staticmethod
    def _ranking_key(player):
        """
        Build the deterministic ranking key.

        Higher values rank first for:
            - points
            - score difference
            - score for
            - wins

        Lower player ID wins the final tie-break.
        """

        points = Decimal(player.points)

        score_difference = (
            Decimal(player.score_for)
            - Decimal(player.score_against)
        )

        score_for = Decimal(
            player.score_for
        )

        wins = player.wins

        return (
            -points,
            -score_difference,
            -score_for,
            -wins,
            player.id,
        )

    # ------------------------------------------------------------------
    # Get leaderboard
    # ------------------------------------------------------------------

    @classmethod
    def get_rankings(cls, season_id):
        """
        Return the currently stored leaderboard.

        This method does not recalculate ranks.
        """

        return list(
            HeadToHeadSeasonPlayer.objects
            .filter(
                season_id=season_id,
                status__in=cls.ACTIVE_STATUSES,
            )
            .select_related("user")
            .order_by(
                "rank",
                "id",
            )
        )

    # ------------------------------------------------------------------
    # Get player ranking
    # ------------------------------------------------------------------

    @classmethod
    def get_player(cls, *, season_id, user_id):
        """
        Return a player's season leaderboard entry.
        """

        return (
            HeadToHeadSeasonPlayer.objects
            .filter(
                season_id=season_id,
                user_id=user_id,
                status__in=cls.ACTIVE_STATUSES,
            )
            .select_related("user")
            .first()
        )

    @classmethod
    def get_player_rank(
        cls,
        *,
        season_id,
        user_id,
    ):
        """
        Return only the player's current rank.
        """

        player = cls.get_player(
            season_id=season_id,
            user_id=user_id,
        )

        if player is None:
            return None

        return player.rank

    # ------------------------------------------------------------------
    # Top players
    # ------------------------------------------------------------------

    @classmethod
    def get_top_players(
        cls,
        *,
        season_id,
        limit=10,
    ):
        """
        Return the top players in the current leaderboard.
        """

        if limit < 1:
            raise ValidationError(
                "Leaderboard limit must be at least 1."
            )

        return list(
            HeadToHeadSeasonPlayer.objects
            .filter(
                season_id=season_id,
                status__in=cls.ACTIVE_STATUSES,
            )
            .select_related("user")
            .order_by(
                "rank",
                "id",
            )[:limit]
        )

    # ------------------------------------------------------------------
    # Player statistics
    # ------------------------------------------------------------------

    @classmethod
    def get_player_stats(
        cls,
        *,
        season_id,
        user_id,
    ):
        """
        Return a player's complete season leaderboard record.
        """

        player = cls.get_player(
            season_id=season_id,
            user_id=user_id,
        )

        if player is None:
            return None

        score_difference = (
            Decimal(player.score_for)
            - Decimal(player.score_against)
        )

        return {
            "rank": player.rank,
            "points": player.points,
            "wins": player.wins,
            "draws": player.draws,
            "losses": player.losses,
            "matches_scheduled": player.matches_scheduled,
            "matches_played": player.matches_played,
            "matches_missed": player.matches_missed,
            "score_for": player.score_for,
            "score_against": player.score_against,
            "score_difference": score_difference,
            "trbc_earned": player.trbc_earned,
        }