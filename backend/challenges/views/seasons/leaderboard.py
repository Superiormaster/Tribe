from django.shortcuts import get_object_or_404

from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from challenges.models import HeadToHeadSeason
from challenges.services.HeadToHeadSeason.leaderboard import (
    HeadToHeadSeasonLeaderboard,
)
from users.utils import get_user_avatar


PUBLIC_SEASON_STATUSES = (
    "open",
    "live",
    "completed",
)


def serialize_season(season):
    return {
        "id": season.id,
        "name": season.title,
        "status": season.status,
    }


def serialize_season_player(player, current_user_id=None):
    user = player.user

    username = getattr(user, "username", "") or ""

    display_name = (
        getattr(user, "display_name", None)
        or username
    )

    return {
        "rank": player.rank,

        "is_current_user": (
            player.user_id == current_user_id
        ),

        "player_id": player.id,

        "user": {
            "id": user.id,
            "username": username,
            "display_name": display_name,
            "avatar": get_user_avatar(user),
        },

        "points": player.points,

        "wins": player.wins,
        "draws": player.draws,
        "losses": player.losses,

        "challenges_completed": player.matches_played,

        "streak": 0,

        "trbc_won": str(player.trbc_earned),

        "matches_scheduled": player.matches_scheduled,
        "matches_played": player.matches_played,
        "matches_missed": player.matches_missed,

        "score_for": player.score_for,
        "score_against": player.score_against,
        "score_difference": (
            player.score_for - player.score_against
        ),
    }


class HeadToHeadSeasonListView(APIView):
    """
    Returns publicly accessible seasons.

    Users can select a season to view its leaderboard.
    """

    permission_classes = [IsAuthenticated]

    def get(self, request):
        seasons = HeadToHeadSeason.objects.filter(
            status__in=PUBLIC_SEASON_STATUSES
        ).order_by("-id")
    
        user_seasons = []
    
        for season in seasons:
            players = HeadToHeadSeasonLeaderboard.get_rankings(
                season.id
            )
    
            belongs_to_season = any(
                player.user_id == request.user.id
                for player in players
            )
    
            if belongs_to_season:
                user_seasons.append(season)
    
        return Response({
            "seasons": [
                serialize_season(season)
                for season in user_seasons
            ]
        })


class HeadToHeadSeasonLeaderboardView(APIView):
    """
    Returns the leaderboard for one selected season.

    Includes:
        - Season information
        - Ranked players
        - Current-user identification
        - Current-user leaderboard summary
    """

    permission_classes = [IsAuthenticated]

    def get(self, request, season_id):
        season = get_object_or_404(
            HeadToHeadSeason,
            id=season_id,
            status__in=PUBLIC_SEASON_STATUSES,
        )

        # Calculate rankings in memory without database writes.
        players = HeadToHeadSeasonLeaderboard.get_rankings(
            season.id
        )

        current_user_player = next(
            (
                player for player in players
                if player.user_id == request.user.id
            ),
            None,
        )

        entries = [
            serialize_season_player(
                player,
                current_user_id=request.user.id,
            )
            for player in players
        ]

        current_user = None

        if current_user_player:
            current_user = {
                "rank": current_user_player.rank,
                "points": current_user_player.points,
                "wins": current_user_player.wins,
                "draws": current_user_player.draws,
                "losses": current_user_player.losses,
                "challenges_completed": (
                    current_user_player.matches_played
                ),
                "streak": 0,
                "trbc_won": str(
                    current_user_player.trbc_earned
                ),
            }

        return Response({
            "period": "season",

            "season": serialize_season(season),

            "entries": entries,

            "current_user": current_user,
        })