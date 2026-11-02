from __future__ import annotations

from datetime import date
from typing import Any

from django.conf import settings
from django.utils import timezone

from sports.models import Match

from sports.services.cache import SportsCache
from sports.services.matches import MatchService
from sports.services.provider import (
    BaseSportsProvider,
    get_sports_provider,
)


class SportsChallengeServiceError(Exception):
    """Base exception for sports challenge service errors."""


class SportsChallengeService:
    """
    Provides football fixtures specifically for Tribe Challenges.

    Flow:

        Challenge
            ↓
        SportsChallengeService
            ↓
        MatchService
            ↓
        APIFootballProvider
            ↓
        API-Football

    The service does NOT create ChallengeEntry records
    and does NOT charge TRBC.

    Its responsibility is only to provide the matches
    available for football challenges.
    """

    def __init__(
        self,
        provider: BaseSportsProvider | None = None,
        match_service: MatchService | None = None,
    ):
        self.provider = provider or get_sports_provider()

        self.match_service = (
            match_service
            or MatchService(
                provider=self.provider
            )
        )

    # ========================================================
    # DATE CONFIGURATION
    # ========================================================

    def get_fixture_date(self) -> date:
        """
        Return the date Tribe Challenges should use.

        Testing:
            uses SPORTS_CHALLENGE_TEST_DATE

        Production:
            uses today's local date.
        """

        mode = getattr(
            settings,
            "SPORTS_CHALLENGE_MODE",
            "production",
        )

        if mode == "testing":

            configured_date = getattr(
                settings,
                "SPORTS_CHALLENGE_TEST_DATE",
                None,
            )

            if not configured_date:
                raise SportsChallengeServiceError(
                    "SPORTS_CHALLENGE_TEST_DATE "
                    "is required when "
                    "SPORTS_CHALLENGE_MODE='testing'."
                )

            parsed_date = self._parse_date(
                configured_date
            )

            if not parsed_date:
                raise SportsChallengeServiceError(
                    "SPORTS_CHALLENGE_TEST_DATE must "
                    "use YYYY-MM-DD format."
                )

            return parsed_date

        return timezone.localdate()

    # ========================================================
    # CHALLENGE MATCHES
    # ========================================================

    def get_matches(
        self,
        *,
        competition_id=None,
    ):
        fixture_date = self.get_fixture_date()
    
        queryset = (
            Match.objects
            .select_related(
                "home_team",
                "away_team",
                "competition",
                "season",
            )
            .filter(
                kickoff_at__date=fixture_date
            )
        )
    
        if competition_id is not None:
            queryset = queryset.filter(
                competition__provider_id=competition_id
            )
    
        return list(
            queryset.order_by("kickoff_at")
        )

    def get_match(self, match_id):
        return (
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

    # ========================================================
    # AVAILABLE MATCHES
    # ========================================================

    def get_available_matches(
        self,
        *,
        competition_id: int | None = None,
        force_refresh: bool = False,
    ) -> list[Match]:
        """
        Return matches that can be displayed by the
        football challenge UI.

        This method intentionally does not assume that
        a match must have a particular status.

        That is important during testing because your
        configured date may be historical.
        """

        return self.get_matches(
            competition_id=competition_id,
            force_refresh=force_refresh,
        )

    # ========================================================
    # CACHE / DATABASE
    # ========================================================

    def _get_cached_matches(
        self,
        *,
        fixture_date: date,
        competition_id: int | None,
    ) -> list[Match]:

        queryset = (
            Match.objects
            .select_related(
                "home_team",
                "away_team",
                "competition",
                "season",
            )
            .filter(
                scheduled_at__date=fixture_date
            )
        )

        if competition_id is not None:
            queryset = queryset.filter(
                competition__provider_id=(
                    competition_id
                )
            )

        return list(
            queryset.order_by(
                "scheduled_at"
            )
        )

    def _filter_matches(
        self,
        matches: list[Match],
        *,
        competition_id: int | None,
    ) -> list[Match]:

        if competition_id is None:
            return matches

        return [
            match
            for match in matches
            if (
                match.competition
                and match.competition.provider_id
                == competition_id
            )
        ]

    # ========================================================
    # HELPERS
    # ========================================================

    @staticmethod
    def _parse_date(
        value: Any,
    ) -> date | None:

        if isinstance(
            value,
            date,
        ):
            return value

        if not value:
            return None

        try:
            return date.fromisoformat(
                str(value).strip()
            )

        except ValueError:
            return None


def get_challenge_matches(
    *,
    competition_id: int | None = None,
    force_refresh: bool = False,
) -> list[Match]:
    """
    Convenience wrapper for football challenge fixtures.
    """

    service = SportsChallengeService()

    return service.get_matches(
        competition_id=competition_id,
        force_refresh=force_refresh,
    )


def get_challenge_match(
    match_id: int,
) -> Match | None:
    """
    Convenience wrapper for one challenge match.
    """

    service = SportsChallengeService()

    return service.get_match(
        match_id
    )