from __future__ import annotations

from typing import Any

from django.db import transaction

from sports.models import Match, MatchEvent
from sports.services.cache import SportsCache

from .utils import MatchUtilsMixin


class MatchEventsMixin:
    def sync_match_events(self, match_id: int) -> list[MatchEvent]:
        match = Match.objects.filter(id=match_id).first()

        if not match:
            return []

        cached = SportsCache.get_match_events(match_id)

        if cached is not None:
            return cached

        if not self.provider.can_make_request(priority="live"):
            return self.get_match_events_local(match_id)

        response = self.provider.get_match_events(match.provider_id)
        rows = self._extract_rows(response)

        if not rows:
            return self.get_match_events_local(match_id)

        events = self.sync_match_events_data(match_id, rows)

        SportsCache.set_match_events(match_id, events)

        return events

    def get_match_events_local(self, match_id: int) -> list[MatchEvent]:
        return list(
            MatchEvent.objects.filter(match_id=match_id)
            .select_related("player", "assist_player")
            .order_by("minute", "id")
        )

    def sync_match_events_data(
        self,
        match_id: int,
        rows: list[dict[str, Any]],
    ) -> list[MatchEvent]:
        match = Match.objects.filter(id=match_id).first()

        if not match:
            return []

        events = []

        for row in rows:
            event = self._sync_event(
                match=match,
                data=row,
            )

            if event:
                events.append(event)

        return events

    @transaction.atomic
    def _sync_event(
        self,
        match: Match,
        data: dict[str, Any],
    ) -> MatchEvent | None:
        time_data = data.get("time") or {}
        team_data = data.get("team") or {}
        player_data = data.get("player") or {}
        assist_data = data.get("assist") or {}

        if not isinstance(time_data, dict):
            time_data = {}

        if not isinstance(team_data, dict):
            team_data = {}

        if not isinstance(player_data, dict):
            player_data = {}

        if not isinstance(assist_data, dict):
            assist_data = {}

        provider_event_id = self._to_int(data.get("id"))
        provider_event_key = self._build_event_key(data)

        if not provider_event_key:
            return None

        team = self._get_team(
            self._to_int(team_data.get("id"))
        )

        player = self._get_player(
            self._to_int(player_data.get("id"))
        )

        assist_player = self._get_player(
            self._to_int(assist_data.get("id"))
        )

        event_type = (
            self._clean_string(data.get("type")) or ""
        ).lower()

        detail = self._clean_string(data.get("detail"))
        comments = self._clean_string(data.get("comments"))

        minute = self._to_int(time_data.get("elapsed"))
        extra_minute = self._to_int(time_data.get("extra"))

        defaults = {
            "provider_id": provider_event_id,
            "team": team,
            "event_type": event_type,
            "detail": detail,
            "minute": minute,
            "extra_minute": extra_minute,
            "player": player,
            "assist_player": assist_player,
            "comments": comments,
            "provider_data": data,
        }

        event, _ = MatchEvent.objects.update_or_create(
            match=match,
            provider_key=provider_event_key,
            defaults=defaults,
        )

        return event