from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from challenges.models import HeadToHeadSeason
from challenges.services.HeadToHeadSeason.service import (
    HeadToHeadSeasonService,
)


class HeadToHeadSeasonListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        seasons = (
            HeadToHeadSeason.objects
            .filter(
                status__in=[
                    HeadToHeadSeason.STATUS_OPEN,
                    HeadToHeadSeason.STATUS_DRAFT,
                    HeadToHeadSeason.STATUS_LIVE,
                ]
            )
            .order_by("-created_at")
        )

        data = [
            {
                "id": season.id,
                "title": season.title,
                "description": season.description,
                "status": season.status,
                "format": season.format,
                "game_types": season.game_types,
                "min_players": season.min_players,
                "max_players": season.max_players,
                "starts_at": season.starts_at,
                "ends_at": season.ends_at,
                "entry_fee": str(season.entry_fee),
                "reward_pool": str(season.reward_pool),
                "matches_per_day": season.matches_per_day,
                "duration_seconds": season.duration_seconds,
                "fixture_timezone": season.fixture_timezone,
                "allow_direct_challenges": season.allow_direct_challenges,
                "one_match_per_opponent": season.one_match_per_opponent,
                "created_by": season.created_by_id,
                "created_at": season.created_at,
            }
            for season in seasons
        ]

        return Response(data)

    def post(self, request):
        service = HeadToHeadSeasonService()

        season = service.create_season(
            created_by=request.user,
            **request.data,
        )

        return Response(
            {
                "id": season.id,
                "title": season.title,
                "description": season.description,
                "status": season.status,
                "format": season.format,
                "game_types": season.game_types,
                "min_players": season.min_players,
                "max_players": season.max_players,
                "starts_at": season.starts_at,
                "ends_at": season.ends_at,
                "entry_fee": str(season.entry_fee),
                "duration_seconds": season.duration_seconds,
                "reward_pool": str(season.reward_pool),
                "matches_per_day": season.matches_per_day,
                "fixture_timezone": season.fixture_timezone,
            },
            status=status.HTTP_201_CREATED,
        )


class HeadToHeadSeasonDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, season_id):
        service = HeadToHeadSeasonService()

        season = service.get_season(season_id)

        return Response(
            {
                "id": season.id,
                "title": season.title,
                "description": season.description,
                "status": season.status,
                "format": season.format,
                "game_types": season.game_types,
                "min_players": season.min_players,
                "max_players": season.max_players,
                "starts_at": season.starts_at,
                "ends_at": season.ends_at,
                "duration_seconds": season.duration_seconds,
                "metadata": season.metadata or {},
                "registration_locked": (
                    season.metadata or {}
                ).get("registration_locked", False),
                "locked_player_count": (
                    season.metadata or {}
                ).get("locked_player_count", 0),
                "entry_fee": str(season.entry_fee),
                "reward_pool": str(season.reward_pool),
                "matches_per_day": season.matches_per_day,
                "fixture_timezone": season.fixture_timezone,
                "allow_direct_challenges": season.allow_direct_challenges,
                "one_match_per_opponent": season.one_match_per_opponent,
                "created_by": season.created_by_id,
                "created_at": season.created_at,
            }
        )