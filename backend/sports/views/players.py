from rest_framework.response import Response
from rest_framework.views import APIView

from sports.models import Player, PlayerSeasonStatistic
from sports.pagination import FixturesPagination

from sports.serializers import (
    PlayerListSerializer,
    PlayerSerializer,
)

from sports.services.cache import SportsCache

from django.db.models import Prefetch, Q
from rest_framework.generics import ListAPIView


class PlayerListView(ListAPIView):
    """
    GET /api/sports/players/

    Optional query parameters:
        ?search=Danjuma
        ?year=2023
        ?page=2
        ?page_size=20
    """

    serializer_class = PlayerListSerializer
    pagination_class = FixturesPagination

    def get_queryset(self):
        queryset = (
            Player.objects
            .all()
            .prefetch_related(
                Prefetch(
                    "season_statistics",
                    queryset=(
                        PlayerSeasonStatistic.objects
                        .select_related(
                            "team",
                            "competition_season__competition",
                        )
                    ),
                )
            )
            .order_by("name", "id")
        )

        search = self.request.query_params.get("search", "").strip()
        year = self.request.query_params.get("year", "").strip()

        if search:
            queryset = queryset.filter(
                Q(name__icontains=search)
                | Q(season_statistics__team__name__icontains=search)
                | Q(
                    season_statistics__competition_season__competition__name__icontains=search
                )
                | Q(
                    season_statistics__competition_season__season__icontains=search
                )
            )

        if year:
            if year.isdigit():
                queryset = queryset.filter(
                    season_statistics__competition_season__season=int(year)
                )
            else:
                queryset = queryset.none()
        team_id = self.request.query_params.get("team", "").strip()
        competition_id = self.request.query_params.get(
            "competition", ""
        ).strip()
  
        if team_id.isdigit():
            queryset = queryset.filter(
                season_statistics__team__id=int(team_id)
            )
  
        if competition_id.isdigit():
            queryset = queryset.filter(
                season_statistics__competition_season__competition__id=int(
                    competition_id
                )
            )

        return queryset.distinct()


class PlayerDetailView(APIView):
    """
    GET /api/sports/players/<player_id>/
    """

    def get(
        self,
        request,
        player_id,
    ):

        cached = SportsCache.get_player(
            player_id
        )

        if cached is not None:
            return Response({
                "result": cached,
                "cached": True,
            })

        player = (
            Player.objects
            .filter(id=player_id)
            .prefetch_related(
                Prefetch(
                    "season_statistics",
                    queryset=(
                        PlayerSeasonStatistic.objects
                        .select_related(
                            "team",
                            "competition_season__competition",
                        )
                    ),
                )
            )
            .first()
        )

        if not player:
            return Response(
                {
                    "detail": (
                        "Player not found."
                    )
                },
                status=404,
            )

        data = PlayerSerializer(
            player
        ).data

        SportsCache.set_player(
            player_id,
            data,
        )

        return Response({
            "result": data,
            "cached": False,
        })