from __future__ import annotations

from typing import Any

from django.db import transaction, models
from django.utils import timezone
from datetime import timedelta

from sports.models import Match

from sports.services.provider import (
    BaseSportsProvider,
    ProviderResponse,
    get_sports_provider,
)
from sports.services.matches import MatchService
from sports.serializers import (
    MatchListSerializer, 
    MatchEventSerializer,
    MatchStatisticSerializer,
    MatchLineupSerializer,
)
from sports.services.cache import SportsCache


class LiveMatchServiceError(Exception):
    """Base exception for live match service errors."""


class LiveMatchService:

    LIVE_STATUSES = {
        "1H",
        "2H",
        "ET",
        "P",
        "LIVE",
        "HT",
        "BT",
        "INT",
    }

    FINISHED_STATUSES = {
        "FT",
        "AET",
        "PEN",
        "CANC",
        "PST",
        "ABD",
        "AWD",
        "WO",
    }

    HIGH_INTEREST_REFRESH = 2 * 60
    NORMAL_REFRESH = 5 * 60
    LOW_INTEREST_REFRESH = 10 * 60

    EVENTS_REFRESH = 2 * 60
    STATS_REFRESH = 5 * 60
    LINEUPS_REFRESH = 30 * 60

    def __init__(
        self,
        provider: BaseSportsProvider | None = None,
    ):
        self.provider = (
            provider or get_sports_provider()
        )

        self.match_service = MatchService(
            provider=self.provider
        )

    def get_live_viewer_count(
        self,
        match: Match,
    ) -> int:
        return SportsCache.get_live_viewer_count(
            match.provider_id
        )
  
    def get_refresh_interval(
        self,
        match: Match,
    ) -> int:
        """
        Determine provider refresh frequency from
        the number of active viewers.
    
        High interest:
            5+ viewers -> 2 minutes
    
        Normal interest:
            2-4 viewers -> 5 minutes
    
        Low interest:
            1 viewer -> 10 minutes
    
        No viewers:
            No provider refresh should occur.
        """
    
        viewers = self.get_live_viewer_count(match)
    
        if viewers >= 5:
            return self.HIGH_INTEREST_REFRESH
    
        if viewers >= 2:
            return self.NORMAL_REFRESH
    
        if viewers == 1:
            return self.LOW_INTEREST_REFRESH
    
        return self.LOW_INTEREST_REFRESH

    def should_refresh_live_match(
        self,
        match: Match,
    ) -> bool:
    
        if not match.is_live:
            return False
    
        # No active viewers/monitor means no provider refresh.
        if not SportsCache.is_live_monitor_active(
            match.provider_id
        ):
            return False
    
        viewer_count = self.get_live_viewer_count(match)

        if viewer_count <= 0:
            return False

        # Never synced before.
        if not match.last_provider_sync:
            return True
    
        elapsed = (
            timezone.now()
            - match.last_provider_sync
        ).total_seconds()
    
        interval = self.get_refresh_interval(match)
    
        return elapsed >= interval

    def get_live_match_fresh(
        self,
        match_id: int,
    ):
        """
        Return the freshest available live match snapshot.
    
        Architecture:
    
            Redis
              ↓
            PostgreSQL
              ↓
            Provider refresh only when required
    
        Multiple viewers of the same match share the same snapshot.
        """
    
        match = (
            Match.objects
            .filter(id=match_id)
            .select_related(
                "home_team",
                "away_team",
                "competition",
                "season",
            )
            .first()
        )
    
        if not match:
            return None
    
        cached = SportsCache.get_match(match_id)
    
        if cached is not None:
            if not self.should_refresh_live_match(match):
                return cached
    
        if not match.is_live:
            if cached is not None:
                return cached
    
            return MatchListSerializer(match).data
    
        if not SportsCache.is_live_monitor_active(
            match.provider_id
        ):
            if cached is not None:
                return cached
    
            return MatchListSerializer(match).data
    
        if not self.should_refresh_live_match(match):
            if cached is not None:
                return cached
    
            return MatchListSerializer(match).data
    
        if not self.provider.can_make_request(
            priority="live"
        ):
            if cached is not None:
                return cached
        
            return MatchListSerializer(match).data

        lock_token = SportsCache.acquire_live_refresh_lock(
            match.provider_id
        )
        
        if lock_token is None:
            if cached is not None:
                return cached
        
            return MatchListSerializer(match).data
  
        try:
            match.refresh_from_db()
  
            if not self.should_refresh_live_match(match):
        
                cached = SportsCache.get_match(
                    match.provider_id
                )
        
                if cached is not None:
                    return cached
        
                return MatchListSerializer(match).data
      
            try:
                response = self.provider.get_live_match(
                    match.provider_id
                )
            
                rows = self._extract_rows(
                    response
                )
            
            except Exception as exc:
                print(
                    f"Live match provider refresh failed "
                    f"for {match.provider_id}: {exc}"
                )
            
                cached = SportsCache.get_match(
                    match.provider_id
                )
            
                if cached is not None:
                    return cached
            
                return MatchListSerializer(
                    match
                ).data
        
            if not rows:
        
                cached = SportsCache.get_match(
                    match.provider_id
                )
        
                if cached is not None:
                    return cached
        
                return MatchListSerializer(match).data
        
            match = self._sync_live_match(
                rows[0]
            )
        
            data = MatchListSerializer(
                match
            ).data
        
            SportsCache.set_match(
                match.provider_id,
                data,
            )
        
            return data
        
        finally:
        
            SportsCache.release_live_refresh_lock(
                match.provider_id,
                lock_token,
            )

    def should_refresh_live_events(
        self,
        match: Match,
    ) -> bool:
        """
        Determine whether live events are due for a provider refresh.

        Event refreshes are independent of match score refreshes.
        """

        if not match.is_live:
            return False

        if not SportsCache.is_live_monitor_active(
            match.provider_id
        ):
            return False

        cached_events = SportsCache.get_match_events(
            match.provider_id
        )

        if cached_events is None:
            return True

        return self._events_refresh_due(
            match
        )
  
    def _events_refresh_due(self, match: Match) -> bool:
        last_sync = SportsCache.get_match_events_sync_time(
            match.provider_id
        )
    
        if last_sync is None:
            return True
    
        try:
            last_sync = float(last_sync)
        except (TypeError, ValueError):
            return True
    
        elapsed = (
            timezone.now().timestamp() - last_sync
        )
    
        return elapsed >= self.EVENTS_REFRESH

    def get_live_events_fresh(
        self,
        match_id: int,
    ):
        """
        Return the freshest available live-event snapshot.

        Architecture:

            Redis
              ↓
            PostgreSQL
              ↓
            API-Football only when event refresh is due

        Multiple viewers share the same event snapshot.
        """

        match = (
            Match.objects
            .filter(id=match_id)
            .first()
        )

        if not match:
            return []

        cached = SportsCache.get_match_events(
            match.provider_id
        )

        if cached is not None:
            if not self.should_refresh_live_events(
                match
            ):
                return cached

        if not match.is_live:

            if cached is not None:
                return cached

            return list(
                self.match_service.get_match_events_local(match_id)
            )

        if not SportsCache.is_live_monitor_active(
            match.provider_id
        ):
            if cached is not None:
                return cached

            return list(
                self.match_service.get_match_events_local(match_id)
            )

        if not self.should_refresh_live_events(
            match
        ):

            if cached is not None:
                return cached

            return list(
                self.match_service.get_match_events_local(match_id)
            )

        if not self.provider.can_make_request(
            priority="live"
        ):

            if cached is not None:
                return cached

            return list(
                self.match_service.get_match_events_local(match_id)
            )

        lock_token = (
            SportsCache
            .acquire_live_events_refresh_lock(
                match.provider_id
            )
        )

        if lock_token is None:

            if cached is not None:
                return cached

            return list(
                self.match_service.get_match_events_local(match_id)
            )

        try:
            if not self._events_refresh_due(
                match
            ):

                cached = (
                    SportsCache
                    .get_match_events(
                        match.provider_id
                    )
                )

                if cached is not None:
                    return cached

            try:
                response = (
                    self.provider
                    .get_match_events(
                        match.provider_id
                    )
                )
            
                rows = self._extract_rows(
                    response
                )
            
            except Exception as exc:
                print(
                    f"Live events refresh failed "
                    f"for {match.provider_id}: {exc}"
                )
            
                cached = SportsCache.get_match_events(
                    match.provider_id
                )
            
                if cached is not None:
                    return cached
            
                return list(
                    self.match_service.get_match_events_local(
                        match_id
                    )
                )

            if not rows:

                cached = (
                    SportsCache
                    .get_match_events(
                        match.provider_id
                    )
                )

                if cached is not None:
                    return cached

                return list(
                    self.match_service.get_match_events_local(match_id)
                )

            events = (
                self.match_service
                .sync_match_events_data(
                    match_id,
                    rows,
                )
            )

            event_data = MatchEventSerializer(
                events,
                many=True,
            ).data
            
            SportsCache.set_match_events(
                match.provider_id,
                event_data,
            )

            SportsCache.set_match_events_sync_time(
                match.provider_id,
                timezone.now().timestamp(),
            )

            return events

        finally:

            SportsCache.release_live_events_refresh_lock(
                match.provider_id,
                lock_token,
            )

    def _statistics_refresh_due(
        self,
        match: Match,
    ) -> bool:
        last_sync = (
            SportsCache.get_match_stats_sync_time(
                match.provider_id
            )
        )

        if last_sync is None:
            return True

        try:
            last_sync = float(last_sync)

        except (
            TypeError,
            ValueError,
        ):
            return True

        elapsed = (
            timezone.now().timestamp()
            - last_sync
        )

        return elapsed >= self.STATS_REFRESH

    def should_refresh_live_statistics(
        self,
        match: Match,
    ) -> bool:
        """
        Determine whether live statistics should
        be refreshed from the provider.
        """

        if not match.is_live:
            return False

        if not SportsCache.is_live_monitor_active(
            match.provider_id
        ):
            return False

        cached = SportsCache.get_match_stats(
            match.provider_id
        )

        if cached is None:
            return True

        return self._statistics_refresh_due(
            match
        )

    def get_live_statistics_fresh(
        self,
        match_id: int,
    ):
        """
        Return the freshest available live statistics.

        Statistics have an independent refresh policy.

        Provider endpoint:
            /fixtures/statistics
        """

        match = (
            Match.objects
            .filter(id=match_id)
            .first()
        )

        if not match:
            return []

        cached = SportsCache.get_match_stats(
            match.provider_id
        )

        if cached is not None:
            if not self.should_refresh_live_statistics(
                match
            ):
                return cached

        # Match is no longer live.
        if not match.is_live:

            if cached is not None:
                return cached

            return list(
                self.match_service
                .get_match_statistics_local(
                    match_id
                )
            )

        # Nobody is watching.
        if not SportsCache.is_live_monitor_active(
            match.provider_id
        ):

            if cached is not None:
                return cached

            return list(
                self.match_service
                .get_match_statistics_local(
                    match_id
                )
            )

        # Not due yet.
        if not self.should_refresh_live_statistics(
            match
        ):

            if cached is not None:
                return cached

            return list(
                self.match_service
                .get_match_statistics_local(
                    match_id
                )
            )

        # Provider quota protection.
        if not self.provider.can_make_request(
            priority="live"
        ):

            if cached is not None:
                return cached

            return list(
                self.match_service
                .get_match_statistics_local(
                    match_id
                )
            )

        lock_token = (
            SportsCache
            .acquire_live_stats_refresh_lock(
                match.provider_id
            )
        )

        if lock_token is None:

            if cached is not None:
                return cached

            return list(
                self.match_service
                .get_match_statistics_local(
                    match_id
                )
            )

        try:

            match.refresh_from_db()

            if not self._statistics_refresh_due(
                match
            ):

                cached = (
                    SportsCache
                    .get_match_stats(
                        match.provider_id
                    )
                )

                if cached is not None:
                    return cached

            try:
                response = (
                    self.provider
                    .get_match_statistics(
                        match.provider_id
                    )
                )
            
                rows = self._extract_rows(
                    response
                )
            
            except Exception as exc:
                print(
                    f"Live statistics refresh failed "
                    f"for {match.provider_id}: {exc}"
                )
            
                cached = SportsCache.get_match_stats(
                    match.provider_id
                )
            
                if cached is not None:
                    return cached
            
                return list(
                    self.match_service
                    .get_match_statistics_local(
                        match_id
                    )
                )

            if not rows:

                cached = (
                    SportsCache
                    .get_match_stats(
                        match.provider_id
                    )
                )

                if cached is not None:
                    return cached

                return list(
                    self.match_service
                    .get_match_statistics_local(
                        match_id
                    )
                )

            statistics = (
                self.match_service.sync_match_statistics_data(
                    match.id,
                    rows,
                )
            )
            
            statistics_data = MatchStatisticSerializer(
                statistics,
                many=True,
            ).data
            
            SportsCache.set_match_stats(
                match.provider_id,
                statistics_data,
            )
            
            SportsCache.set_match_stats_sync_time(
                match.provider_id,
                timezone.now().timestamp(),
            )
            
            return statistics_data

        finally:

            SportsCache.release_live_stats_refresh_lock(
                match.provider_id,
                lock_token,
            )

    def _lineups_refresh_due(
        self,
        match: Match,
    ) -> bool:
        last_sync = (
            SportsCache.get_match_lineups_sync_time(
                match.provider_id
            )
        )

        if last_sync is None:
            return True

        try:
            last_sync = float(last_sync)

        except (
            TypeError,
            ValueError,
        ):
            return True

        elapsed = (
            timezone.now().timestamp()
            - last_sync
        )

        return elapsed >= self.LINEUPS_REFRESH

    def should_refresh_live_lineups(
        self,
        match: Match,
    ) -> bool:
        """
        Determine whether live lineups should
        be refreshed from the provider.
        """

        if not match.is_live:
            return False

        if not SportsCache.is_live_monitor_active(
            match.provider_id
        ):
            return False

        cached = SportsCache.get_match_lineups(
            match.provider_id
        )

        if cached is None:
            return True

        return self._lineups_refresh_due(
            match
        )

    def get_live_lineups_fresh(
        self,
        match_id: int,
    ):
        """
        Return the freshest available lineups.

        Lineups change much less frequently than
        score/events, so they use a 30-minute
        provider refresh interval.
        """

        match = (
            Match.objects
            .filter(id=match_id)
            .first()
        )

        if not match:
            return []

        cached = SportsCache.get_match_lineups(
            match.provider_id
        )

        if cached is not None:
            if not self.should_refresh_live_lineups(
                match
            ):
                return cached

        if not match.is_live:

            if cached is not None:
                return cached

            return list(
                self.match_service
                .get_match_lineups_local(
                    match_id
                )
            )

        if not SportsCache.is_live_monitor_active(
            match.provider_id
        ):

            if cached is not None:
                return cached

            return list(
                self.match_service
                .get_match_lineups_local(
                    match_id
                )
            )

        if not self.should_refresh_live_lineups(
            match
        ):

            if cached is not None:
                return cached

            return list(
                self.match_service
                .get_match_lineups_local(
                    match_id
                )
            )

        if not self.provider.can_make_request(
            priority="live"
        ):

            if cached is not None:
                return cached

            return list(
                self.match_service
                .get_match_lineups_local(
                    match_id
                )
            )

        lock_token = (
            SportsCache
            .acquire_live_lineups_refresh_lock(
                match.provider_id
            )
        )

        if lock_token is None:

            if cached is not None:
                return cached

            return list(
                self.match_service
                .get_match_lineups_local(
                    match_id
                )
            )

        try:

            match.refresh_from_db()

            if not self._lineups_refresh_due(
                match
            ):

                cached = (
                    SportsCache
                    .get_match_lineups(
                        match.provider_id
                    )
                )

                if cached is not None:
                    return cached

            try:
                response = (
                    self.provider
                    .get_match_lineups(
                        match.provider_id
                    )
                )
            
                rows = self._extract_rows(
                    response
                )
            
            except Exception as exc:
                print(
                    f"Live lineups refresh failed "
                    f"for {match.provider_id}: {exc}"
                )
            
                cached = SportsCache.get_match_lineups(
                    match.provider_id
                )
            
                if cached is not None:
                    return cached
            
                return list(
                    self.match_service
                    .get_match_lineups_local(
                        match_id
                    )
                )

            if not rows:

                cached = (
                    SportsCache
                    .get_match_lineups(
                        match.provider_id
                    )
                )

                if cached is not None:
                    return cached

                return list(
                    self.match_service
                    .get_match_lineups_local(
                        match_id
                    )
                )

            lineups = (
                self.match_service.sync_match_lineups_data(
                    match.id,
                    rows,
                )
            )
            
            lineups_data = MatchLineupSerializer(
                lineups,
                many=True,
            ).data
            
            SportsCache.set_match_lineups(
                match.provider_id,
                lineups_data,
            )
            
            SportsCache.set_match_lineups_sync_time(
                match.provider_id,
                timezone.now().timestamp(),
            )
            
            return lineups_data

        finally:

            SportsCache.release_live_lineups_refresh_lock(
                match.provider_id,
                lock_token,
            )
  
    def sync_live_matches(
        self,
    ) -> list[Match]:
    
        response = self.provider.get_live_matches()
    
        rows = self._extract_rows(
            response
        )
    
        matches = []
    
        for row in rows:
    
            match = self._sync_live_match(
                row
            )
    
            if match:
                matches.append(
                    match
                )
    
        return matches

    def get_live_matches_fresh(self):
        """
        Return live matches using a request-driven refresh strategy.
    
        1. Fresh Redis cache -> return immediately.
        2. Cache expired/missing -> provider request.
        3. Provider data -> synchronize database and Redis.
        4. Provider unavailable/quota exhausted -> fall back to database.
        """
    
        cached = SportsCache.get_live_matches()
    
        # Fresh cache exists.
        # DO NOT call API-Football.
        if cached is not None:
            return cached, True
    
        matches = (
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
            .order_by("kickoff_at")
        )

        data = MatchListSerializer(
            matches,
            many=True,
        ).data
    
        # Cache even [].
        SportsCache.set_live_matches(data)
    
        return data, False

    def sync_live_match(
        self,
        match_id: int,
    ) -> Match | None:
        """
        Synchronize the main live score/status for one match.
    
        This method intentionally fetches ONLY the fixture.
    
        Events, lineups and statistics are synchronized separately
        using their own cache/refresh policies.
        """
    
        match = (
            Match.objects
            .filter(id=match_id)
            .first()
        )
    
        if not match:
            return None
  
        # Provider access is allowed only when the match
        # is actively being monitored.
        if not SportsCache.is_live_monitor_active(
            match_id
        ):
            return (
                Match.objects
                .filter(id=match_id)
                .select_related(
                    "home_team",
                    "away_team",
                    "competition",
                    "season",
                )
                .first()
            )
    
        # Respect provider quota.
        if not self.provider.can_make_request(
            priority="live"
        ):
            return (
                Match.objects
                .filter(id=match_id)
                .select_related(
                    "home_team",
                    "away_team",
                    "competition",
                    "season",
                )
                .first()
            )
    
        try:
            response = self.provider.get_live_match(
                match.provider_id,
                priority="live",
            )
        
            rows = self._extract_rows(
                response
            )
        
        except Exception as exc:
            print(
                f"Live match provider refresh failed "
                f"for {match_id}: {exc}"
            )
        
            cached = SportsCache.get_match(
                match_id
            )
        
            if cached is not None:
                return cached
        
            return MatchListSerializer(
                match
            ).data
    
        if not rows:
            return (
                Match.objects
                .filter(id=match_id)
                .select_related(
                    "home_team",
                    "away_team",
                    "competition",
                    "season",
                )
                .first()
            )
    
        synced_match = self._sync_live_match(
            rows[0]
        )

        return synced_match

    def refresh_live_match_if_due(
        self,
        match_id,
    ):
        match = (
            Match.objects
            .select_related(
                "home_team",
                "away_team",
                "competition",
                "season",
            )
            .filter(
                id=match_id,
            )
            .first()
        )
    
        if not match:
            return {
                "refreshed": False,
                "reason": "not_found",
            }
    
        if not match.is_live:
            return {
                "refreshed": False,
                "reason": "not_live",
            }
    
        provider_match_id = match.provider_id
    
        if not SportsCache.is_live_monitor_active(
            provider_match_id
        ):
            return {
                "refreshed": False,
                "reason": "not_monitored",
            }
    
        viewers = SportsCache.get_live_viewer_count(
            provider_match_id
        )
    
        if viewers <= 0:
            return {
                "refreshed": False,
                "reason": "no_viewers",
            }
    
        interval = self.get_live_refresh_interval(
            viewers
        )
    
        if (
            match.last_provider_sync
            and timezone.now()
            - match.last_provider_sync
            < timedelta(minutes=interval)
        ):
            return {
                "refreshed": False,
                "reason": "not_due",
                "interval": interval,
            }
    
        if not self.provider.can_make_request(
            priority="live"
        ):
            return {
                "refreshed": False,
                "reason": "quota",
            }
    
        lock = SportsCache.acquire_live_refresh_lock(
            provider_match_id
        )
    
        if not lock:
            return {
                "refreshed": False,
                "reason": "locked",
            }
    
        try:
            # Re-check after acquiring the lock.
            match.refresh_from_db(
                fields=[
                    "is_live",
                    "last_provider_sync",
                    "provider_id",
                ]
            )
    
            if not match.is_live:
                return {
                    "refreshed": False,
                    "reason": "not_live",
                }
    
            provider_match_id = match.provider_id
    
            if not SportsCache.is_live_monitor_active(
                provider_match_id
            ):
                return {
                    "refreshed": False,
                    "reason": "monitor_expired",
                }
    
            response = self.provider.get_live_match(
                provider_match_id,
                priority="live",
            )
    
            rows = self._extract_rows(
                response.data
            )
    
            if not rows:
                return {
                    "refreshed": False,
                    "reason": "provider_empty",
                }
    
            synced_match = self._sync_live_match(
                rows[0]
            )
    
            data = MatchListSerializer(
                synced_match
            ).data
    
            SportsCache.set_match(
                provider_match_id,
                data,
                timeout=SportsCache.TTL_LIVE,
            )
    
            SportsCache.set_live_matches(
                self._get_cached_live_matches()
            )
    
            return {
                "refreshed": True,
                "match_id": synced_match.id,
                "provider_id": provider_match_id,
                "viewers": viewers,
                "interval": interval,
            }
    
        finally:
            SportsCache.release_live_refresh_lock(
                provider_match_id,
                lock,
            )

    def start_live_monitor(
        self,
        match_id,
        viewer_id,
    ):
        """
        Start monitoring a live match for a specific viewer.
        """
    
        match = (
            Match.objects
            .filter(id=match_id)
            .first()
        )
    
        if not match:
            return None
    
        if not match.is_live:
            return match
    
        SportsCache.mark_live_monitor(
            match.provider_id,
        )
    
        SportsCache.mark_live_viewer(
            match.provider_id,
            viewer_id,
        )
    
        return match

    def heartbeat_live_monitor(
        self,
        match_id,
        viewer_id,
    ) -> bool:
        """
        Renew both the match monitor and the user's
        live-viewer presence.
        """
    
        match = (
            Match.objects
            .filter(id=match_id)
            .first()
        )
    
        if not match:
            return False
    
        if not match.is_live:
            return False
    
        # Renew aggregate monitor.
        SportsCache.mark_live_monitor(
            match.provider_id,
        )
    
        # Renew this specific viewer.
        SportsCache.mark_live_viewer(
            match.provider_id,
            viewer_id,
        )
    
        return True

    @transaction.atomic
    def _sync_live_match(
        self,
        data: dict[str, Any],
    ) -> Match | None:
        """
        Synchronize the actual score/status data.

        We reuse MatchService so there is only one place
        responsible for translating provider match data
        into the Match model.
        """

        fixture = (
            data.get("fixture")
            or data.get("match")
            or {}
        )

        if not isinstance(
            fixture,
            dict,
        ):
            fixture = {}

        provider_id = self._to_int(
            fixture.get("id")
            or data.get("id")
        )

        if not provider_id:
            return None

        # MatchService handles the actual database mapping.
        match = (
            self.match_service._sync_match(
                data
            )
        )

        if not match:
            return None

        status = (
            match.status or ""
        ).upper()

        if status in self.FINISHED_STATUSES:
            self._mark_no_longer_live(
                match
            )
            transaction.on_commit(
                lambda: settle_football_match_challenges.delay(
                    match.id
                )
            )

        else:
            self._mark_live(
                match
            )

        return match

    @transaction.atomic
    def _mark_live(
        self,
        match: Match,
    ) -> Match:
        """
        Update metadata used by the live API/cache.
        """

        updates = {
            "is_live": True,
            "last_live_update": timezone.now(),
        }

        for field, value in updates.items():

            if hasattr(
                match,
                field,
            ):
                setattr(
                    match,
                    field,
                    value,
                )

        update_fields = [
            field
            for field in updates
            if hasattr(
                match,
                field,
            )
        ]

        if update_fields:
            match.save(
                update_fields=update_fields
            )

        return match

    @transaction.atomic
    def _mark_no_longer_live(
        self,
        match: Match,
    ) -> Match:

        if hasattr(
            match,
            "is_live",
        ):
            match.is_live = False

            SportsCache.remove_live_match(
                match.provider_id
            )

            match.save(
                update_fields=[
                    "is_live"
                ]
            )

        return match

    def get_live_details(
        self,
        match_id: int,
    ) -> dict[str, Any]:
        """
        Return live match details.
    
        Each data category has its own independent refresh policy.
        """
    
        match = (
            Match.objects
            .filter(id=match_id)
            .select_related(
                "home_team",
                "away_team",
                "competition",
                "season",
            )
            .first()
        )
    
        if not match:
            return {}
    
        return {
            "match": self.get_live_match_fresh(
                match_id
            ),
    
            "events": self.get_live_events_fresh(
                match_id
            ),
    
            "statistics": self.get_live_statistics_fresh(
                match_id
            ),
    
            "lineups": self.get_live_lineups_fresh(
                match_id
            ),
        }
  
    def sync_live_details(
        self,
        match_id: int,
    ) -> dict[str, Any]:
        """
        Synchronize all live information for one match.

        Returns database objects rather than making the frontend
        understand the external provider's format.
        """

        match = Match.objects.filter(
            id=match_id
        ).first()

        if not match:
            match = self.sync_live_match(
                match_id
            )

        if not match:
            return {}

        events = (
            self.match_service
            .sync_match_events(
                match_id
            )
        )

        lineups = (
            self.match_service
            .sync_match_lineups(
                match_id
            )
        )

        statistics = (
            self.match_service
            .sync_match_statistics(
                match_id
            )
        )

        return {
            "match": match,
            "events": events,
            "lineups": lineups,
            "statistics": statistics,
        }

    @classmethod
    def is_live_status(
        cls,
        status: str | None,
    ) -> bool:

        if not status:
            return False

        return (
            status.upper()
            in cls.LIVE_STATUSES
        )

    def get_cached_live_matches(self):
        """
        Read live matches from PostgreSQL.

        No provider request is made here.

        Redis can be placed in front of this method later.
        """

        queryset = (
            Match.objects
            .filter(
                is_live=True
            )
            .select_related(
                "home_team",
                "away_team",
                "competition",
                "season",
            )
            .order_by(
                "kickoff_at"
            )
        )

        return queryset

    def queue_live_detail_refreshes(self, match_id):
        match = (
            Match.objects
            .filter(id=match_id)
            .first()
        )
    
        if not match or not match.is_live:
            return
    
        provider_id = match.provider_id
    
        if not SportsCache.is_live_monitor_active(
            provider_id
        ):
            return
    
        viewers = SportsCache.get_live_viewer_count(
            provider_id
        )
    
        if viewers <= 0:
            return
    
        if self.should_refresh_events(match):
            refresh_live_match_events.delay(
                match.id
            )
    
        if self.should_refresh_statistics(match):
            refresh_live_match_statistics.delay(
                match.id
            )
    
        if self.should_refresh_lineups(match):
            refresh_live_match_lineups.delay(
                match.id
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

    @staticmethod
    def _extract_rows(
        response: ProviderResponse,
    ) -> list[dict[str, Any]]:
        """
        Normalize provider response formats.
        """

        data = response.data

        if isinstance(
            data,
            dict,
        ):

            rows = data.get(
                "response"
            )

            if isinstance(
                rows,
                list,
            ):
                return [
                    row
                    for row in rows
                    if isinstance(
                        row,
                        dict,
                    )
                ]

            rows = data.get(
                "data"
            )

            if isinstance(
                rows,
                list,
            ):
                return [
                    row
                    for row in rows
                    if isinstance(
                        row,
                        dict,
                    )
                ]

            if data.get(
                "fixture"
            ):
                return [data]

        if isinstance(
            data,
            list,
        ):
            return [
                row
                for row in data
                if isinstance(
                    row,
                    dict,
                )
            ]

        return []

    @staticmethod
    def _to_int(
        value: Any,
    ) -> int | None:

        if value is None:
            return None

        try:
            return int(
                value
            )

        except (
            TypeError,
            ValueError,
        ):
            return None

def sync_live_matches() -> list[Match]:
    """
    Synchronize all currently live matches.
    """

    service = LiveMatchService()

    return service.sync_live_matches()


def sync_live_match(
    match_id: int,
) -> Match | None:
    """
    Synchronize one live match.
    """

    service = LiveMatchService()

    return service.sync_live_match(
        match_id
    )


def sync_live_details(
    match_id: int,
) -> dict[str, Any]:
    """
    Synchronize score + events + lineups + statistics.
    """

    service = LiveMatchService()

    return service.sync_live_details(
        match_id
    )


def get_live_matches():
    """
    Read locally cached live matches.

    No external API request.
    """

    service = LiveMatchService()

    return service.get_cached_live_matches()


def cleanup_stale_live_matches(
    max_age_minutes: int = 20,
) -> int:
    """
    Mark stale live matches as no longer live.
    """

    service = LiveMatchService()

    return service.cleanup_stale_live_matches(
        max_age_minutes=max_age_minutes
    )

def start_live_monitor(
    match_id: int,
    viewer_id: str,
) -> Match | None:
    """
    Start active monitoring for a live match.
    """

    service = LiveMatchService()

    return service.start_live_monitor(
        match_id,
        viewer_id
    )

def heartbeat_live_monitor(
    match_id: int,
    viewer_id: str,
) -> bool:
    service = LiveMatchService()

    return service.heartbeat_live_monitor(
        match_id,
        viewer_id
    )