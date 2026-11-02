from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django.db.models import Q
from django.utils import timezone
from rest_framework.generics import ListAPIView

from rest_framework import status
from rest_framework.views import APIView

from sports.models import (
    Competition,
    CompetitionSeason,
    Match,
    TeamCompetition,
)

from sports.serializers import (
    CompetitionListSerializer,
    CompetitionSerializer,
    StandingSerializer,
    MatchListSerializer,
    TeamListSerializer,
)
from sports.pagination import FixturesPagination

from sports.services.cache import SportsCache


class CompetitionListView(ListAPIView):
    """
    GET /api/sports/competitions/
    """

    serializer_class = CompetitionListSerializer
    pagination_class = FixturesPagination
  
    def get_queryset(self):
        return (
            Competition.objects
            .filter(is_active=True)
            .select_related("country")
            .order_by(
                "-is_popular",
                "name",
            )
        )

class CompetitionDetailView(APIView):
    """
    GET /api/sports/competitions/<competition_id>/
    """

    def get(
        self,
        request,
        competition_id,
    ):
        competition = (
            Competition.objects
            .select_related("country")
            .filter(id=competition_id)
            .first()
        )
        
        if competition is None:
            competition = (
                Competition.objects
                .select_related("country")
                .filter(provider_id=competition_id)
                .first()
            )
        
        if competition is None:
            return Response(
                {"detail": "Competition not found."},
                status=404,
            )

        cache_key_id = competition.provider_id or competition.id

        cached = SportsCache.get_competition(
            cache_key_id
        )

        if cached is not None:
            return Response({
                "competition": cached,
                "cached": True,
            })

        data = CompetitionSerializer(
            competition
        ).data

        SportsCache.set_competition(
            cache_key_id,
            data,
        )

        return Response({
            "competition": data,
            "cached": False,
        })

class CompetitionStandingsView(APIView):
    """
    GET /api/sports/competitions/<competition_id>/standings/

    Optional:
        ?season=2026
        ?group=1
    """

    def get(
        self,
        request,
        competition_id,
    ):
        season_param = request.query_params.get("season")
        group = request.query_params.get("group")

        competition = (
            Competition.objects
            .filter(id=competition_id)
            .first()
        )
        
        if competition is None:
            competition = (
                Competition.objects
                .filter(provider_id=competition_id)
                .first()
            )
        
        if competition is None:
            return Response(
                {"detail": "Competition not found."},
                status=404,
            )

        if season_param:
            if not season_param.isdigit():
                return Response(
                    {
                        "detail": "Invalid season."
                    },
                    status=400,
                )

            season_year = int(season_param)

            season = (
                CompetitionSeason.objects
                .filter(
                    competition=competition,
                    season=season_year,
                )
                .first()
            )

        else:
            season = (
                CompetitionSeason.objects
                .filter(
                    competition=competition,
                    is_current=True,
                )
                .first()
            )

            # Fallback if no season is marked current
            if not season:
                season = (
                    CompetitionSeason.objects
                    .filter(
                        competition=competition,
                    )
                    .order_by("-season")
                    .first()
                )

        if not season:
            return Response(
                {
                    "detail": "No season available for this competition."
                },
                status=404,
            )

        season_year = season.season

        # --------------------------------------------------
        # Group
        # --------------------------------------------------
        
        group_name = None
        
        if group:
            group_name = group.strip()
        
            if not group_name:
                return Response(
                    {
                        "detail": "Invalid group."
                    },
                    status=400,
                )

        # --------------------------------------------------
        # Cache
        # --------------------------------------------------

        provider_competition_id = (
            competition.provider_id
            or competition.id
        )

        cached = SportsCache.get_standings(
            provider_competition_id,
            season_year,
            group_name,
        )

        if cached is not None:
            return Response({
                "competition": competition.id,
                "season": season_year,
                "results": cached,
                "cached": True,
            })

        # --------------------------------------------------
        # Database only
        # --------------------------------------------------

        from sports.services.standings import (
            StandingService,
        )

        service = StandingService()

        standings = service.get_standings(
            competition_id=provider_competition_id,
            season=season_year,
            group_name=group_name,
        )

        data = StandingSerializer(
            standings,
            many=True,
        ).data

        SportsCache.set_standings(
            provider_competition_id,
            season_year,
            data,
            group_name,
        )

        return Response({
            "competition": competition.id,
            "season": season_year,
            "count": len(data),
            "results": data,
            "cached": False,
        })

class CompetitionMatchesView(APIView):
    """
    Return all stored matches belonging to a competition,
    grouped into live, upcoming and finished results.

    Optional:
        ?season=2026

    Without a season parameter, matches from all stored
    seasons are returned.
    """

    def get(self, request, competition_id):

        # -------------------------------------------------
        # 1. Find competition by local ID or provider ID
        # -------------------------------------------------

        # First, resolve using the local database ID.
        competition = (
            Competition.objects
            .select_related("country")
            .filter(id=competition_id)
            .first()
        )
        
        # If no local ID matches, try the provider ID.
        if competition is None:
            competition = get_object_or_404(
                Competition.objects.select_related("country"),
                provider_id=competition_id,
            )

        # -------------------------------------------------
        # 2. Get competition matches
        # -------------------------------------------------

        matches_qs = (
            Match.objects
            .filter(competition=competition)
            .select_related(
                "home_team",
                "away_team",
                "competition",
                "competition__country",
                "season",
            )
        )

        # Optional season filter
        season_param = request.query_params.get("season")

        if season_param:
            try:
                season_year = int(season_param)
            except (TypeError, ValueError):
                return Response(
                    {
                        "error": "Invalid season. Provide a valid year."
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            matches_qs = matches_qs.filter(
                season__season=season_year
            )

        matches = list(matches_qs)

        # -------------------------------------------------
        # 3. Provider-confirmed status classifications
        # -------------------------------------------------

        now = timezone.now()

        live_statuses = {
            "1h",
            "ht",
            "2h",
            "et",
            "bt",
            "p",
            "first_half",
            "half_time",
            "second_half",
            "extra_time",
            "break",
            "penalty",
        }

        finished_statuses = {
            "ft",
            "aet",
            "pen",
            "awd",
            "wo",
            "finished",
            "full_time",
            "match finished",
            "awarded",
            "walkover",
        }

        upcoming_statuses = {
            "tbd",
            "ns",
            "not_started",
        }

        unavailable_statuses = {
            "pst",
            "postp",
            "postponed",
            "susp",
            "suspended",
            "canc",
            "cancelled",
            "canceled",
            "abd",
            "abandoned",
        }

        live_matches = []
        upcoming_matches = []
        finished_matches = []

        for match in matches:

            normalized_status = (
                (match.status_short or "").strip().lower()
            )

            normalized_status_long = (
                (match.status_long or "").strip().lower()
            )

            normalized_status_field = (
                (match.status or "").strip().lower()
            )

            # ---------------------------------------------
            # Live
            # ---------------------------------------------

            is_live = (
                match.is_live
                or normalized_status in live_statuses
                or normalized_status_field in live_statuses
            )

            is_finished = (
                match.is_finished
                or normalized_status in finished_statuses
                or normalized_status_field in finished_statuses
                or normalized_status_long in finished_statuses
            )

            is_unavailable = (
                match.is_postponed
                or normalized_status in unavailable_statuses
                or normalized_status_field in unavailable_statuses
                or normalized_status_long in unavailable_statuses
            )

            # Finished takes precedence over live.
            if is_finished:
                finished_matches.append(match)
                continue

            if is_live and not is_unavailable:
                live_matches.append(match)
                continue

            # ---------------------------------------------
            # Upcoming
            # ---------------------------------------------

            is_upcoming_status = (
                normalized_status_field in upcoming_statuses
                or normalized_status in upcoming_statuses
            )

            if (
                match.kickoff_at > now
                and is_upcoming_status
                and not is_unavailable
            ):
                upcoming_matches.append(match)

        # -------------------------------------------------
        # 4. Ordering
        # -------------------------------------------------

        live_matches.sort(
            key=lambda match: match.kickoff_at
        )

        upcoming_matches.sort(
            key=lambda match: match.kickoff_at
        )

        finished_matches.sort(
            key=lambda match: match.kickoff_at,
            reverse=True,
        )

        # -------------------------------------------------
        # 5. Serialize response
        # -------------------------------------------------

        competition_data = CompetitionSerializer(
            competition
        ).data

        live_data = MatchListSerializer(
            live_matches,
            many=True,
        ).data

        upcoming_data = MatchListSerializer(
            upcoming_matches,
            many=True,
        ).data

        results_data = MatchListSerializer(
            finished_matches,
            many=True,
        ).data

        return Response(
            {
                "competition": competition_data,

                "season": (
                    int(season_param)
                    if season_param
                    else None
                ),

                "counts": {
                    "live": len(live_data),
                    "upcoming": len(upcoming_data),
                    "finished": len(results_data),
                },

                "live": live_data,
                "upcoming": upcoming_data,
                "results": results_data,
            },
            status=status.HTTP_200_OK,
        )

class CompetitionSeasonsView(APIView):
    """
    GET /api/sports/competitions/<competition_id>/seasons/

    Returns all available seasons for a competition.
    """

    def get(self, request, competition_id):

        competition = (
            Competition.objects
            .filter(id=competition_id)
            .first()
        )

        if competition is None:
            competition = (
                Competition.objects
                .filter(provider_id=competition_id)
                .first()
            )

        if competition is None:
            return Response(
                {"detail": "Competition not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        seasons = (
            CompetitionSeason.objects
            .filter(competition=competition)
            .order_by("-season")
            .values(
                "season",
                "is_current",
            )
        )

        return Response({
            "competition": competition.id,
            "seasons": list(seasons),
        })

class CompetitionTeamsView(APIView):
    """
    GET /api/sports/competitions/<competition_id>/teams/

    Returns teams registered under a competition
    for the selected season.

    Supports:
        ?season=2026
    """

    def get(self, request, competition_id):

        # --------------------------------------------------
        # 1. Find competition by local ID or provider ID
        # --------------------------------------------------

        competition = (
            Competition.objects
            .filter(id=competition_id)
            .first()
        )

        if competition is None:
            competition = (
                Competition.objects
                .filter(provider_id=competition_id)
                .first()
            )

        if competition is None:
            return Response(
                {"detail": "Competition not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        # --------------------------------------------------
        # 2. Resolve season
        # --------------------------------------------------

        season_param = request.query_params.get("season")

        if season_param:
            if not season_param.isdigit():
                return Response(
                    {"detail": "Invalid season."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            season_year = int(season_param)

            season = (
                CompetitionSeason.objects
                .filter(
                    competition=competition,
                    season=season_year,
                )
                .first()
            )

        else:
            # Prefer the season marked current.
            season = (
                CompetitionSeason.objects
                .filter(
                    competition=competition,
                    is_current=True,
                )
                .first()
            )

            # Fallback to the latest stored season.
            if season is None:
                season = (
                    CompetitionSeason.objects
                    .filter(
                        competition=competition,
                    )
                    .order_by("-season")
                    .first()
                )

        if season is None:
            return Response(
                {
                    "detail": (
                        "No season available for this competition."
                    )
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        # --------------------------------------------------
        # 3. Get teams for this exact competition and season
        # --------------------------------------------------

        team_entries = (
            TeamCompetition.objects
            .filter(
                competition=competition,
                season=season,
                is_active=True,
                team__is_active=True,
            )
            .select_related(
                "team",
                "team__country",
                "competition",
                "season",
            )
            .order_by(
                "team__name",
            )
        )

        teams = [
            entry.team
            for entry in team_entries
        ]

        # --------------------------------------------------
        # 4. Serialize response
        # --------------------------------------------------

        team_data = TeamListSerializer(
            teams,
            many=True,
        ).data

        return Response(
            {
                "competition": competition.id,
                "competition_provider_id": competition.provider_id,
                "competition_name": competition.name,
                "season": season.season,
                "count": len(team_data),
                "results": team_data,
            },
            status=status.HTTP_200_OK,
        )