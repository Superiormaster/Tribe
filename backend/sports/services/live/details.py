from __future__ import annotations

from typing import Any

from django.utils import timezone

from sports.models import Match
from sports.serializers import (
    MatchEventSerializer,
    MatchStatisticSerializer,
    MatchLineupSerializer,
)
from sports.services.cache import SportsCache


class LiveMatchDetailsMixin:

    def supports_live_details(self, match: Match) -> bool:
        """
        Live events, statistics and lineups are only
        synchronized for popular competitions.
        """
    
        return bool(
            match
            and match.is_live
            and match.competition_id
            and match.competition.is_popular
        )

    def _serialize_local_events(self, match_id):
        events = self.match_service.get_match_events_local(match_id)
        return MatchEventSerializer(events, many=True).data

    def _serialize_local_statistics(self, match_id):
        statistics = self.match_service.get_match_statistics_local(match_id)
        return MatchStatisticSerializer(statistics, many=True).data

    def _serialize_local_lineups(self, match_id):
        lineups = self.match_service.get_match_lineups_local(match_id)
        return MatchLineupSerializer(lineups, many=True).data

    def should_refresh_live_events(
        self,
        match: Match,
    ) -> bool:
    
        if not self.supports_live_details(match):
            return False
    
        if not SportsCache.has_global_live_viewers():
          return False
    
        cached_events = SportsCache.get_match_events(
            match.provider_id
        )
    
        if cached_events is None:
            return True
    
        return self._events_refresh_due(match)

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

        elapsed = timezone.now().timestamp() - last_sync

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
  
        if not self.supports_live_details(match):
            return self._serialize_local_events(match_id)

        cached = SportsCache.get_match_events(match.provider_id)

        if cached is not None:
            if not self.should_refresh_live_events(match):
                return cached

        if not match.is_live:

            if cached is not None:
                return cached

            return list(
                self.match_service.get_match_events_local(match_id)
            )

        if not SportsCache.has_global_live_viewers():
            if cached is not None:
                return cached
        
            return self._serialize_local_events(match_id)

        if not self.should_refresh_live_events(match):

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

            return self._serialize_local_events(match_id)

        try:
            if not self._events_refresh_due(match):

                cached = SportsCache.get_match_events(
                    match.provider_id
                )

                if cached is not None:
                    return cached

            try:
                response = (
                    self.provider
                    .get_match_events(match.provider_id)
                )

                rows = self._extract_rows(response)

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

                return self._serialize_local_events(match_id)

            if not rows:

                cached = SportsCache.get_match_events(
                    match.provider_id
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

            return event_data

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
    
        if not self.supports_live_details(match):
            return False
    
        if not SportsCache.has_global_live_viewers():
            return False
    
        cached = SportsCache.get_match_stats(
            match.provider_id
        )
    
        if cached is None:
            return True
    
        return self._statistics_refresh_due(match)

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
  
        if not self.supports_live_details(match):
            return self._serialize_local_statistics(match_id)
  
        cached = SportsCache.get_match_stats(match.provider_id)

        if cached is not None:
            if not self.should_refresh_live_statistics(match):
                return cached

        # Match is no longer live.
        if not match.is_live:

            if cached is not None:
                return cached

            return list(
                self._serialize_local_statistics(match_id)
            )

        # Nobody is watching.
        if not SportsCache.has_global_live_viewers():
            if cached is not None:
                return cached
        
            return self._serialize_local_statistics(match_id)

        # Not due yet.
        if not self.should_refresh_live_statistics(match):

            if cached is not None:
                return cached

            return self._serialize_local_statistics(match_id)

        # Provider quota protection.
        if not self.provider.can_make_request(
            priority="live"
        ):

            if cached is not None:
                return cached

            return self._serialize_local_statistics(match_id)

        lock_token = (
            SportsCache
            .acquire_live_stats_refresh_lock(
                match.provider_id
            )
        )

        if lock_token is None:

            if cached is not None:
                return cached

            return self._serialize_local_statistics(match_id)

        try:
            match.refresh_from_db()

            if not self._statistics_refresh_due(match):

                cached = SportsCache.get_match_stats(
                    match.provider_id
                )

                if cached is not None:
                    return cached

            try:
                response = (
                    self.provider
                    .get_match_statistics(match.provider_id)
                )

                rows = self._extract_rows(response)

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

                return self._serialize_local_statistics(match_id)

            if not rows:

                cached = SportsCache.get_match_stats(
                    match.provider_id
                )

                if cached is not None:
                    return cached

                return self._serialize_local_statistics(match_id)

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
    
        if not self.supports_live_details(match):
            return False
    
        if not SportsCache.has_global_live_viewers():
            return False
    
        cached = SportsCache.get_match_lineups(
            match.provider_id
        )
    
        if cached is None:
            return True
    
        return self._lineups_refresh_due(match)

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
  
        if not self.supports_live_details(match):
            return self._serialize_local_lineups(match_id)
  
        cached = SportsCache.get_match_lineups(match.provider_id)

        if cached is not None:
            if not self.should_refresh_live_lineups(match):
                return cached

        if not match.is_live:

            if cached is not None:
                return cached

            return self._serialize_local_lineups(match_id)

        if not SportsCache.has_global_live_viewers():
            if cached is not None:
                return cached
        
            return self._serialize_local_lineups(match_id)

        if not self.should_refresh_live_lineups(match):

            if cached is not None:
                return cached

            return self._serialize_local_lineups(match_id)

        if not self.provider.can_make_request(
            priority="live"
        ):

            if cached is not None:
                return cached

            return self._serialize_local_lineups(match_id)

        lock_token = (
            SportsCache
            .acquire_live_lineups_refresh_lock(
                match.provider_id
            )
        )

        if lock_token is None:

            if cached is not None:
                return cached

            return self._serialize_local_lineups(match_id)

        try:
            match.refresh_from_db()

            if not self._lineups_refresh_due(match):

                cached = SportsCache.get_match_lineups(
                    match.provider_id
                )

                if cached is not None:
                    return cached

            try:
                response = (
                    self.provider
                    .get_match_lineups(match.provider_id)
                )

                rows = self._extract_rows(response)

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

                return self._serialize_local_lineups(match_id)

            if not rows:

                cached = SportsCache.get_match_lineups(
                    match.provider_id
                )

                if cached is not None:
                    return cached

                return self._serialize_local_lineups(match_id)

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
            "match": self.get_live_match_fresh(match_id),
            "events": self.get_live_events_fresh(match_id),
            "statistics": self.get_live_statistics_fresh(match_id),
            "lineups": self.get_live_lineups_fresh(match_id),
        }

    def sync_live_details(
        self,
        match_id: int,
    ) -> dict[str, Any]:
        """
        Synchronize details for a match using its local Django ID.
        """

        match = (
            Match.objects
            .filter(id=match_id)
            .first()
        )

        if not match:
            return {}

        local_match_id = match.id

        events = self.match_service.sync_match_events(
            local_match_id
        )

        lineups = self.match_service.sync_match_lineups(
            local_match_id
        )

        statistics = self.match_service.sync_match_statistics(
            local_match_id
        )

        return {
            "match": match,
            "events": events,
            "lineups": lineups,
            "statistics": statistics,
        }

    def queue_live_detail_refreshes(self, match_id: int):
        """
        Queue independent detail refreshes only for
        monitored matches in popular competitions.
    
        match_id is the local Django Match ID.
        """
    
        from sports.tasks import (
            refresh_live_match_events,
            refresh_live_match_statistics,
            refresh_live_match_lineups,
        )
    
        match = (
            Match.objects
            .select_related("competition")
            .filter(id=match_id)
            .first()
        )
    
        if not match or not self.supports_live_details(match):
            return
    
        provider_match_id = match.provider_id
    
        if not SportsCache.is_live_monitor_active(
            provider_match_id
        ):
            return
    
        viewers = SportsCache.get_live_viewer_count(
            provider_match_id
        )
    
        if viewers <= 0:
            return
    
        if self.should_refresh_live_events(match):
            refresh_live_match_events.delay(match.id)
    
        if self.should_refresh_live_statistics(match):
            refresh_live_match_statistics.delay(match.id)
    
        if self.should_refresh_live_lineups(match):
            refresh_live_match_lineups.delay(match.id)