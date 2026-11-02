from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from challenges.services.HeadToHeadSeason.leaderboard import (
    HeadToHeadSeasonLeaderboard,
)


def serialize_player(player):
    return {
        "rank": player.rank,
        "player_id": player.id,
        "user_id": player.user_id,
        "matches_scheduled": player.matches_scheduled,
        "matches_played": player.matches_played,
        "matches_missed": player.matches_missed,
        "wins": player.wins,
        "draws": player.draws,
        "losses": player.losses,
        "points": player.points,
        "score_for": player.score_for,
        "score_against": player.score_against,
        "score_difference": (
            player.score_for - player.score_against
        ),
        "trbc_earned": str(player.trbc_earned),
    }


class HeadToHeadSeasonLeaderboardView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, season_id):
        service = HeadToHeadSeasonLeaderboard()

        players = service.get_rankings(season_id)

        return Response(
            [serialize_player(player) for player in players]
        )


class HeadToHeadSeasonMyLeaderboardView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, season_id):
        service = HeadToHeadSeasonLeaderboard()

        player = service.get_player(
            season_id=season_id,
            user=request.user,
        )

        if not player:
            return Response(
                {
                    "detail": "You are not registered for this season."
                },
                status=404,
            )

        return Response(serialize_player(player))