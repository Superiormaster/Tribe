from __future__ import annotations

from datetime import date
from typing import Any

from django.db import transaction
from django.utils import timezone

from sports.models import (
    Competition,
    CompetitionSeason,
    Match,
    Team,
    Country,
)

from .utils import MatchUtilsMixin


class MatchFixturesMixin(MatchUtilsMixin):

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

    @staticmethod
    def _get_or_create_team(data):
        provider_id = MatchUtilsMixin._to_int(
            data.get("id")
        )

        if not provider_id:
            return None

        team, _ = Team.objects.update_or_create(
            provider_id=provider_id,
            defaults={
                "name": MatchUtilsMixin._clean_string(
                    data.get("name")
                ) or f"Team {provider_id}",

                "logo_url": data.get("logo"),

                "provider_data": data,

                "is_active": True,
            },
        )

        return team