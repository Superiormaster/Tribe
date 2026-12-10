from __future__ import annotations

from typing import Any

from django.db import transaction

from sports.models import Match, MatchLineup, MatchLineupPlayer
from sports.services.cache import SportsCache


class MatchLineupsMixin:
    def sync_match_lineups(self, match_id: int) -> list[MatchLineup]:
        match = Match.objects.filter(id=match_id).first()

        if not match:
            return []

        cached = SportsCache.get_match_lineups(match_id)

        if cached is not None:
            return cached

        if not self.provider.can_make_request(priority="live"):
            return self.get_match_lineups_local(match_id)

        response = self.provider.get_match_lineups(match.provider_id)
        rows = self._extract_rows(response)

        if not rows:
            return self.get_match_lineups_local(match_id)

        return self.sync_match_lineups_data(match_id, rows)

    def get_match_lineups_local(
        self,
        match_id: int,
    ) -> list[MatchLineup]:
        return list(
            MatchLineup.objects.filter(match_id=match_id)
            .select_related("match", "team")
            .order_by("team_id", "id")
        )

    @transaction.atomic
    def sync_match_lineups_data(
        self,
        match_id: int,
        rows: list[dict[str, Any]],
    ) -> list[MatchLineup]:
        match = Match.objects.filter(id=match_id).first()

        if not match:
            return []

        if not isinstance(rows, list):
            return []

        lineups = []

        for row in rows:
            if not isinstance(row, dict):
                continue

            lineup = self._sync_lineup(
                match=match,
                data=row,
            )

            if lineup:
                lineups.append(lineup)

        return lineups

    @transaction.atomic
    def _sync_lineup(
        self,
        match: Match,
        data: dict[str, Any],
    ) -> MatchLineup | None:
        team_data = data.get("team") or {}

        if not isinstance(team_data, dict):
            team_data = {}

        team_provider_id = self._to_int(team_data.get("id"))
        team = self._get_team(team_provider_id)

        if not team:
            return None

        formation = self._clean_string(data.get("formation"))

        coach_data = data.get("coach") or {}

        if not isinstance(coach_data, dict):
            coach_data = {}

        coach_name = self._clean_string(coach_data.get("name"))

        lineup, _ = MatchLineup.objects.update_or_create(
            match=match,
            team=team,
            defaults={
                "formation": formation,
                "coach_name": coach_name,
                "provider_data": data,
            },
        )

        start_xi = data.get("startXI") or []
        substitutes = data.get("substitutes") or []

        if isinstance(start_xi, list):
            for item in start_xi:
                if isinstance(item, dict):
                    self._sync_lineup_player(
                        lineup=lineup,
                        data=item,
                        is_starting=True,
                    )

        if isinstance(substitutes, list):
            for item in substitutes:
                if isinstance(item, dict):
                    self._sync_lineup_player(
                        lineup=lineup,
                        data=item,
                        is_starting=False,
                    )

        return lineup

    def _get_or_create_lineup_player(
        self,
        player_data: dict[str, Any],
    ):
        from sports.models import Player

        provider_id = self._to_int(player_data.get("id"))

        if not provider_id:
            return None

        name = self._clean_string(player_data.get("name"))
        number = self._to_int(player_data.get("number"))
        position = self._clean_string(player_data.get("pos"))

        player, _ = Player.objects.update_or_create(
            provider_id=provider_id,
            defaults={
                "name": name or f"Player {provider_id}",
                "number": number,
                "position": position,
                "provider_data": player_data,
            },
        )

        return player

    @transaction.atomic
    def _sync_lineup_player(
        self,
        lineup: MatchLineup,
        data: dict[str, Any],
        is_starting: bool,
    ) -> MatchLineupPlayer | None:
        player_data = data.get("player") or {}

        if not isinstance(player_data, dict):
            player_data = {}

        provider_player_id = self._to_int(player_data.get("id"))

        if not provider_player_id:
            return None

        player = self._get_or_create_lineup_player(player_data)

        if not player:
            return None

        position = (
            self._clean_string(player_data.get("pos"))
            or self._clean_string(player_data.get("position"))
            or "UNK"
        )

        number = self._to_int(player_data.get("number"))
        grid = self._clean_string(player_data.get("grid"))

        defaults = {
            "player": player,
            "number": number,
            "position": position,
            "grid_position": grid,
            "starter": is_starting,
            "substitute": not is_starting,
            "provider_data": player_data,
        }

        lineup_player, _ = MatchLineupPlayer.objects.update_or_create(
            lineup=lineup,
            player_provider_id=provider_player_id,
            defaults=defaults,
        )

        return lineup_player