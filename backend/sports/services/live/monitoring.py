from __future__ import annotations

from datetime import timedelta

from django.utils import timezone

from sports.models import Match
from sports.serializers import MatchListSerializer
from django.db.models import Q

from sports.services.cache import SportsCache

class LiveMatchMonitoringMixin:

    @staticmethod
    def _today_live_matches():
        """
        Return today's active, unfinished live matches.
        """
    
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
            .order_by(
                "kickoff_at",
                "id",
            )
        )
    
    def start_global_live_monitor(
        self,
        viewer_id: str,
    ) -> bool:
        """
        Register one viewer for the global live-match page.
        """
    
        if not viewer_id:
            return False
    
        SportsCache.mark_global_live_viewer(viewer_id)
    
        return True
    
    def heartbeat_global_live_monitor(
        self,
        viewer_id: str,
    ) -> bool:
        """
        Renew the viewer's global live-page presence.
        """
    
        if not viewer_id:
            return False
    
        SportsCache.mark_global_live_viewer(viewer_id)
    
        return True
    
    def stop_global_live_monitor(
        self,
        viewer_id: str,
    ):
        """
        Remove a viewer when they leave the live-match page.
        """
    
        if not viewer_id:
            return
    
        SportsCache.remove_global_live_viewer(viewer_id)
    
    def get_live_matches_fresh(self):
        """
        Return today's shared live-match snapshot.
    
        No provider requests are made here.
        """
    
        matches = self._today_live_matches()
    
        data = MatchListSerializer(
            matches,
            many=True,
        ).data
    
        # Always rebuild from today's database records.
        # This prevents an outdated Redis snapshot from
        # reintroducing yesterday's matches.
        SportsCache.set_live_matches(data)
    
        return data, False
    
    def get_cached_live_matches(self):
        """
        Read today's locally stored live matches.
        """
    
        return self._today_live_matches()
    
    def cleanup_stale_live_matches(
        self,
        max_age_minutes=20,
    ):
        """
        Remove outdated live flags from old or stale matches.
        """
    
        cutoff = (
            timezone.now()
            - timedelta(minutes=max_age_minutes)
        )
    
        today = timezone.localdate()
    
        stale = Match.objects.filter(
            is_live=True,
        ).filter(
            Q(last_provider_sync__lt=cutoff)
            | Q(last_provider_sync__isnull=True)
        )
    
        # Also remove live flags from matches outside today.
        old_matches = Match.objects.filter(
            is_live=True,
        ).exclude(
            kickoff_at__date=today,
        )
    
        stale_ids = list(
            stale.values_list("id", flat=True)
        )
    
        old_ids = list(
            old_matches.values_list("id", flat=True)
        )
    
        ids_to_clear = set(stale_ids) | set(old_ids)
    
        if not ids_to_clear:
            return 0
    
        count = Match.objects.filter(
            id__in=ids_to_clear,
            is_live=True,
        ).update(
            is_live=False,
        )
    
        SportsCache.clear_live_matches()
    
        return count