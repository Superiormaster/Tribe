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

    Returns today's live matches only.

    Does not call the external provider.
    """

    permission_classes = [AllowAny]
    serializer_class = MatchSerializer
    pagination_class = FixturesPagination

    def get_queryset(self):
        today = timezone.localdate()

        return (
            Match.objects
            .filter(
                is_live=True,
                is_finished=False,
                kickoff_at__date=today,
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

    ENQUEUE_LOCK_TIMEOUT = 30

    @classmethod
    def queue_refresh(cls, force=False):
        """
        Queue one global refresh task.

        The Redis enqueue lock prevents simultaneous
        requests from dispatching duplicate tasks.
        """

        enqueue_lock_key = SportsCache.key(
            "live",
            "global",
            "enqueue-lock",
        )

        acquired = cache.add(
            enqueue_lock_key,
            "1",
            timeout=cls.ENQUEUE_LOCK_TIMEOUT,
        )
        print("Acquired", acquired)

        if not acquired:
            return False

        try:
            result = refresh_live_matches_global.delay(
                force=force,
            )

            print(
                "[GLOBAL LIVE MONITOR] Refresh queued | "
                f"Force: {force} | "
                f"Task ID: {result.id}",
                flush=True,
            )

            return True

        except Exception as exc:

            cache.delete(enqueue_lock_key)

            print(
                "[GLOBAL LIVE MONITOR] Enqueue failed | "
                f"Error: {exc}",
                flush=True,
            )

            raise

    def post(self, request):

        viewer_id = request.headers.get("X-Viewer-ID")

        if not viewer_id:
            return Response(
                {"detail": "Viewer ID is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Check the viewer count BEFORE registering this viewer.
        previous_viewers = (
            SportsCache.get_global_live_viewer_count()
        )

        service = LiveMatchService()

        registered = service.start_global_live_monitor(
            viewer_id
        )

        if not registered:
            return Response(
                {"detail": "Unable to register live viewer."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # A transition from zero viewers to one viewer
        # represents a new monitoring session.
        #
        # Always fetch fresh provider data for a new session,
        # even if Redis/PostgreSQL contain old live matches.

        if previous_viewers == 0:

            self.queue_refresh(force=True)

            print(
                "[GLOBAL LIVE MONITOR] New session started | "
                f"Viewer: {viewer_id}",
                flush=True,
            )

        return Response({
            "monitoring": True,
            "scope": "global",
            "new_session": previous_viewers == 0,
        })


class GlobalLiveMatchHeartbeatView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):

        viewer_id = request.headers.get("X-Viewer-ID")

        if not viewer_id:
            return Response(
                {"detail": "Viewer ID is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        service = LiveMatchService()

        active = service.heartbeat_global_live_monitor(
            viewer_id
        )

        if not active:
            return Response(
                {"monitoring": False},
                status=status.HTTP_400_BAD_REQUEST,
            )

        queued = False

        # Heartbeats happen every 30 seconds.
        # Only enqueue when the configured interval is due.

        if SportsCache.is_global_live_refresh_due():

            try:
                queued = GlobalLiveMatchMonitorView.queue_refresh(
                    force=False,
                )

            except Exception:
                return Response(
                    {
                        "monitoring": True,
                        "refresh_queued": False,
                        "detail": "Refresh could not be queued.",
                    },
                    status=status.HTTP_503_SERVICE_UNAVAILABLE,
                )

        return Response({
            "monitoring": True,
            "scope": "global",
            "refresh_queued": queued,
        })


class GlobalLiveMatchStopView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):

        viewer_id = request.headers.get("X-Viewer-ID")

        if not viewer_id:
            return Response(
                {"detail": "Viewer ID is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        service = LiveMatchService()

        service.stop_global_live_monitor(
            viewer_id
        )

        return Response({
            "monitoring": False,
            "scope": "global",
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