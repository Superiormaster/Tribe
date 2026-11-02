from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from challenges.services.HeadToHeadSeason.service import (
    HeadToHeadSeasonService,
)


class HeadToHeadSeasonJoinView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, season_id):
        service = HeadToHeadSeasonService()

        player = service.join_season(
            season_id=season_id,
            user=request.user,
        )

        return Response(
            {
                "message": "Joined season successfully.",
                "season_id": season_id,
                "player_id": player.id,
                "user_id": request.user.id,
                "status": player.status,
            },
            status=status.HTTP_201_CREATED,
        )


class HeadToHeadSeasonWithdrawView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, season_id):
        service = HeadToHeadSeasonService()

        player = service.withdraw_from_season(
            season_id=season_id,
            user=request.user,
        )

        return Response(
            {
                "message": "Withdrawn from season successfully.",
                "season_id": season_id,
                "player_id": player.id,
                "status": player.status,
            }
        )


class HeadToHeadSeasonPlayersView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, season_id):
        service = HeadToHeadSeasonService()

        players = service.get_active_players(season_id)

        data = [
            {
                "id": player.id,
                "user": player.user_id,
                "username": player.user.username,
                "status": player.status,
                "matches_scheduled": player.matches_scheduled,
                "matches_played": player.matches_played,
                "matches_missed": player.matches_missed,
                "wins": player.wins,
                "draws": player.draws,
                "losses": player.losses,
                "points": player.points,
                "score_for": player.score_for,
                "score_against": player.score_against,
                "trbc_earned": str(player.trbc_earned),
                "rank": player.rank,
                "joined_at": player.joined_at,
            }
            for player in players
        ]

        return Response(data)


class HeadToHeadSeasonMyPlayerView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, season_id):
        service = HeadToHeadSeasonService()

        player = service.get_player_entry(
            season_id=season_id,
            user=request.user,
        )

        if not player:
            return Response(
                {
                    "detail": "You are not registered for this season."
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        return Response(
            {
                "id": player.id,
                "season_id": player.season_id,
                "user_id": player.user_id,
                "status": player.status,
                "matches_scheduled": player.matches_scheduled,
                "matches_played": player.matches_played,
                "matches_missed": player.matches_missed,
                "wins": player.wins,
                "draws": player.draws,
                "losses": player.losses,
                "points": player.points,
                "score_for": player.score_for,
                "score_against": player.score_against,
                "trbc_earned": str(player.trbc_earned),
                "rank": player.rank,
                "joined_at": player.joined_at,
            }
        )