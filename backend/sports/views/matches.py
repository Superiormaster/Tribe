from __future__ import annotations

from django.core.cache import cache
from django.utils import timezone
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.generics import ListAPIView
from sports.tasks import refresh_live_match
from sports.pagination import FixturesPagination
from sports.services.cache import SportsCache

from datetime import timedelta
from django.utils import timezone

from sports.models import Match

from sports.serializers import (
    MatchListSerializer,
    MatchSerializer,
)
from sports.services.live import (
    LiveMatchService,
)

from sports.services.cache import SportsCache


class TodayMatchesView(APIView):
    """
    GET /api/sports/matches/today/

    Returns today's upcoming fixtures only.

    Does not call the external provider directly.
    """

    def get_upcoming(self, date):
        now = timezone.now()

        matches = (
            Match.objects
            .filter(
                kickoff_at__date=date,
                kickoff_at__gt=now,
                is_live=False,
                is_finished=False,
            )
            .select_related(
                "home_team",
                "away_team",
                "competition",
                "season",
            )
            .order_by("kickoff_at")
        )

        return list(
            MatchListSerializer(matches, many=True).data
        )

    def get(self, request):
        today = timezone.localdate()
        today_string = str(today)

        cached = SportsCache.get_today_matches(today_string)

        if cached is None:
            matches = self.get_upcoming(today)

            SportsCache.set_today_matches(
                today_string,
                matches,
            )

            return Response({
                "date": today_string,
                "count": len(matches),
                "results": matches,
                "cached": False,
            })

        now = timezone.now()

        cached = [
            match for match in cached
            if match.get("kickoff_at")
            and timezone.datetime.fromisoformat(
                match["kickoff_at"].replace("Z", "+00:00")
            ) > now
            and match.get("is_live") is not True
            and match.get("is_finished") is not True
        ]

        return Response({
            "date": today_string,
            "count": len(cached),
            "results": cached,
            "cached": True,
        })


class LiveMatchesView(ListAPIView):
    """
    GET /api/sports/matches/live/

    Paginated public live-match list.

    Redis
        ↓
    PostgreSQL
    ↓
    Response

    This endpoint NEVER calls API-Football directly.
    """

    permission_classes = [AllowAny]
    serializer_class = MatchSerializer
    pagination_class = FixturesPagination

    def get_queryset(self):
        cutoff = timezone.now() - timedelta(minutes=20)

        return (
            Match.objects
            .filter(
                is_live=True,
                last_provider_sync__gte=cutoff,
            )
            .select_related(
                "home_team",
                "away_team",
                "competition",
                "season",
            )
            .order_by("kickoff_at", "id")
        )


class MatchDetailView(APIView):
    """
    GET /api/sports/matches/<match_id>/

    <match_id> is the local Tribe Match.id.

    The provider_id is used internally when communicating
    with API-Football.
    """

    def get(
        self,
        request,
        match_id,
    ):
        cached = SportsCache.get_match(match_id)

        if cached is not None:
            return Response({
                "result": cached,
                "cached": True,
            })

        match = (
            Match.objects
            .filter(
                id=match_id,
            )
            .select_related(
                "home_team",
                "away_team",
                "competition",
                "season",
            )
            .prefetch_related(
                "events",
                "team_statistics",
                "lineups",
            )
            .first()
        )

        if not match:
            return Response(
                {
                    "detail": "Match not found."
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        data = MatchSerializer(match).data

        timeout = (
            SportsCache.TTL_LIVE
            if match.is_live
            else SportsCache.TTL_MATCH
        )

        SportsCache.set_match(
            match.id,
            data,
            timeout=timeout,
        )

        return Response({
            "result": data,
            "cached": False,
        })

class MatchEventsView(APIView):
    """
    GET /api/sports/matches/<match_id>/events/
    """

    def get(
        self,
        request,
        match_id,
    ):
        cached = (
            SportsCache.get_match_events(
                match_id
            )
        )

        if cached is not None:
            return Response({
                "count": len(cached),
                "results": cached,
                "cached": True,
            })

        match = (
            Match.objects
            .filter(id=match_id)
            .first()
        )

        if not match:
            return Response(
                {
                    "detail": (
                        "Match not found."
                    )
                },
                status=404,
            )

        events = match.events.all()

        from sports.serializers import (
            MatchEventSerializer,
        )

        data = MatchEventSerializer(
            events,
            many=True,
        ).data

        SportsCache.set_match_events(
            match_id,
            data,
        )

        return Response({
            "count": len(data),
            "results": data,
            "cached": False,
        })


class MatchStatisticsView(APIView):
    """
    GET /api/sports/matches/<match_id>/stats/
    """

    def get(
        self,
        request,
        match_id,
    ):
        cached = (
            SportsCache.get_match_stats(
                match_id
            )
        )

        if cached is not None:
            return Response({
                "count": len(cached),
                "results": cached,
                "cached": True,
            })

        match = (
            Match.objects
            .filter(id=match_id)
            .first()
        )

        if not match:
            return Response(
                {
                    "detail": (
                        "Match not found."
                    )
                },
                status=404,
            )

        statistics = (
            match.team_statistics.all()
        )

        from sports.serializers import (
            MatchStatisticSerializer,
        )

        data = MatchStatisticSerializer(
            statistics,
            many=True,
        ).data

        SportsCache.set_match_stats(
            match_id,
            data,
        )

        return Response({
            "count": len(data),
            "results": data,
            "cached": False,
        })


class MatchLineupsView(APIView):
    """
    GET /api/sports/matches/<match_id>/lineups/
    """

    def get(
        self,
        request,
        match_id,
    ):
        cached = (
            SportsCache.get_match_lineups(
                match_id
            )
        )

        if cached is not None:
            return Response({
                "count": len(cached),
                "results": cached,
                "cached": True,
            })

        match = (
            Match.objects
            .filter(id=match_id)
            .first()
        )

        if not match:
            return Response(
                {
                    "detail": (
                        "Match not found."
                    )
                },
                status=404,
            )

        lineups = (
            match.lineups.all()
        )

        from sports.serializers import (
            MatchLineupSerializer,
        )

        data = MatchLineupSerializer(
            lineups,
            many=True,
        ).data

        SportsCache.set_match_lineups(
            match_id,
            data,
        )

        return Response({
            "count": len(data),
            "results": data,
            "cached": False,
        })

class LiveMatchMonitorView(APIView):
    permission_classes = [AllowAny]

    def post(self, request, match_id):

        viewer_id = request.headers.get("X-Viewer-ID")

        if not viewer_id:
            return Response(
                {
                    "detail": "Viewer ID is required."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        service = LiveMatchService()

        match = service.start_live_monitor(
            match_id,
            viewer_id,
        )

        if not match:
            return Response(
                {
                    "detail": "Match not found."
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        data = MatchListSerializer(
            match
        ).data

        # Only request a provider refresh through
        # the controlled Celery path.
        if match.is_live:
          refresh_live_match.delay(match.id)

        return Response({
            "monitoring": bool(match.is_live),
            "match": data,
        })

class LiveMatchHeartbeatView(APIView):
    permission_classes = [AllowAny]

    def post(self, request, match_id):

        viewer_id = request.headers.get("X-Viewer-ID")

        if not viewer_id:
            return Response(
                {
                    "detail": "Viewer ID is required."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        service = LiveMatchService()

        active = service.heartbeat_live_monitor(
            match_id,
            viewer_id,
        )

        if not active:
            return Response(
                {
                    "monitoring": False,
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        # Controlled background refresh.
        # Pass the LOCAL match ID.
        refresh_live_match.delay(match_id)

        return Response({
            "monitoring": True,
        })