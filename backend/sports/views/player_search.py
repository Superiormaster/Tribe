# sports/views/player_search.py

from django.db.models import Q
from rest_framework.response import Response
from rest_framework.views import APIView

from sports.models import (
    Player,
    Team,
    Competition,
    CompetitionSeason,
    PlayerSeasonStatistic,
)


class PlayerSearchSuggestionsView(APIView):
    """
    GET /api/sports/players/search-suggestions/?q=s

    Returns limited player, team, competition, and year suggestions.
    """

    def get(self, request):
        query = request.query_params.get("q", "").strip()

        players = []
        teams = []
        competitions = []
        years = []

        if query:
            players = list(
                Player.objects.filter(
                    name__icontains=query
                )
                .order_by("name")
                .values(
                    "id",
                    "provider_id",
                    "name",
                    "photo_url",
                )[:5]
            )

            teams = list(
                Team.objects.filter(
                    is_active=True,
                    name__icontains=query,
                    player_statistics__isnull=False,
                )
                .distinct()
                .order_by("name")
                .values(
                    "id",
                    "provider_id",
                    "name",
                    "logo_url",
                )[:5]
            )

            competitions = list(
                Competition.objects.filter(
                    is_active=True,
                    name__icontains=query,
                    seasons__player_statistics__isnull=False,
                )
                .distinct()
                .order_by("-is_popular", "name")
                .values(
                    "id",
                    "provider_id",
                    "name",
                    "short_name",
                    "logo_url",
                    "is_popular",
                )[:5]
            )

            if query.isdigit():
                years = list(
                    CompetitionSeason.objects.filter(
                        player_statistics__isnull=False,
                        season=int(query),
                    )
                    .values_list("season", flat=True)
                    .distinct()
                    .order_by("-season")[:5]
                )

        popular_competitions = list(
            Competition.objects.filter(
                is_active=True,
                is_popular=True,
                seasons__player_statistics__isnull=False,
            )
            .distinct()
            .order_by("name")
            .values(
                "id",
                "provider_id",
                "name",
                "short_name",
                "logo_url",
                "is_popular",
            )[:8]
        )

        return Response({
            "query": query,
            "players": players,
            "teams": teams,
            "competitions": competitions,
            "years": years,
            "popular_competitions": popular_competitions,
        })