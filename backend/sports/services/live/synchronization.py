from __future__ import annotations

from typing import Any

from django.db import transaction
from django.utils import timezone

from sports.models import Match
from sports.serializers import MatchListSerializer
from sports.services.cache import SportsCache
from challenges.tasks import settle_football_match_challenges

class LiveMatchSynchronizationMixin:

    def sync_live_matches(self) -> list[Match]:
        """
        Synchronize the provider's complete live fixture collection.
    
        One provider request retrieves all currently live fixtures.
    
        A valid empty response clears the previous live collection.
    
        An invalid or failed response never clears existing records.
        """
    
        # --------------------------------------------------
        # 1. Check provider quota.
        # --------------------------------------------------
    
        if not self.provider.can_make_request(priority="live"):
            raise RuntimeError(
                "Live match synchronization skipped: "
                "provider quota unavailable."
            )
    
        # --------------------------------------------------
        # 2. Request the current live fixture collection.
        # --------------------------------------------------
    
        response = self.provider.get_live_matches()
    
        if response is None:
            raise RuntimeError(
                "Live match provider returned no response."
            )
    
        if not getattr(response, "success", False):
            raise RuntimeError(
                "Live match provider request failed. "
                f"HTTP status: {getattr(response, 'status_code', 'unknown')}."
            )
    
        data = getattr(response, "data", None)
    
        # --------------------------------------------------
        # 3. Strictly validate the provider response.
        # --------------------------------------------------
    
        if isinstance(data, list):
            rows = data
    
        elif isinstance(data, dict):
    
            if "errors" in data and data["errors"]:
                raise RuntimeError(
                    f"Live match provider returned errors: {data['errors']}"
                )
    
            if isinstance(data.get("response"), list):
                rows = data["response"]
    
            elif isinstance(data.get("data"), list):
                rows = data["data"]
    
            elif isinstance(data.get("fixture"), dict):
                rows = [data]
    
            else:
                raise RuntimeError(
                    "Invalid live match provider response: "
                    "expected a fixture list."
                )
    
        else:
            raise RuntimeError(
                "Invalid live match provider response format."
            )
    
        # An empty list is valid.
        # It means the provider currently reports no live matches.
        if not isinstance(rows, list):
            raise RuntimeError(
                "Invalid live match fixture collection."
            )
    
        # --------------------------------------------------
        # 4. Synchronize returned fixtures.
        # --------------------------------------------------
    
        seen_provider_ids = set()
    
        synchronized = []
    
        for row in rows:
    
            if not isinstance(row, dict):
                continue
    
            fixture = (
                row.get("fixture")
                or row.get("match")
                or {}
            )
    
            if not isinstance(fixture, dict):
                continue
    
            provider_id = self._to_int(
                fixture.get("id")
                or row.get("id")
            )
    
            if not provider_id:
                continue
    
            match = self._sync_live_match(row)
    
            if not match:
                continue
    
            seen_provider_ids.add(provider_id)
    
            if match.is_live:
                synchronized.append(match)
    
        # A non-empty provider response that could not produce
        # even one successfully synchronized fixture is suspicious.
        # Do not interpret it as an empty live collection.
        if rows and not seen_provider_ids:
            raise RuntimeError(
                "Live match synchronization failed: "
                "provider returned fixtures but none could be synchronized."
            )
    
        # --------------------------------------------------
        # 5. Remove stale live records.
        # --------------------------------------------------
    
        # This runs only after the provider response has been
        # validated and its fixtures have been processed.
        #
        # A valid empty response clears every previous live record.
    
        with transaction.atomic():
    
            stale_matches = Match.objects.filter(
                is_live=True,
            )
    
            if seen_provider_ids:
                stale_matches = stale_matches.exclude(
                    provider_id__in=seen_provider_ids
                )
    
            stale_matches.update(
                is_live=False,
            )
    
        # --------------------------------------------------
        # 6. Build today's live-match snapshot.
        # --------------------------------------------------
    
        today = timezone.localdate()
    
        current_live_matches = (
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
    
        current_live_matches = list(
            current_live_matches
        )
    
        snapshot = MatchListSerializer(
            current_live_matches,
            many=True,
        ).data
    
        # Even an empty valid collection replaces the old cache.
        SportsCache.set_live_matches(snapshot)
    
        print(
            "[LIVE MATCH SYNC] Completed | "
            f"Provider fixtures: {len(rows)} | "
            f"Live matches today: {len(current_live_matches)}",
            flush=True,
        )
    
        return current_live_matches
    
    @transaction.atomic
    def _sync_live_match(
        self,
        data: dict[str, Any],
    ) -> Match | None:
        """
        Synchronize one provider fixture and classify its status.
        """
    
        fixture = (
            data.get("fixture")
            or data.get("match")
            or {}
        )
    
        if not isinstance(fixture, dict):
            return None
    
        provider_id = self._to_int(
            fixture.get("id")
            or data.get("id")
        )
    
        if not provider_id:
            return None
    
        match = self.match_service._sync_match(data)
    
        if not match:
            return None
    
        # Use the provider status code, not the mapped
        # internal status field.
        match_status = (
            getattr(match, "status_short", "")
            or ""
        ).upper()
    
        if match_status in self.FINISHED_STATUSES:
    
            self._mark_no_longer_live(match)
    
            # Preserve the existing challenge settlement integration.
            transaction.on_commit(
                lambda match_id=match.id:
                    settle_football_match_challenges.delay(
                        match_id
                    )
            )
    
        elif match_status in self.LIVE_STATUSES:
    
            kickoff_at = match.kickoff_at
    
            if (
                kickoff_at
                and timezone.localdate(kickoff_at)
                == timezone.localdate()
            ):
                self._mark_live(match)
            else:
                self._mark_no_longer_live(match)
    
        else:
            # Scheduled, postponed, cancelled and other
            # non-live statuses must never remain live.
            self._mark_no_longer_live(match)
    
        return match
    
    @transaction.atomic
    def _mark_live(
        self,
        match: Match,
    ) -> Match:
    
        updates = {
            "is_live": True,
            "last_live_update": timezone.now(),
        }
    
        update_fields = []
    
        for field, value in updates.items():
    
            if hasattr(match, field):
                setattr(match, field, value)
                update_fields.append(field)
    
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
    
        if hasattr(match, "is_live"):
    
            match.is_live = False
    
            SportsCache.remove_live_match(
                match.provider_id
            )
    
            match.save(
                update_fields=["is_live"]
            )
    
        return match
    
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