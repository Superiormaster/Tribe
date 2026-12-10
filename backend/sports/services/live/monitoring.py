from __future__ import annotations

from datetime import timedelta

from django.utils import timezone

from sports.models import Match
from sports.serializers import MatchListSerializer

from sports.services.cache import SportsCache


class LiveMatchMonitoringMixin:

    def start_global_live_monitor(
        self,
        viewer_id: str,
    ) -> bool:
        """
        Register one viewer for the global live-match page.
        """

        if not viewer_id:
            return False

        SportsCache.mark_global_live_viewer(
            viewer_id
        )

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

        SportsCache.mark_global_live_viewer(
            viewer_id
        )

        return True

    def stop_global_live_monitor(
        self,
        viewer_id: str,
    ):
        """
        Remove a viewer immediately when they leave
        the live-match page.
        """

        SportsCache.remove_global_live_viewer(
            viewer_id
        )

    def get_live_matches_fresh(self):
        """
        Return the shared live-match snapshot.

        No provider requests are made here.
        """

        cached = SportsCache.get_live_matches()

        if cached is not None:
            return cached, True

        matches = (
            Match.objects
            .filter(is_live=True)
            .select_related(
                "home_team",
                "away_team",
                "competition",
                "season",
            )
            .order_by("kickoff_at")
        )

        data = MatchListSerializer(
            matches,
            many=True,
        ).data

        SportsCache.set_live_matches(data)

        return data, False

    def get_cached_live_matches(self):
        """
        Read locally stored live matches.
        """

        return (
            Match.objects
            .filter(is_live=True)
            .select_related(
                "home_team",
                "away_team",
                "competition",
                "season",
            )
            .order_by("kickoff_at")
        )

    def cleanup_stale_live_matches(
        self,
        max_age_minutes=20,
    ):
        cutoff = (
            timezone.now()
            - timedelta(minutes=max_age_minutes)
        )

        stale = (
            Match.objects
            .filter(
                is_live=True,
                last_provider_sync__lt=cutoff,
            )
        )

        count = stale.count()

        stale.update(
            is_live=False
        )

        if count:
            SportsCache.clear_live_matches()

        return count