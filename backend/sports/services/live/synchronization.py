from __future__ import annotations

from typing import Any

from django.db import transaction
from django.utils import timezone

from sports.models import Match
from sports.serializers import MatchListSerializer
from sports.services.cache import SportsCache
from challenges.tasks import settle_football_match_challenges


class LiveMatchSynchronizationMixin:

    def sync_live_matches(
        self,
    ) -> list[Match]:
        """
        Bulk synchronize all currently live fixtures.

        Makes ONE provider request for the live fixture list.

        The returned provider data is synchronized into
        PostgreSQL and the complete live snapshot is cached.
        """

        if not self.provider.can_make_request(
            priority="live"
        ):
            return []

        # One provider request for all currently live fixtures.
        response = self.provider.get_live_matches()

        rows = self._extract_rows(response)

        synchronized = []

        seen_provider_ids = set()

        for row in rows:

            fixture = (
                row.get("fixture")
                or row.get("match")
                or {}
            )

            if not isinstance(fixture, dict):
                fixture = {}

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

        # The provider response represents the current live
        # fixture collection. Remove matches that are no longer
        # returned as live.
        #
        # This is deliberately performed only after a successful
        # provider response has been parsed.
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

        # Rebuild the complete snapshot from PostgreSQL.
        # This avoids relying on individual cache upserts.
        current_live_matches = (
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
            current_live_matches,
            many=True,
        ).data

        SportsCache.set_live_matches(data)

        return list(current_live_matches)

    @transaction.atomic
    def _sync_live_match(
        self,
        data: dict[str, Any],
    ) -> Match | None:
        """
        Synchronize provider match data into the local Match model.
        """

        fixture = (
            data.get("fixture")
            or data.get("match")
            or {}
        )

        if not isinstance(fixture, dict):
            fixture = {}

        provider_id = self._to_int(
            fixture.get("id")
            or data.get("id")
        )

        if not provider_id:
            return None

        match = self.match_service._sync_match(
            data
        )

        if not match:
            return None

        match_status = (
            match.status or ""
        ).upper()

        if match_status in self.FINISHED_STATUSES:

            self._mark_no_longer_live(match)

            # Keep your existing challenge settlement integration.
            transaction.on_commit(
                lambda match_id=match.id:
                    settle_football_match_challenges.delay(
                        match_id
                    )
            )

        else:
            self._mark_live(match)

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