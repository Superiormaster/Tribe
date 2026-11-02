from __future__ import annotations

from datetime import datetime, date
from typing import Any

from django.db import transaction
from django.utils import timezone
from decimal import Decimal, InvalidOperation

from sports.models import (
    Competition,
    CompetitionSeason,
    Match,
    MatchEvent,
    MatchLineup,
    MatchLineupPlayer,
    MatchTeamStatistics,
    Team,
    Country,
)
from sports.services.cache import SportsCache

from sports.services.provider import (
    BaseSportsProvider,
    ProviderResponse,
    get_sports_provider,
)


class MatchServiceError(Exception):
    """Base exception for match service errors."""


class MatchService:
    """
    Synchronizes fixtures, results, live matches, events,
    lineups and statistics from the sports provider.

    Database is the source used by Tribe's frontend.

    The external provider is only queried when this service
    needs fresh data.
    """

    def __init__(
        self,
        provider: BaseSportsProvider | None = None,
    ):
        self.provider = provider or get_sports_provider()

    def sync_matches(
        self,
        *,
        date_value: str | date | None = None,
        from_date: str | date | None = None,
        to_date: str | date | None = None,
        competition_id: int | None = None,
        season: int | None = None,
        team_id: int | None = None,
        live: str | None = None,
        status: str | None = None,
    ) -> list[Match]:

        params: dict[str, Any] = {}

        if date_value:
            params["date"] = self._format_date(
                date_value
            )

        if from_date:
            params["from"] = self._format_date(
                from_date
            )

        if to_date:
            params["to"] = self._format_date(
                to_date
            )

        if competition_id:
            params["league"] = competition_id

        if season:
            params["season"] = season

        if team_id:
            params["team"] = team_id

        if live:
            params["live"] = live

        if status:
            params["status"] = status

        response = self.provider.get_matches(
            **params
        )

        rows = self._extract_rows(
            response
        )

        matches: list[Match] = []

        for row in rows:
            match = self._sync_match(
                row
            )

            if match:
                matches.append(match)

        return matches

    def sync_match(
        self,
        match_id: int,
    ) -> Match | None:
        """
        Synchronize one match.
        """

        response = self.provider.get_match(
            match_id
        )

        rows = self._extract_rows(
            response
        )

        if not rows:
            return None

        return self._sync_match(
            rows[0]
        )

    def sync_match_events(
        self,
        match_id: int,
    ):
        """
        Fetch and synchronize match events.
    
        This method performs a provider request.
    
        Live viewer-facing code should use
        LiveMatchService.get_live_events_fresh()
        instead.
        """
    
        match = (
            Match.objects
            .filter(id=match_id)
            .first()
        )
    
        if not match:
            return []
    
        cached = SportsCache.get_match_events(
            match_id
        )
    
        if cached is not None:
            return cached
    
        if not self.provider.can_make_request(
            priority="live"
        ):
            return list(
                MatchEvent.objects
                .filter(
                    match=match
                )
                .select_related(
                    "player",
                    "assist_player",
                )
                .order_by(
                    "elapsed",
                    "id",
                )
            )
    
        response = self.provider.get_match_events(
            match_id
        )
    
        rows = self._extract_rows(
            response
        )
    
        if not rows:
            return list(
                MatchEvent.objects
                .filter(
                    match=match
                )
                .select_related(
                    "player",
                    "assist_player",
                )
                .order_by(
                    "minute",
                    "id",
                )
            )
    
        events = self.sync_match_events_data(
            match_id,
            rows,
        )
    
        SportsCache.set_match_events(
            match_id,
            events,
        )
    
        return events

    def get_match_events_local(
        self,
        match_id: int,
    ):
        from sports.models import MatchEvent
    
        return list(
            MatchEvent.objects
            .filter(
                match_id=match_id
            )
            .select_related(
                "player",
                "assist_player",
            )
            .order_by(
                "minute",
                "id",
            )
        )

    def sync_match_events_data(
        self,
        match_id: int,
        rows: list[dict[str, Any]],
    ):
        """
        Synchronize already-fetched provider event data.
    
        IMPORTANT:
        This method NEVER calls API-Football.
    
        The caller is responsible for obtaining the provider data.
        """
    
        match = (
            Match.objects
            .filter(id=match_id)
            .first()
        )
    
        if not match:
            return []
    
        synced_events = []
    
        for row in rows:
    
            event = self._sync_event(
                match=match,
                data=row,
            )
    
            if event:
                synced_events.append(
                    event
                )
    
        return synced_events
  
    def sync_match_lineups(
        self,
        match_id: int,
    ):
        """
        Fetch and synchronize match lineups.

        This method is allowed to make a provider request.

        Live viewer-facing code should use:
            LiveMatchService.get_live_lineups_fresh()
        """

        match = (
            Match.objects
            .filter(id=match_id)
            .first()
        )

        if not match:
            return []

        cached = SportsCache.get_match_lineups(
            match_id
        )

        if cached is not None:
            return cached

        if not self.provider.can_make_request(
            priority="live"
        ):
            return self.get_match_lineups_local(
                match_id
            )

        response = (
            self.provider
            .get_match_lineups(
                match_id
            )
        )

        rows = self._extract_rows(
            response
        )

        if not rows:
            return self.get_match_lineups_local(
                match_id
            )

        lineups = (
            self.sync_match_lineups_data(
                match_id,
                rows,
            )
        )

        return lineups

    def sync_match_statistics(
        self,
        match_id: int,
    ):
        """
        Fetch and synchronize match statistics.

        This method is allowed to make a provider request.

        Live viewer-facing code should use:
            LiveMatchService.get_live_statistics_fresh()
        """

        match = (
            Match.objects
            .filter(id=match_id)
            .first()
        )

        if not match:
            return []

        cached = SportsCache.get_match_stats(
            match_id
        )

        if cached is not None:
            return cached

        if not self.provider.can_make_request(
            priority="live"
        ):
            return self.get_match_statistics_local(
                match_id
            )

        response = (
            self.provider
            .get_match_statistics(
                match_id
            )
        )

        rows = self._extract_rows(
            response
        )

        if not rows:
            return self.get_match_statistics_local(
                match_id
            )

        statistics = (
            self.sync_match_statistics_data(
                match_id,
                rows,
            )
        )

        return statistics

    def get_match_statistics_local(
        self,
        match_id: int,
    ):
        """
        Return match statistics from PostgreSQL only.

        IMPORTANT:
        This method NEVER calls the external provider.
        """

        return list(
            MatchTeamStatistics.objects
            .filter(
                match_id=match_id
            )
            .select_related(
                "match",
                "team",
            )
            .order_by(
                "team_id",
                "id",
            )
        )

    @transaction.atomic
    def sync_match_statistics_data(
        self,
        match_id: int,
        data: dict[str, Any] | list[dict[str, Any]],
    ):
        """
        Synchronize already-fetched match statistics.

        IMPORTANT:
        This method NEVER calls API-Football.

        The caller must provide the provider response.
        """

        match = (
            Match.objects
            .filter(id=match_id)
            .first()
        )

        if not match:
            return []

        if isinstance(data, dict):
            rows = data.get("response")

            if not isinstance(rows, list):
                rows = data.get("data")

            if not isinstance(rows, list):
                rows = [data]

        elif isinstance(data, list):
            rows = data

        else:
            rows = []

        statistics = []

        for row in rows:

            if not isinstance(
                row,
                dict,
            ):
                continue

            statistic = self._sync_statistics(
                match=match,
                data=row,
            )

            if statistic:
                statistics.append(
                    statistic
                )

        return statistics

    @transaction.atomic
    def _sync_match(self, row):
      fixture = row.get("fixture") or {}
      league = row.get("league") or {}
      teams = row.get("teams") or {}
      goals = row.get("goals") or {}
      score = row.get("score") or {}
  
      provider_id = self._to_int(fixture.get("id"))
  
      if not provider_id:
          return None
  
      home_data = teams.get("home") or {}
      away_data = teams.get("away") or {}
  
      home_team = self._get_or_create_team(home_data)
      away_team = self._get_or_create_team(away_data)
  
      if not home_team or not away_team:
          return None
  
      competition_provider_id = self._to_int(
          league.get("id")
      )
  
      if not competition_provider_id:
          return None
  
      competition = (
          Competition.objects
          .filter(
              provider_id=competition_provider_id,
          )
          .first()
      )
  
      if not competition:
          return None
  
      # Fill missing competition country using fixture data.
      # Never overwrite an existing competition country.
      
      if not competition.country_id:
          country_name = self._clean_string(
              league.get("country")
          )
      
          if country_name:
              country, _ = Country.objects.get_or_create(
                  name=country_name,
                  defaults={
                      "flag_url": self._clean_string(
                          league.get("flag")
                      ),
                  },
              )
      
              competition.country = country
      
              competition.save(
                  update_fields=[
                      "country",
                      "updated_at",
                  ]
              )
  
      season_value = self._to_int(
          league.get("season")
      )

      season = None
  
      if season_value:
          season_provider_id = (
              competition_provider_id * 1_000_000
          ) + season_value

          season, _ = CompetitionSeason.objects.update_or_create(
              competition=competition,
              season=season_value,
              defaults={
                  "provider_id": season_provider_id,
                  "name": str(season_value),
                  "is_current": False,
                  "provider_data": {
                      "competition": league.get("id"),
                      "season": season_value,
                  },
              },
          )
  
      status_data = fixture.get("status") or {}
  
      status_short = (
          self._clean_string(
              status_data.get("short")
          ) or ""
      ).upper()
  
      status_long = (
          self._clean_string(
              status_data.get("long")
          )
      )
  
      status = self._map_match_status(status_short)
  
      kickoff_at = self._parse_datetime(
          fixture.get("date")
      )
  
      if not kickoff_at:
          return None
  
      halftime = score.get("halftime") or {}
      fulltime = score.get("fulltime") or {}
      extratime = score.get("extratime") or {}
      penalty = score.get("penalty") or {}
  
      live_statuses = {
          "1H",
          "HT",
          "2H",
          "ET",
          "BT",
          "P",
      }
      
      finished_statuses = {
          "FT",
          "AET",
          "PEN",
          "AWD",
          "WO",
      }
      
      postponed_statuses = {
          "PST",
          "POSTP",
      }
      
      is_live = status_short in live_statuses
      
      is_finished = status_short in finished_statuses
      
      is_postponed = status_short in postponed_statuses
  
      defaults = {
          "competition": competition,
          "season": season,
  
          "home_team": home_team,
          "away_team": away_team,
  
          "kickoff_at": kickoff_at,
          "timezone": fixture.get("timezone"),
  
          "status": status,
          "status_short": status_short,
          "status_long": status_long,
  
          "elapsed_minutes": self._to_int(
              status_data.get("elapsed")
          ),
          "elapsed_extra": self._to_int(
              status_data.get("extra")
          ),
  
          "home_score": self._to_int(
              goals.get("home")
          ),
          "away_score": self._to_int(
              goals.get("away")
          ),
  
          "home_half_score": self._to_int(
              halftime.get("home")
          ),
          "away_half_score": self._to_int(
              halftime.get("away")
          ),
  
          "home_extra_score": self._to_int(
              extratime.get("home")
          ),
          "away_extra_score": self._to_int(
              extratime.get("away")
          ),
  
          "home_penalty_score": self._to_int(
              penalty.get("home")
          ),
          "away_penalty_score": self._to_int(
              penalty.get("away")
          ),
  
          "venue_name": (
              fixture.get("venue") or {}
          ).get("name"),
  
          "venue_city": (
              fixture.get("venue") or {}
          ).get("city"),
  
          "referee": fixture.get("referee"),
  
          "round_name": league.get("round"),
  
          "is_live": is_live,
          "is_finished": is_finished,
          "is_postponed": is_postponed,
  
          "provider_data": row,
          "last_provider_sync": timezone.now(),
      }
  
      match, _ = Match.objects.update_or_create(
          provider_id=provider_id,
          defaults=defaults,
      )
  
      return match

    @transaction.atomic
    def _sync_event(
        self,
        *,
        match: Match,
        data: dict[str, Any],
    ) -> MatchEvent | None:
    
        time_data = data.get("time") or {}
        if not isinstance(time_data, dict):
            time_data = {}
    
        team_data = data.get("team") or {}
        if not isinstance(team_data, dict):
            team_data = {}
    
        player_data = data.get("player") or {}
        if not isinstance(player_data, dict):
            player_data = {}
    
        assist_data = data.get("assist") or {}
        if not isinstance(assist_data, dict):
            assist_data = {}
    
        provider_event_id = self._to_int(
            data.get("id")
        )
    
        provider_event_key = self._build_event_key(data)
    
        if not provider_event_key:
            return None
    
        team = self._get_team(
            self._to_int(
                team_data.get("id")
            )
        )
    
        player = self._get_player(
            self._to_int(
                player_data.get("id")
            )
        )
    
        assist_player = self._get_player(
            self._to_int(
                assist_data.get("id")
            )
        )
    
        event_type = (
            self._clean_string(data.get("type")) or ""
        ).lower()
    
        detail = self._clean_string(
            data.get("detail")
        )
    
        comments = self._clean_string(
            data.get("comments")
        )
    
        minute = self._to_int(
            time_data.get("elapsed")
        )
    
        extra = self._to_int(
            time_data.get("extra")
        )
    
        defaults = {
            "provider_id": provider_event_id,
            "team": team,
            "event_type": event_type,
            "detail": detail,
            "minute": minute,
            "extra_minute": extra,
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

    def get_match_lineups_local(
        self,
        match_id: int,
    ):
        """
        Return match lineups from PostgreSQL only.
        """

        return list(
            MatchLineup.objects
            .filter(
                match_id=match_id
            )
            .select_related(
                "match",
                "team",
            )
            .order_by(
                "team_id",
                "id",
            )
        )

    @transaction.atomic
    def sync_match_lineups_data(
        self,
        match_id: int,
        rows: list[dict[str, Any]],
    ):
        """
        Synchronize already-fetched lineup data.

        IMPORTANT:
        This method NEVER calls API-Football.
        """

        match = (
            Match.objects
            .filter(id=match_id)
            .first()
        )

        if not match:
            return []

        if not isinstance(
            rows,
            list,
        ):
            return []

        lineups = []

        for row in rows:

            if not isinstance(
                row,
                dict,
            ):
                continue

            lineup = self._sync_lineup(
                match=match,
                data=row,
            )

            if lineup:
                lineups.append(
                    lineup
                )

        return lineups

    @transaction.atomic
    def _sync_lineup(
        self,
        *,
        match: Match,
        data: dict[str, Any],
    ) -> MatchLineup | None:
        """
        Synchronize one team's lineup.
        """

        team_data = (
            data.get("team")
            or {}
        )

        if not isinstance(
            team_data,
            dict,
        ):
            team_data = {}

        team_provider_id = self._to_int(
            team_data.get("id")
        )

        team = self._get_team(
            team_provider_id
        )

        if not team:
            return None

        formation = self._clean_string(
            data.get("formation")
        )

        coach_data = (
            data.get("coach")
            or {}
        )

        if not isinstance(
            coach_data,
            dict,
        ):
            coach_data = {}

        coach_name = self._clean_string(
            coach_data.get("name")
        )

        lineup, _ = (
            MatchLineup.objects.update_or_create(
                match=match,
                team=team,
                defaults={
                    "formation": formation,
                    "coach_name": coach_name,
                    "provider_data": data,
                },
            )
        )
  
        start_xi = (
            data.get("startXI")
            or []
        )

        if isinstance(
            start_xi,
            list,
        ):

            for item in start_xi:

                if not isinstance(
                    item,
                    dict,
                ):
                    continue

                self._sync_lineup_player(
                    lineup=lineup,
                    data=item,
                    is_starting=True,
                )

        substitutes = (
            data.get("substitutes")
            or []
        )

        if isinstance(
            substitutes,
            list,
        ):

            for item in substitutes:

                if not isinstance(
                    item,
                    dict,
                ):
                    continue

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
    
        provider_player_id = self._to_int(
            player_data.get("id")
        )
    
        if not provider_player_id:
            return None
    
        name = self._clean_string(
            player_data.get("name")
        )
    
        number = self._to_int(
            player_data.get("number")
        )
    
        position = self._clean_string(
            player_data.get("pos")
        )
    
        defaults = {
            "name": name,
            "number": number,
            "position": position,
            "provider_data": player_data,
        }
    
        player, _ = Player.objects.update_or_create(
            provider_id=provider_player_id,
            defaults=defaults,
        )
    
        return player

    @transaction.atomic
    def _sync_lineup_player(
        self,
        *,
        lineup: MatchLineup,
        data: dict[str, Any],
        is_starting: bool,
    ) -> MatchLineupPlayer | None:
        """
        Synchronize one player in a match lineup.
        """
    
        player_data = data.get("player") or {}
    
        if not isinstance(player_data, dict):
            player_data = {}
    
        provider_player_id = self._to_int(
            player_data.get("id")
        )
    
        if not provider_player_id:
            return None
    
        player = self._get_or_create_lineup_player(
            player_data
        )
    
        if not player:
            return None
    
        position = (
            self._clean_string(
                player_data.get("pos")
            )
            or self._clean_string(
                player_data.get("position")
            )
            or "UNK"
        )
    
        number = self._to_int(
            player_data.get("number")
        )
    
        grid = self._clean_string(
            player_data.get("grid")
        )
    
        defaults = {
            "player": player,
            "number": number,
            "position": position,
            "grid_position": grid,
            "starter": is_starting,
            "substitute": not is_starting,
            "provider_data": data,
        }
    
        lineup_player, _ = (
            MatchLineupPlayer.objects.update_or_create(
                lineup=lineup,
                player_provider_id=provider_player_id,
                defaults=defaults,
            )
        )
    
        return lineup_player

    @transaction.atomic
    def _sync_statistics(
        self,
        *,
        match: Match,
        data: dict[str, Any],
    ):
        if not data:
          return None
    
        statistics = data.get("response", [])
  
        if not statistics:
            return None
    
        synced = []
    
        for item in statistics:
            if not item:
                continue
    
            team_data = item.get("team") or {}
            team_provider_id = self._to_int(team_data.get("id"))
    
            if not team_provider_id:
                continue
    
            team = Team.objects.filter(
                provider_id=team_provider_id
            ).first()
    
            if not team:
                continue
    
            raw_stats = item.get("statistics") or []
    
            stats = {}
    
            for stat in raw_stats:
                if not stat:
                    continue
    
                name = self._normalize_stat_name(
                    stat.get("type")
                )
    
                value = stat.get("value")
    
                if not name:
                    continue
    
                stats[name] = self._normalize_stat_value(value)
    
            defaults = {
                # Shooting
                "shots_total": self._to_int(
                    stats.get("total_shots")
                ),
                "shots_on_target": self._to_int(
                    stats.get("shots_on_goal")
                ),
                "shots_off_target": self._to_int(
                    stats.get("shots_off_goal")
                ),
                "shots_blocked": self._to_int(
                    stats.get("blocked_shots")
                ),
                "shots_inside_box": self._to_int(
                    stats.get("shots_insidebox")
                ),
                "shots_outside_box": self._to_int(
                    stats.get("shots_outsidebox")
                ),
    
                # Chances
                "big_chances": self._to_int(
                    stats.get("big_chances")
                ),
                "big_chances_missed": self._to_int(
                    stats.get("big_chances_missed")
                ),
    
                # Passing
                "passes_total": self._to_int(
                    stats.get("total_passes")
                ),
                "passes_accurate": self._to_int(
                    stats.get("passes_accurate")
                ),
                "pass_accuracy": self._to_decimal(
                    stats.get("passes_pct")
                ),
    
                # Possession
                "possession": self._to_decimal(
                    stats.get("ball_possession")
                ),
    
                # Passing / attacking
                "key_passes": self._to_int(
                    stats.get("key_passes")
                ),
                "crosses": self._to_int(
                    stats.get("crosses")
                ),
                "crosses_accurate": self._to_int(
                    stats.get("crosses_accurate")
                ),
    
                # Defending
                "tackles": self._to_int(
                    stats.get("tackles")
                ),
                "interceptions": self._to_int(
                    stats.get("interceptions")
                ),
                "clearances": self._to_int(
                    stats.get("total_clearance")
                ),
    
                # Match discipline
                "fouls": self._to_int(
                    stats.get("fouls")
                ),
                "yellow_cards": self._to_int(
                    stats.get("yellow_cards")
                ),
                "red_cards": self._to_int(
                    stats.get("red_cards")
                ),
    
                # Other
                "offsides": self._to_int(
                    stats.get("offsides")
                ),
                "corners": self._to_int(
                    stats.get("corner_kicks")
                ),
                "free_kicks": self._to_int(
                    stats.get("free_kicks")
                ),
    
                # Goalkeeping
                "goalkeeper_saves": self._to_int(
                    stats.get("goalkeeper_saves")
                ),
    
                # Goals / penalties
                "goals_conceded": self._to_int(
                    stats.get("goals_conceded")
                ),
                "penalties": self._to_int(
                    stats.get("penalty_kicks")
                ),
                "penalties_scored": self._to_int(
                    stats.get("penalties_scored")
                ),
    
                # Expected goals
                "expected_goals": self._to_decimal(
                    stats.get("expected_goals")
                ),
    
                "provider_data": item,
                "last_provider_sync": timezone.now(),
            }
    
            defaults = {
                key: value
                for key, value in defaults.items()
                if value is not None
            }
    
            stat_obj, _ = MatchTeamStatistics.objects.update_or_create(
                match=match,
                team=team,
                defaults=defaults,
            )
    
            synced.append(stat_obj)
    
        return synced

    @staticmethod
    def _get_or_create_team(data):
        provider_id = MatchService._to_int(
            data.get("id")
        )
    
        if not provider_id:
            return None
    
        team, _ = Team.objects.update_or_create(
            provider_id=provider_id,
            defaults={
                "name": MatchService._clean_string(
                    data.get("name")
                ) or f"Team {provider_id}",
    
                "logo_url": data.get("logo"),
    
                "provider_data": data,
    
                "is_active": True,
            },
        )
    
        return team
  
    @staticmethod
    def _get_team(
        provider_id: int | None,
    ) -> Team | None:

        if not provider_id:
            return None

        return Team.objects.filter(
            provider_id=provider_id
        ).first()

    @staticmethod
    def _get_player(
        provider_id: int | None,
    ):

        if not provider_id:
            return None

        from sports.models import Player

        return Player.objects.filter(
            provider_id=provider_id
        ).first()

    @staticmethod
    def _map_match_status(
        status_short: str | None,
    ) -> str:
        mapping = {
            "TBD": Match.Status.TBD,
            "NS": Match.Status.NOT_STARTED,
    
            "1H": Match.Status.FIRST_HALF,
            "HT": Match.Status.HALF_TIME,
            "2H": Match.Status.SECOND_HALF,
    
            "ET": Match.Status.EXTRA_TIME,
            "BT": Match.Status.BREAK,
            "P": Match.Status.PENALTY,
    
            "FT": Match.Status.FINISHED,
            "AET": Match.Status.FINISHED,
            "PEN": Match.Status.FINISHED,
    
            "PST": Match.Status.POSTPONED,
            "SUSP": Match.Status.SUSPENDED,
            "CANC": Match.Status.CANCELLED,
            "ABD": Match.Status.ABANDONED,
        }
    
        return mapping.get(
            status_short,
            Match.Status.TBD,
        )

    @staticmethod
    def _competition_season_provider_id(
        competition_id: int,
        season: int,
    ) -> int:
        """
        Build a deterministic local provider ID for a
        competition/season combination.
        """
    
        return int(
            f"{competition_id}{season}"
        )

    @staticmethod
    def _detect_match_type(
        league_data: dict[str, Any],
    ) -> str:
    
        round_name = (
            str(
                league_data.get("round") or ""
            )
            .lower()
        )
    
        if "final" in round_name:
            return Match.MatchType.FINAL
    
        if "semi" in round_name:
            return Match.MatchType.SEMI_FINAL
    
        if "play" in round_name:
            return Match.MatchType.PLAYOFF
    
        if "friendly" in round_name:
            return Match.MatchType.FRIENDLY
    
        return Match.MatchType.REGULAR

    @staticmethod
    def _extract_rows(
        response: ProviderResponse,
    ) -> list[dict[str, Any]]:
        """
        Normalize provider responses.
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

            if data.get(
                "events"
            ):
                return [
                    {
                        "events": data[
                            "events"
                        ]
                    }
                ]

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
    def _build_event_key(
        data: dict[str, Any],
    ) -> str | None:
        """
        Some providers don't expose a stable event ID.

        We therefore build a deterministic key from the
        important event attributes.
        """

        provider_id = data.get(
            "id"
        )

        if provider_id is not None:
            return str(
                provider_id
            )

        time_data = (
            data.get("time")
            or {}
        )

        team_data = (
            data.get("team")
            or {}
        )

        player_data = (
            data.get("player")
            or {}
        )

        return "|".join(
            [
                str(
                    time_data.get(
                        "elapsed",
                        ""
                    )
                ),
                str(
                    time_data.get(
                        "extra",
                        ""
                    )
                ),
                str(
                    team_data.get(
                        "id",
                        ""
                    )
                ),
                str(
                    player_data.get(
                        "id",
                        ""
                    )
                ),
                str(
                    data.get(
                        "type",
                        ""
                    )
                ),
                str(
                    data.get(
                        "detail",
                        ""
                    )
                ),
            ]
        )

    @staticmethod
    def _to_decimal(value):
        if value is None:
            return None
    
        if isinstance(value, str):
            value = value.strip()
    
            if not value:
                return None
    
            value = value.replace("%", "")
            value = value.replace(",", "")
    
        try:
            return Decimal(str(value))
        except (TypeError, ValueError, InvalidOperation):
            return None
  
    @staticmethod
    def _normalize_stat_name(name):
        if not name:
            return ""
    
        name = str(name).strip().lower()
    
        replacements = {
            "shots on goal": "shots_on_goal",
            "shots off goal": "shots_off_goal",
            "total shots": "total_shots",
            "blocked shots": "blocked_shots",
            "shots insidebox": "shots_insidebox",
            "shots inside box": "shots_insidebox",
            "shots outsidebox": "shots_outsidebox",
            "shots outside box": "shots_outsidebox",
    
            "big chances": "big_chances",
            "big chances missed": "big_chances_missed",
    
            "total passes": "total_passes",
            "passes accurate": "passes_accurate",
            "passes %": "passes_pct",
            "passes percentage": "passes_pct",
    
            "ball possession": "ball_possession",
    
            "key passes": "key_passes",
            "crosses": "crosses",
            "crosses accurate": "crosses_accurate",
    
            "tackles": "tackles",
            "interceptions": "interceptions",
            "total clearance": "total_clearance",
            "clearances": "total_clearance",
    
            "fouls": "fouls",
            "yellow cards": "yellow_cards",
            "red cards": "red_cards",
    
            "offsides": "offsides",
            "corner kicks": "corner_kicks",
            "free kicks": "free_kicks",
    
            "goalkeeper saves": "goalkeeper_saves",
    
            "goals conceded": "goals_conceded",
    
            "penalty kicks": "penalty_kicks",
            "penalties scored": "penalties_scored",
    
            "expected goals": "expected_goals",
            "expected goals (xg)": "expected_goals",
        }
    
        return replacements.get(
            name,
            name.replace(" ", "_").replace("%", "pct")
        )

    @staticmethod
    def _normalize_stat_value(
        value: Any,
    ) -> Any:

        if value is None:
            return None

        if isinstance(
            value,
            (int, float),
        ):
            return value

        value = str(
            value
        ).strip()

        if value.endswith("%"):
            return value

        try:
            return int(value)
        except ValueError:
            pass

        try:
            return float(value)
        except ValueError:
            return value

    @staticmethod
    def _clean_string(
        value: Any,
    ) -> str | None:

        if value is None:
            return None

        value = str(
            value
        ).strip()

        return value or None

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

    @staticmethod
    def _format_date(
        value: str | date,
    ) -> str:

        if isinstance(
            value,
            date,
        ):
            return value.isoformat()

        return str(
            value
        )

    @staticmethod
    def _parse_datetime(
        value: Any,
    ) -> datetime | None:

        if not value:
            return None

        if isinstance(
            value,
            datetime,
        ):
            if timezone.is_naive(
                value
            ):
                return timezone.make_aware(
                    value
                )

            return value

        value = str(
            value
        ).strip()

        try:
            parsed = datetime.fromisoformat(
                value.replace(
                    "Z",
                    "+00:00",
                )
            )

            if timezone.is_naive(
                parsed
            ):
                parsed = timezone.make_aware(
                    parsed
                )

            return parsed

        except ValueError:
            return None

def sync_matches(
    **kwargs,
) -> list[Match]:
    """
    Synchronize matches.

    Example:

        sync_matches(
            date_value="2026-08-16"
        )
    """

    service = MatchService()

    return service.sync_matches(
        **kwargs
    )


def sync_match(
    match_id: int,
) -> Match | None:
    """
    Synchronize one match.
    """

    service = MatchService()

    return service.sync_match(
        match_id
    )


def sync_match_events(
    match_id: int,
) -> list[MatchEvent]:
    """
    Synchronize match events.
    """

    service = MatchService()

    return service.sync_match_events(
        match_id
    )


def sync_match_lineups(
    match_id: int,
) -> list[MatchLineup]:
    """
    Synchronize match lineups.
    """

    service = MatchService()

    return service.sync_match_lineups(
        match_id
    )


def sync_match_statistics(
    match_id: int,
) -> list[MatchTeamStatistics]:
    """
    Synchronize match statistics.
    """

    service = MatchService()

    return service.sync_match_statistics(
        match_id
    )