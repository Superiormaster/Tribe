from decimal import Decimal

from django.core.exceptions import ValidationError

from challenges.models import (
    HeadToHeadSeason,
    HeadToHeadSeasonPlayer,
)


class HeadToHeadSeasonLeaderboard:

    ACTIVE_STATUSES = (
        HeadToHeadSeasonPlayer.STATUS_ACTIVE,
        HeadToHeadSeasonPlayer.STATUS_COMPLETED,
    )

    # --------------------------------------------------
    # REFRESH LEADERBOARD
    # --------------------------------------------------

    @classmethod
    def refresh(cls, season_id):
        """
        Calculate rankings in memory.

        Does not write to the database.
        """

        players = list(
            HeadToHeadSeasonPlayer.objects
            .filter(
                season_id=season_id,
                status__in=cls.ACTIVE_STATUSES,
            )
            .select_related("user")
        )

        players.sort(key=cls._ranking_key)

        for rank, player in enumerate(players, start=1):
            player.rank = rank

        return players

    # --------------------------------------------------
    # RANKING
    # --------------------------------------------------

    @staticmethod
    def _ranking_key(player):

        points = Decimal(player.points)

        score_difference = (
            Decimal(player.score_for)
            - Decimal(player.score_against)
        )

        score_for = Decimal(player.score_for)

        return (
            -points,
            -score_difference,
            -score_for,
            -player.wins,
            player.id,
        )

    # --------------------------------------------------
    # GET LEADERBOARD
    # --------------------------------------------------

    @classmethod
    def get_rankings(cls, season_id):

        return cls.refresh(season_id)

    # --------------------------------------------------
    # GET PLAYER
    # --------------------------------------------------

    @classmethod
    def get_player(cls, *, season_id, user_id):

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

    # --------------------------------------------------
    # PLAYER RANK
    # --------------------------------------------------

    @classmethod
    def get_player_rank(
        cls,
        *,
        season_id,
        user_id,
    ):

        players = cls.refresh(season_id)

        for player in players:
            if player.user_id == user_id:
                return player.rank

        return None

    # --------------------------------------------------
    # TOP PLAYERS
    # --------------------------------------------------

    @classmethod
    def get_top_players(
        cls,
        *,
        season_id,
        limit=10,
    ):

        if limit < 1:
            raise ValidationError(
                "Leaderboard limit must be at least 1."
            )

        return cls.refresh(season_id)[:limit]

    # --------------------------------------------------
    # PLAYER STATISTICS
    # --------------------------------------------------

    @classmethod
    def get_player_stats(
        cls,
        *,
        season_id,
        user_id,
    ):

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