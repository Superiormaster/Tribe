from __future__ import annotations

from typing import Any

from django.db import transaction
from django.conf import settings
from django.utils import timezone

from sports.models import (
    Competition,
    CompetitionSeason,
    Country,
)

from sports.services.provider import (
    BaseSportsProvider,
    ProviderResponse,
    get_sports_provider,
)
import logging

logger = logging.getLogger(__name__)


class CompetitionServiceError(Exception):
    """Base exception for competition service errors."""


class CompetitionService:
    """
    Handles competition synchronization between the external
    sports provider and Tribe's PostgreSQL database.
    """

    def __init__(
        self,
        provider: BaseSportsProvider | None = None,
    ):
        self.provider = provider or get_sports_provider()

    def sync_competitions(
        self,
        *,
        country: str | None = None,
        search: str | None = None,
        competition_id: int | None = None,
    ) -> list[Competition]:
        """
        Fetch competitions from the provider and synchronize
        them into PostgreSQL.

        Examples:

            service.sync_competitions()

            service.sync_competitions(
                country="England"
            )

            service.sync_competitions(
                search="Premier League"
            )
        """

        params: dict[str, Any] = {}

        if country:
            params["country"] = country

        if search:
            params["search"] = search

        if competition_id:
            params["id"] = competition_id

        response = self.provider.get_competitions(
            **params
        )

        rows = self._extract_rows(response)

        competitions: list[Competition] = []

        for row in rows:
            competition = self._sync_competition(row)

            if competition:
                competitions.append(competition)

        return competitions

    def sync_competition(
        self,
        competition_id: int,
        *,
        country: str | None = None,
        season: int | None = None,
    ) -> Competition | None:
        """
        Synchronize one competition.

        Example:

            Premier League
            Champions League
            La Liga
        """

        params: dict[str, Any] = {}

        if country:
            params["country"] = country

        if season:
            params["season"] = season

        response = self.provider.get_competition(
            competition_id,
            **params,
        )

        rows = self._extract_rows(response)

        if not rows:
            return None

        return self._sync_competition(
            rows[0]
        )

    def sync_competition_season(
        self,
        competition_id: int,
        season_year: int,
    ) -> CompetitionSeason | None:
        """
        Synchronize a specific competition season.

        This is useful when importing:
            Premier League 2025/26
            Premier League 2026/27
        """

        response = self.provider.get_competition(
            competition_id,
            season=season_year,
        )

        rows = self._extract_rows(response)

        if not rows:
            return None

        competition = self._sync_competition(
            rows[0]
        )

        if not competition:
            return None

        return self._sync_season(
            competition=competition,
            data=rows[0],
            season_year=season_year,
        )

    def sync_competition_catalog_page(
        self,
        *,
        page: int = 1,
        current: bool = True,
    ):
        """
        Synchronize one page of the API-Football competition catalog.
    
        The provider controls page size.
        We deliberately process one page per task execution
        to protect the daily API quota.
        """
    
        params = {
            "page": page,
        }
    
        if current:
            params["current"] = "true"
    
        response = self.provider.get_competitions(
            **params
        )
    
        data = response.data
    
        if not isinstance(data, dict):
            return {
                "page": page,
                "total_pages": 0,
                "synced": 0,
            }
    
        rows = data.get("response")
    
        if not isinstance(rows, list):
            rows = []
    
        synced = 0
    
        for row in rows:
    
            if not isinstance(row, dict):
                continue
    
            try:
                competition = self._sync_competition(
                    row
                )
    
                if competition:
                    synced += 1
    
            except Exception:
                logger.exception(
                    "Failed to synchronize competition catalog row",
                    extra={
                        "page": page,
                        "provider_competition": row.get("league", row).get("id")
                        if isinstance(row.get("league", row), dict)
                        else None,
                    },
                )
                continue
    
        paging = data.get("paging") or {}
    
        total_pages = paging.get("total")
    
        try:
            total_pages = int(total_pages or 0)
        except (TypeError, ValueError):
            total_pages = 0
    
        try:
            current_page = int(
                paging.get("current", page)
            )
        except (TypeError, ValueError):
            current_page = page
    
        return {
            "page": current_page,
            "total_pages": total_pages,
            "synced": synced,
            "has_next": (
                total_pages > 0
                and current_page < total_pages
            ),
            "next_page": (
                current_page + 1
                if total_pages > current_page
                else None
            ),
        }

    @transaction.atomic
    def _sync_competition(
        self,
        data: dict[str, Any],
    ) -> Competition | None:
        """
        Convert provider competition data into our internal
        Competition model and synchronize its seasons.
        """
    
        competition_data = (
            data.get("league")
            or data.get("competition")
            or data
        )
    
        if not isinstance(competition_data, dict):
            return None
    
        provider_id = self._to_int(
            competition_data.get("id")
        )
    
        if not provider_id:
            return None
    
        name = self._clean_string(
            competition_data.get("name")
        )
    
        if not name:
            return None
    
        # Country is alongside "league" in API-Football responses.
        country_data = data.get("country")
    
        if not isinstance(country_data, dict):
            country_data = {}
    
        country = self._sync_country(
            country_data
        )
    
        short_name = (
            self._clean_string(
                competition_data.get("code")
            )
            or name
        )
    
        popular_competitions = set(
            getattr(
                settings,
                "SPORTS_POPULAR_COMPETITIONS",
                [],
            )
        )
  
        is_popular = provider_id in popular_competitions
    
        is_active = bool(
            competition_data.get(
                "is_active",
                True,
            )
        )
    
        defaults = {
            "name": name,
            "type": self._clean_string(
                competition_data.get("type")
            ),
            "short_name": short_name,
            "is_popular": is_popular,
            "is_active": is_active,
            "logo_url": self._clean_string(
                competition_data.get("logo")
            ),
            "provider_data": data,
        }
        
        if country:
            defaults["country"] = country
    
        competition, _ = (
            Competition.objects.update_or_create(
                provider_id=provider_id,
                defaults=defaults,
            )
        )
    
        # Only assign a country when the competition has none.
        if not competition.country_id and country:
            competition.country = country
        
            competition.save(
                update_fields=[
                    "country",
                    "updated_at",
                ]
            )
  
        seasons = data.get("seasons") or []
    
        if isinstance(seasons, list):
            for season_data in seasons:
    
                if not isinstance(
                    season_data,
                    dict,
                ):
                    continue
    
                season_year = self._to_int(
                    season_data.get("year")
                )
    
                if not season_year:
                    continue
    
                self._sync_season(
                    competition=competition,
                    data=season_data,
                    season_year=season_year,
                )
    
        return competition

    def _sync_country(
        self,
        data: dict[str, Any] | None,
    ) -> Country | None:
        if not isinstance(data, dict):
            return None
    
        name = self._clean_string(data.get("name"))
        code = self._clean_string(data.get("code"))
        flag_url = self._clean_string(data.get("flag"))
    
        if not name:
            return None
    
        provider_id = self._to_int(data.get("id"))
    
        defaults = {
            "name": name,
            "code": code,
            "flag_url": flag_url,
        }
    
        if provider_id:
            country, _ = Country.objects.update_or_create(
                provider_id=provider_id,
                defaults=defaults,
            )
        else:
            country, _ = Country.objects.update_or_create(
                name=name,
                defaults=defaults,
            )
    
        return country

    def sync_countries(self):
        """
        Synchronize the provider's country catalog.
    
        This is a controlled provider synchronization.
        """
    
        response = self.provider.get_countries()
    
        rows = self._extract_rows(response)
    
        countries = []
    
        for row in rows:
            if not isinstance(row, dict):
                continue
    
            country_name = row.get("name")
    
            if not country_name:
                continue
    
            country = self._sync_country(
                row
            )
    
            if country:
                countries.append(country)
    
        return countries

    def _sync_season(
        self,
        *,
        competition: Competition,
        data: dict[str, Any],
        season_year: int,
    ) -> CompetitionSeason:
        """
        Create/update one competition season.
        """
    
        start_date = self._parse_date(
            data.get("start")
        )
    
        end_date = self._parse_date(
            data.get("end")
        )
    
        is_current = bool(
            data.get("current", False)
        )
    
        defaults = {
            "provider_id": season_year,
            "name": f"{competition.name} {season_year}",
            "start_date": start_date,
            "end_date": end_date,
            "is_current": is_current,
            "provider_data": data,
        }
    
        season, _ = (
            CompetitionSeason.objects.update_or_create(
                competition=competition,
                season=season_year,
                defaults=defaults,
            )
        )
    
        return season

    @staticmethod
    def _extract_rows(
        response: ProviderResponse,
    ) -> list[dict[str, Any]]:
        """
        Convert the provider response into a consistent list.

        API-Football normally returns:

            {
                "response": [...]
            }

        Keeping this logic here means the rest of Tribe does
        not need to know the provider's response format.
        """

        data = response.data

        if isinstance(data, dict):

            rows = data.get("response")

            if isinstance(rows, list):
                return [
                    row
                    for row in rows
                    if isinstance(row, dict)
                ]

            # Some providers may return data directly.
            if isinstance(data.get("data"), list):
                return [
                    row
                    for row in data["data"]
                    if isinstance(row, dict)
                ]

            # Single object response.
            if data.get("league") or data.get(
                "competition"
            ):
                return [data]

        if isinstance(data, list):

            return [
                row
                for row in data
                if isinstance(row, dict)
            ]

        return []

    def sync_competition_from_fixture(
        self,
        league: dict[str, Any],
    ) -> Competition | None:
        """
        Create or retrieve a competition using fixture data.
    
        Fixture responses contain country as a string,
        unlike competition catalog responses.
        """
    
        if not isinstance(league, dict):
            return None
    
        provider_id = self._to_int(
            league.get("id")
        )
    
        if not provider_id:
            return None
    
        name = self._clean_string(
            league.get("name")
        ) or f"Competition {provider_id}"
    
        country_name = self._clean_string(
            league.get("country")
        )
    
        country = None
    
        if country_name:
            country, _ = Country.objects.get_or_create(
                name=country_name,
                defaults={
                    "flag_url": self._clean_string(
                        league.get("flag")
                    ),
                },
            )
    
            if not country.flag_url:
                flag_url = self._clean_string(
                    league.get("flag")
                )
    
                if flag_url:
                    country.flag_url = flag_url
                    country.save(
                        update_fields=[
                            "flag_url",
                            "updated_at",
                        ]
                    )
    
        competition, created = (
            Competition.objects.get_or_create(
                provider_id=provider_id,
                defaults={
                    "name": name,
                    "short_name": (
                        self._clean_string(
                            league.get("code")
                        ) or name
                    ),
                    "type": self._clean_string(
                        league.get("type")
                    ),
                    "logo_url": self._clean_string(
                        league.get("logo")
                    ),
                    "country": country,
                    "provider_data": league,
                    "is_active": True,
                },
            )
        )
    
        if not created:
            update_fields = []
    
            if not competition.country_id and country:
                competition.country = country
                update_fields.append("country")
    
            if not competition.logo_url:
                logo = self._clean_string(
                    league.get("logo")
                )
    
                if logo:
                    competition.logo_url = logo
                    update_fields.append("logo_url")
    
            if not competition.short_name:
                short_name = (
                    self._clean_string(
                        league.get("code")
                    ) or name
                )
    
                competition.short_name = short_name
                update_fields.append("short_name")
    
            if update_fields:
                update_fields.append("updated_at")
    
                competition.save(
                    update_fields=update_fields
                )
    
        return competition

    @staticmethod
    def _clean_string(
        value: Any,
    ) -> str | None:

        if value is None:
            return None

        value = str(value).strip()

        return value or None

    @staticmethod
    def _to_int(
        value: Any,
    ) -> int | None:

        if value is None:
            return None

        try:
            return int(value)
        except (
            TypeError,
            ValueError,
        ):
            return None

    @staticmethod
    def _parse_date(
        value: Any,
    ):
        """
        Convert provider date strings into Python dates.
        """

        if not value:
            return None

        from datetime import date

        if isinstance(value, date):
            return value

        value = str(value).strip()

        try:
            return date.fromisoformat(
                value[:10]
            )
        except ValueError:
            return None

def sync_competitions(
    **kwargs,
) -> list[Competition]:
    """
    Convenience wrapper.

    Usage:

        from sports.services.competitions import (
            sync_competitions
        )

        competitions = sync_competitions()
    """

    service = CompetitionService()

    return service.sync_competitions(
        **kwargs
    )


def sync_competition(
    competition_id: int,
    **kwargs,
) -> Competition | None:
    """
    Convenience wrapper for one competition.
    """

    service = CompetitionService()

    return service.sync_competition(
        competition_id,
        **kwargs,
    )

def sync_competition_season(
    competition_id: int,
    season_year: int,
) -> CompetitionSeason | None:
    """
    Convenience wrapper for synchronizing one competition season.

    Example:
        sync_competition_season(39, 2024)
    """
    service = CompetitionService()

    return service.sync_competition_season(
        competition_id,
        season_year,
    )