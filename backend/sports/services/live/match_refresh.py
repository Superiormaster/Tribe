from __future__ import annotations

from django.utils import timezone

from sports.models import Match

from sports.serializers import MatchListSerializer

from sports.services.cache import SportsCache


class LiveMatchRefreshMixin:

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

        match_id is always the local Django Match ID.
        Provider and Redis operations use match.provider_id.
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

        provider_match_id = match.provider_id

        cached = SportsCache.get_match(provider_match_id)

        if cached is not None:
            if not self.should_refresh_live_match(match):
                return cached

        if not match.is_live:
            return cached if cached is not None else MatchListSerializer(match).data

        if not SportsCache.is_live_monitor_active(provider_match_id):
            return cached if cached is not None else MatchListSerializer(match).data

        if not self.should_refresh_live_match(match):
            return cached if cached is not None else MatchListSerializer(match).data

        if not self.provider.can_make_request(priority="live"):
            return cached if cached is not None else MatchListSerializer(match).data

        lock_token = SportsCache.acquire_live_refresh_lock(
            provider_match_id
        )

        if lock_token is None:
            return cached if cached is not None else MatchListSerializer(match).data

        try:
            match.refresh_from_db()

            if not self.should_refresh_live_match(match):
                cached = SportsCache.get_match(provider_match_id)

                return (
                    cached
                    if cached is not None
                    else MatchListSerializer(match).data
                )

            try:
                response = self.provider.get_live_match(
                    provider_match_id
                )

                rows = self._extract_rows(response)

            except Exception as exc:
                print(
                    f"Live match provider refresh failed "
                    f"for {provider_match_id}: {exc}"
                )

                cached = SportsCache.get_match(provider_match_id)

                return (
                    cached
                    if cached is not None
                    else MatchListSerializer(match).data
                )

            if not rows:
                return (
                    cached
                    if cached is not None
                    else MatchListSerializer(match).data
                )

            synced_match = self._sync_live_match(rows[0])

            if not synced_match:
                return (
                    cached
                    if cached is not None
                    else MatchListSerializer(match).data
                )

            data = MatchListSerializer(synced_match).data

            SportsCache.set_match(
                provider_match_id,
                data,
                timeout=SportsCache.TTL_LIVE,
            )

            return data

        finally:
            SportsCache.release_live_refresh_lock(
                provider_match_id,
                lock_token,
            )

    def sync_live_match(
        self,
        match_id: int,
    ) -> Match | None:
        """
        Synchronize the main live score/status for one match.

        match_id is always the local Django Match ID.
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

        provider_match_id = match.provider_id

        if not SportsCache.is_live_monitor_active(provider_match_id):
            return match

        if not self.provider.can_make_request(priority="live"):
            return match

        try:
            response = self.provider.get_live_match(
                provider_match_id,
                priority="live",
            )

            rows = self._extract_rows(response)

        except Exception as exc:
            print(
                f"Live match provider refresh failed "
                f"for {provider_match_id}: {exc}"
            )
            return match

        if not rows:
            return match

        return self._sync_live_match(rows[0])

    def refresh_live_match_if_due(
        self,
        match_id: int,
    ):
        """
        Refresh one monitored match.

        match_id is the local Django Match ID.
        """

        match = (
            Match.objects
            .select_related(
                "home_team",
                "away_team",
                "competition",
                "season",
            )
            .filter(id=match_id)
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

        if not SportsCache.is_live_monitor_active(provider_match_id):
            return {
                "refreshed": False,
                "reason": "not_monitored",
            }

        viewers = SportsCache.get_live_viewer_count(provider_match_id)

        if viewers <= 0:
            return {
                "refreshed": False,
                "reason": "no_viewers",
            }

        interval = self.get_refresh_interval(match)

        if (
            match.last_provider_sync
            and (
                timezone.now() - match.last_provider_sync
            ).total_seconds() < interval
        ):
            return {
                "refreshed": False,
                "reason": "not_due",
                "interval_seconds": interval,
            }

        if not self.provider.can_make_request(priority="live"):
            return {
                "refreshed": False,
                "reason": "quota",
            }

        lock_token = SportsCache.acquire_live_refresh_lock(
            provider_match_id
        )

        if not lock_token:
            return {
                "refreshed": False,
                "reason": "locked",
            }

        try:
            match.refresh_from_db()

            if not match.is_live:
                return {
                    "refreshed": False,
                    "reason": "not_live",
                }

            if not SportsCache.is_live_monitor_active(provider_match_id):
                return {
                    "refreshed": False,
                    "reason": "monitor_expired",
                }

            viewers = SportsCache.get_live_viewer_count(provider_match_id)

            if viewers <= 0:
                return {
                    "refreshed": False,
                    "reason": "no_viewers",
                }

            interval = self.get_refresh_interval(match)

            if (
                match.last_provider_sync
                and (
                    timezone.now() - match.last_provider_sync
                ).total_seconds() < interval
            ):
                return {
                    "refreshed": False,
                    "reason": "not_due",
                    "interval_seconds": interval,
                }

            response = self.provider.get_live_match(
                provider_match_id,
                priority="live",
            )

            # Pass the complete ProviderResponse.
            rows = self._extract_rows(response)

            if not rows:
                return {
                    "refreshed": False,
                    "reason": "provider_empty",
                }

            synced_match = self._sync_live_match(rows[0])

            if not synced_match:
                return {
                    "refreshed": False,
                    "reason": "sync_failed",
                }

            data = MatchListSerializer(synced_match).data

            SportsCache.set_match(
                provider_match_id,
                data,
                timeout=SportsCache.TTL_LIVE,
            )

            SportsCache.set_live_matches(
                self.get_cached_live_matches()
            )

            return {
                "refreshed": True,
                "match_id": synced_match.id,
                "provider_id": provider_match_id,
                "viewers": viewers,
                "interval_seconds": interval,
            }

        except Exception as exc:
            print(
                f"refresh_live_match_if_due failed "
                f"for {provider_match_id}: {exc}"
            )

            return {
                "refreshed": False,
                "reason": "provider_or_sync_error",
            }

        finally:
            SportsCache.release_live_refresh_lock(
                provider_match_id,
                lock_token,
            )