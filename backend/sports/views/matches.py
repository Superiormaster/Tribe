from __future__ import annotations

from django.core.cache import cache
from django.utils import timezone
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.generics import ListAPIView
from sports.tasks import refresh_live_match
from sports.tasks import refresh_live_matches_global
from sports.pagination import FixturesPagination
from sports.services.cache import SportsCache

from datetime import timedelta
from django.utils import timezone

from sports.models import Match

from sports.serializers import (
    MatchListSerializer,
    MatchSerializer,
    MatchEventSerializer,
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
        return (
            Match.objects
            .filter(
                is_live=True,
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

    def get(self, request, match_id):
        service = LiveMatchService()

        match = (
            Match.objects
            .select_related("competition")
            .filter(id=match_id)
            .first()
        )

        if not match:
            return Response(
                {"detail": "Match not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        print(
            f"[DIRECT API REQUEST] Events endpoint called | "
            f"Match: {match_id} | "
            f"Source: Frontend HTTP request",
            flush=True,
        )
  
        data = service.get_live_events_fresh(match.id)

        return Response({
            "count": len(data),
            "results": data,
        })


class MatchStatisticsView(APIView):
    """
    GET /api/sports/matches/<match_id>/stats/
    """

    def get(self, request, match_id):
        service = LiveMatchService()

        match = (
            Match.objects
            .select_related("competition")
            .filter(id=match_id)
            .first()
        )

        if not match:
            return Response(
                {"detail": "Match not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        print(
            f"[DIRECT API REQUEST] Statistics endpoint called | "
            f"Match: {match_id} | "
            f"Source: Frontend HTTP request",
            flush=True,
        )

        data = service.get_live_statistics_fresh(match.id)

        return Response({
            "count": len(data),
            "results": data,
        })


class MatchLineupsView(APIView):
    """
    GET /api/sports/matches/<match_id>/lineups/
    """

    def get(self, request, match_id):
        service = LiveMatchService()

        match = (
            Match.objects
            .select_related("competition")
            .filter(id=match_id)
            .first()
        )

        if not match:
            return Response(
                {"detail": "Match not found."},
                status=status.HTTP_404_NOT_FOUND,
            )
  
        print(
            f"[DIRECT API REQUEST] Lineups endpoint called | "
            f"Match: {match_id} | "
            f"Source: Frontend HTTP request",
            flush=True,
        )

        data = service.get_live_lineups_fresh(match.id)

        return Response({
            "count": len(data),
            "results": data,
        })

class GlobalLiveMatchMonitorView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):

        viewer_id = request.headers.get("X-Viewer-ID")

        if not viewer_id:
            return Response(
                {
                    "detail": "Viewer ID is required."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        service = LiveMatchService()

        registered = service.start_global_live_monitor(
            viewer_id
        )

        if not registered:
            return Response(
                {
                    "detail": "Unable to register live viewer."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Check whether live matches already exist
        # in Redis or PostgreSQL.

        cached_matches = SportsCache.get_live_matches()

        database_has_live_matches = (
            Match.objects.filter(is_live=True).exists()
        )

        no_cached_matches = not cached_matches
        no_database_matches = not database_has_live_matches

        if no_cached_matches and no_database_matches:

            # Prevent simultaneous registrations from
            # dispatching duplicate initial refresh tasks.

            enqueue_lock_key = SportsCache.key(
                "live",
                "global",
                "initial-enqueue-lock",
            )

            acquired = cache.add(
                enqueue_lock_key,
                "1",
                timeout=30,
            )

            if acquired:
                try:
                    result = refresh_live_matches_global.delay()

                    print(
                        "[GLOBAL LIVE MONITOR] Initial refresh queued | "
                        f"Task ID: {result.id}",
                        flush=True,
                    )

                except Exception as exc:
                    cache.delete(enqueue_lock_key)

                    print(
                        "[GLOBAL LIVE MONITOR] Initial refresh enqueue failed | "
                        f"Error: {exc}",
                        flush=True,
                    )

                    raise

        return Response({
            "monitoring": True,
            "scope": "global",
        })


class GlobalLiveMatchHeartbeatView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):

        viewer_id = request.headers.get("X-Viewer-ID")

        if not viewer_id:
            return Response(
                {
                    "detail": "Viewer ID is required."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        service = LiveMatchService()

        active = service.heartbeat_global_live_monitor(
            viewer_id
        )

        if not active:
            return Response(
                {
                    "monitoring": False,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Heartbeat only renews viewer presence.
        # It does not enqueue another refresh task.

        return Response({
            "monitoring": True,
            "scope": "global",
        })


class GlobalLiveMatchStopView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):

        viewer_id = request.headers.get("X-Viewer-ID")

        if not viewer_id:
            return Response(
                {
                    "detail": "Viewer ID is required."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        service = LiveMatchService()

        service.stop_global_live_monitor(
            viewer_id
        )

        return Response({
            "monitoring": False,
        })

class MatchDetailMonitorView(APIView):
    permission_classes = [AllowAny]

    CATEGORY_TASKS = {
        "events": "events",
        "statistics": "statistics",
        "lineups": "lineups",
    }

    def post(self, request, match_id, category):
        print(
            "\n🔥 [MATCH DETAIL POST RECEIVED] 2222"
            f"Match ID: {match_id} | "
            f"Category: {category} | "
            f"Method: {request.method} | "
            f"Origin: {request.headers.get('Origin')} | "
            f"Viewer: {request.headers.get('X-Viewer-ID')}",
            flush=True,
        )
        print(
            f"\n[SPORTS MONITOR] Incoming request | "
            f"Match: {match_id} | Category: {category}",
            flush=True,
        )
    
        if category not in self.CATEGORY_TASKS:
            print(
                f"[SPORTS MONITOR] REJECTED: Invalid category {category}",
                flush=True,
            )
    
            return Response(
                {"detail": "Invalid detail category."},
                status=status.HTTP_400_BAD_REQUEST,
            )
    
        viewer_id = request.headers.get("X-Viewer-ID")
    
        if not viewer_id:
            print(
                "[SPORTS MONITOR] REJECTED: Missing viewer ID",
                flush=True,
            )
    
            return Response(
                {"detail": "Viewer ID is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
    
        match = (
            Match.objects
            .select_related("competition")
            .filter(id=match_id)
            .first()
        )
    
        if not match:
            print(
                f"[SPORTS MONITOR] REJECTED: Match {match_id} not found",
                flush=True,
            )
    
            return Response(
                {"detail": "Match not found."},
                status=status.HTTP_404_NOT_FOUND,
            )
    
        action = request.data.get("action", "register")
    
        print(
            f"[SPORTS MONITOR] Match: {match.home_team} vs "
            f"{match.away_team} | "
            f"Competition: {match.competition.name} | "
            f"Live: {match.is_live} | "
            f"Popular: {match.competition.is_popular} | "
            f"Action: {action}",
            flush=True,
        )
    
        if action == "stop":
            SportsCache.remove_detail_viewer(
                match.id,
                category,
                viewer_id,
            )
    
            print(
                f"[SPORTS MONITOR] Viewer stopped | "
                f"Match: {match_id} | Category: {category}",
                flush=True,
            )
    
            return Response({
                "monitoring": False,
                "category": category,
            })
    
        if action not in ("register", "heartbeat"):
            print(
                f"[SPORTS MONITOR] REJECTED: Invalid action {action}",
                flush=True,
            )
    
            return Response(
                {"detail": "Invalid action."},
                status=status.HTTP_400_BAD_REQUEST,
            )
    
        SportsCache.mark_detail_viewer(
            match.id,
            category,
            viewer_id,
        )
    
        viewers = SportsCache.get_detail_viewer_count(
            match.id,
            category,
        )
    
        print(
            f"[SPORTS MONITOR] Viewer registered | "
            f"Active viewers: {viewers}",
            flush=True,
        )
    
        if match.is_live and match.competition.is_popular:
            print(
                "[SPORTS MONITOR] Eligible for Celery refresh",
                flush=True,
            )
    
            self.queue_refresh(match.id, category)
    
        else:
            print(
                "[SPORTS MONITOR] Celery refresh skipped | "
                "Reason: Match is not live or competition is not popular",
                flush=True,
            )
    
        return Response({
            "monitoring": True,
            "category": category,
            "viewers": viewers,
        })

    def queue_refresh(self, match_id, category):
    
        from sports.tasks import (
            refresh_live_match_events,
            refresh_live_match_statistics,
            refresh_live_match_lineups,
        )
    
        tasks = {
            "events": refresh_live_match_events,
            "statistics": refresh_live_match_statistics,
            "lineups": refresh_live_match_lineups,
        }
    
        print(
            f"[CELERY DISPATCH] Attempting task | "
            f"Match: {match_id} | Category: {category}",
            flush=True,
        )
    
        if not SportsCache.acquire_detail_enqueue_lock(
            match_id,
            category,
        ):
            print(
                f"[CELERY DISPATCH] SKIPPED | "
                f"Enqueue lock already exists | "
                f"Match: {match_id} | Category: {category}",
                flush=True,
            )
    
            return
    
        try:
            result = tasks[category].delay(match_id)
    
            print(
                f"[CELERY DISPATCH] SUCCESS | "
                f"Task: {tasks[category].name} | "
                f"Task ID: {result.id} | "
                f"Match: {match_id}",
                flush=True,
            )
    
        except Exception as exc:
    
            SportsCache.release_detail_enqueue_lock(
                match_id,
                category,
            )
    
            print(
                f"[CELERY DISPATCH] FAILED | "
                f"Match: {match_id} | "
                f"Category: {category} | "
                f"Error: {exc}",
                flush=True,
            )
    
            raise