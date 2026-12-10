from __future__ import annotations

from typing import Any

from django.db import transaction
from django.utils import timezone

from sports.models import Match, MatchTeamStatistics
from sports.services.cache import SportsCache


class MatchStatisticsMixin:
    def sync_match_statistics(
        self,
        match_id: int,
    ) -> list[MatchTeamStatistics]:
        match = Match.objects.filter(id=match_id).first()

        if not match:
            return []

        cached = SportsCache.get_match_stats(match_id)

        if cached is not None:
            return cached

        if not self.provider.can_make_request(priority="live"):
            return self.get_match_statistics_local(match_id)

        response = self.provider.get_match_statistics(match.provider_id)
        rows = self._extract_rows(response)

        if not rows:
            return self.get_match_statistics_local(match_id)

        return self.sync_match_statistics_data(match_id, rows)

    def get_match_statistics_local(
        self,
        match_id: int,
    ) -> list[MatchTeamStatistics]:
        return list(
            MatchTeamStatistics.objects.filter(match_id=match_id)
            .select_related("match", "team")
            .order_by("team_id", "id")
        )

    @transaction.atomic
    def sync_match_statistics_data(
        self,
        match_id: int,
        data: dict[str, Any] | list[dict[str, Any]],
    ) -> list[MatchTeamStatistics]:
        match = (
            Match.objects
            .select_related("home_team", "away_team")
            .filter(id=match_id)
            .first()
        )

        if not match:
            return []

        if isinstance(data, dict):
            rows = (
                data.get("response")
                or data.get("data")
                or [data]
            )
        elif isinstance(data, list):
            rows = data
        else:
            rows = []

        statistics = []

        for row in rows:
            if not isinstance(row, dict):
                continue

            statistic = self._sync_statistics(
                match=match,
                data=row,
            )

            if statistic:
                statistics.append(statistic)

        return statistics

    @transaction.atomic
    def _sync_statistics(
        self,
        match: Match,
        data: dict[str, Any],
    ) -> MatchTeamStatistics | None:
        if not isinstance(data, dict):
            return None

        team_data = data.get("team") or {}

        if not isinstance(team_data, dict):
            team_data = {}

        team_provider_id = self._to_int(team_data.get("id"))

        team = self._get_team(team_provider_id)

        if not team:
            print(
                f"Skipping statistics for match {match.id}: "
                f"team {team_provider_id} not found."
            )
            return None

        if team.id not in (
            match.home_team_id,
            match.away_team_id,
        ):
            print(
                f"Skipping statistics for match {match.id}: "
                f"team {team.id} is not a home or away team."
            )
            return None

        raw_statistics = data.get("statistics") or []

        if not isinstance(raw_statistics, list):
            return None

        normalized = {}

        for item in raw_statistics:
            if not isinstance(item, dict):
                continue

            name = self._normalize_stat_name(item.get("type"))
            value = self._normalize_stat_value(item.get("value"))

            if name:
                normalized[name] = value

        def integer(name: str):
            return self._to_int(normalized.get(name))

        def decimal(name: str):
            return self._to_decimal(normalized.get(name))

        defaults = {
            "provider_id": team_provider_id,

            "shots_total": integer("shots_total"),
            "shots_on_target": integer("shots_on_target"),
            "shots_off_target": integer("shots_off_target"),
            "shots_blocked": integer("shots_blocked"),
            "shots_inside_box": integer("shots_inside_box"),
            "shots_outside_box": integer("shots_outside_box"),

            "big_chances": integer("big_chances"),
            "big_chances_missed": integer("big_chances_missed"),

            "possession": decimal("possession"),

            "passes_total": integer("passes_total"),
            "passes_accurate": integer("passes_accurate"),
            "pass_accuracy": decimal("pass_accuracy"),
            "key_passes": integer("key_passes"),
            "crosses": integer("crosses"),
            "crosses_accurate": integer("crosses_accurate"),

            "tackles": integer("tackles"),
            "interceptions": integer("interceptions"),
            "clearances": integer("clearances"),

            "fouls": integer("fouls"),
            "yellow_cards": integer("yellow_cards"),
            "red_cards": integer("red_cards"),

            "offsides": integer("offsides"),
            "corners": integer("corners"),
            "free_kicks": integer("free_kicks"),

            "goalkeeper_saves": integer("goalkeeper_saves"),

            "goals_conceded": integer("goals_conceded"),
            "penalties": integer("penalties"),
            "penalties_scored": integer("penalties_scored"),

            "expected_goals": decimal("expected_goals"),

            "provider_data": data,
            "last_provider_sync": timezone.now(),
        }

        defaults = {
            key: value
            for key, value in defaults.items()
            if value is not None
        }

        statistic, created = MatchTeamStatistics.objects.update_or_create(
            match=match,
            team=team,
            defaults=defaults,
        )

        action = "CREATED" if created else "UPDATED"

        print(
            f"{action} match statistics: "
            f"match={match.id}, team={team.id}"
        )

        return statistic