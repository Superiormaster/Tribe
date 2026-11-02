from django.db.models import Prefetch, Q

from rest_framework.views import APIView
from rest_framework.response import Response

from sports.models import (
    Competition,
    CompetitionSeason,
    TopScorer,
    PlayerSeasonStatistic,
)

from sports.serializers.leaderboard import (
    TopScorerSerializer,
    TopAssistSerializer,
)


class CompetitionLeaderboardView(APIView):
    """
    GET /api/sports/competitions/<competition_id>/leaderboards/

    Without season:
        Returns available seasons.

    With season:
        Returns top scorers and top assists.

    Examples:

        /api/sports/competitions/39/leaderboards/

        /api/sports/competitions/39/leaderboards/?season=2024
    """

    def get(self, request, competition_id):

        # --------------------------------------------------
        # COMPETITION
        # --------------------------------------------------

        try:
            provider_id = int(competition_id)

        except (TypeError, ValueError):
            return Response(
                {
                    "detail": "Invalid competition ID."
                },
                status=400,
            )

        competition = (
            Competition.objects
            .filter(
                provider_id=provider_id,
                is_active=True,
            )
            .first()
        )

        if not competition:
            return Response(
                {
                    "detail": "Competition not found."
                },
                status=404,
            )

        # --------------------------------------------------
        # AVAILABLE SEASONS
        # --------------------------------------------------

        available_seasons = (
            CompetitionSeason.objects
            .filter(competition=competition)
            .filter(
                Q(top_scorers__isnull=False)
                | Q(player_statistics__isnull=False)
            )
            .order_by("-season")
            .distinct()
        )

        seasons_data = [
            {
                "id": item.id,
                "season": item.season,
                "name": item.name,
                "start_date": item.start_date,
                "end_date": item.end_date,
                "is_current": item.is_current,
            }
            for item in available_seasons
        ]

        # --------------------------------------------------
        # INITIAL REQUEST: RETURN SEASONS
        # --------------------------------------------------

        selected_season = request.query_params.get(
            "season",
        )

        if not selected_season:

            return Response({
                "competition": {
                    "id": competition.id,
                    "provider_id": competition.provider_id,
                    "name": competition.name,
                    "logo_url": competition.logo_url,
                },
                "selected_season": None,
                "available_seasons": seasons_data,
                "top_scorers": [],
                "top_assists": [],
            })

        # --------------------------------------------------
        # VALIDATE SELECTED SEASON
        # --------------------------------------------------

        try:
            selected_season = int(selected_season)

        except (TypeError, ValueError):
            return Response(
                {
                    "detail": "Invalid season."
                },
                status=400,
            )

        competition_season = (
            CompetitionSeason.objects
            .filter(
                competition=competition,
                season=selected_season,
            )
            .first()
        )

        if not competition_season:
            return Response(
                {
                    "detail": (
                        "The selected season does not "
                        "exist for this competition."
                    ),
                    "available_seasons": seasons_data,
                },
                status=404,
            )

        # --------------------------------------------------
        # TOP SCORERS
        # --------------------------------------------------

        top_scorers = (
            TopScorer.objects
            .filter(
                competition_season=competition_season,
            )
            .select_related(
                "player",
                "team",
                "competition_season",
                "competition_season__competition",
            )
            .order_by(
                "rank",
                "-goals",
                "-assists",
            )
        )

        # --------------------------------------------------
        # TOP ASSISTS
        # --------------------------------------------------

        top_assists = (
            PlayerSeasonStatistic.objects
            .filter(
                competition_season=competition_season,
                assists__gt=0,
                team__isnull=False,
            )
            .select_related(
                "player",
                "team",
                "competition_season",
                "competition_season__competition",
            )
            .order_by(
                "-assists",
                "-goals",
                "-rating",
            )
        )

        # --------------------------------------------------
        # SERIALIZE
        # --------------------------------------------------

        scorers_data = TopScorerSerializer(
            top_scorers,
            many=True,
        ).data

        assists_data = TopAssistSerializer(
            top_assists,
            many=True,
        ).data

        # --------------------------------------------------
        # RESPONSE
        # --------------------------------------------------

        return Response({
            "competition": {
                "id": competition.id,
                "provider_id": competition.provider_id,
                "name": competition.name,
                "logo_url": competition.logo_url,
            },

            "selected_season": {
                "id": competition_season.id,
                "season": competition_season.season,
                "name": competition_season.name,
                "is_current": competition_season.is_current,
            },

            "available_seasons": seasons_data,

            "top_scorers": scorers_data,

            "top_assists": assists_data,

            "counts": {
                "top_scorers": len(scorers_data),
                "top_assists": len(assists_data),
            },
        })