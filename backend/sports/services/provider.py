from __future__ import annotations

import time
from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Any
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

import requests
from django.conf import settings
from sports.services.cache import SportsCache
from sports.services.provider_quota import (
    SportsProviderQuotaService,
)

class SportsProviderError(Exception):
    """Base exception for sports provider errors."""


class SportsProviderConfigurationError(SportsProviderError):
    """Raised when the provider is not configured correctly."""


class SportsProviderRequestError(SportsProviderError):
    """Raised when the provider request fails."""


class SportsProviderResponseError(SportsProviderError):
    """Raised when the provider returns an unexpected response."""

@dataclass
class ProviderResponse:
    """
    Standardized response returned by a sports provider.
    """

    data: Any
    status_code: int
    endpoint: str
    params: dict[str, Any]

    # Daily API quota
    requests_remaining: int | None = None
    requests_limit: int | None = None

    # Per-minute quota
    rate_limit_remaining: int | None = None
    rate_limit_limit: int | None = None

    @property
    def success(self) -> bool:
        return 200 <= self.status_code < 300

class BaseSportsProvider(ABC):
    """
    Interface every sports provider must implement.

    This allows Tribe to switch providers later without
    rewriting the entire sports backend.
    """

    name: str = "base"

    @abstractmethod
    def get_competitions(self, **params) -> ProviderResponse:
        pass

    @abstractmethod
    def get_competition(self, competition_id: int, **params) -> ProviderResponse:
        pass

    @abstractmethod
    def get_teams(self, **params) -> ProviderResponse:
        pass

    @abstractmethod
    def get_team(self, team_id: int, **params) -> ProviderResponse:
        pass

    @abstractmethod
    def get_players(self, **params) -> ProviderResponse:
        pass

    @abstractmethod
    def get_player(self, player_id: int, **params) -> ProviderResponse:
        pass

    @abstractmethod
    def get_matches(self, **params) -> ProviderResponse:
        pass
  
    @abstractmethod
    def get_countries(self, **params) -> ProviderResponse:
        pass

    @abstractmethod
    def get_match(self, match_id: int, **params) -> ProviderResponse:
        pass

    @abstractmethod
    def get_match_events(self, match_id: int, **params) -> ProviderResponse:
        pass

    @abstractmethod
    def get_match_lineups(self, match_id: int, **params) -> ProviderResponse:
        pass

    @abstractmethod
    def get_match_statistics(self, match_id: int, **params) -> ProviderResponse:
        pass

    @abstractmethod
    def get_standings(self, **params) -> ProviderResponse:
        pass
  
    @abstractmethod
    def get_top_scorers(self, **params) -> ProviderResponse:
        pass

    @abstractmethod
    def get_top_assists(self, **params) -> ProviderResponse:
        pass

class HTTPBasedSportsProvider(BaseSportsProvider):
    """
    Generic HTTP implementation.

    Provider-specific classes can inherit from this class and
    only define their API endpoints/headers.
    """

    name = "http"

    base_url: str = ""
    timeout: int = 30

    def __init__(
        self,
        api_key: str | None = None,
        base_url: str | None = None,
        timeout: int | None = None,
    ):
        self.api_key = api_key
    
        self.base_url = (
            base_url.rstrip("/")
            if base_url
            else self.base_url.rstrip("/")
        )
    
        if timeout is not None:
            self.timeout = timeout
    
        self.session = requests.Session()

        # Retry temporary provider/network failures.
        retry_strategy = Retry(
            total=3,
            connect=3,
            read=2,
            status=3,
            backoff_factor=1,
            status_forcelist=[
                429,
                500,
                502,
                503,
                504,
            ],
            allowed_methods=frozenset(["GET"]),
            respect_retry_after_header=True,
            raise_on_status=False,
        )
  
        adapter = HTTPAdapter(
            max_retries=retry_strategy,
        )
  
        self.session.mount(
            "https://",
            adapter,
        )

        self.session.mount(
            "http://",
            adapter,
        )
  
        self.session.headers.update(
            {
                "Accept": "application/json",
                "User-Agent": "TribeSports/1.0",
            }
        )
    
        # API quota state
        self.requests_remaining = None
        self.requests_limit = None
    
        self.rate_limit_remaining = None
        self.rate_limit_limit = None

    def _request(
        self,
        endpoint: str,
        params: dict[str, Any] | None = None,
        method: str = "GET",
        priority="normal",
    ) -> ProviderResponse:
    
        if not self.base_url:
    
            raise SportsProviderConfigurationError(
                "Sports provider base URL is not configured."
            )
    
        if not hasattr(self, "gateway_url"):
    
            raise SportsProviderConfigurationError(
                "Sports gateway is not configured."
            )
    
        params = params or {}
    
        endpoint = (
            "/" + endpoint.lstrip("/")
        )
    
        max_attempts = 3
    
        for attempt in range(1, max_attempts + 1):
    
            reserved = (
                SportsProviderQuotaService
                .reserve_request(
                    self.name,
                    priority=priority,
                )
            )
    
            if not reserved:
    
                raise SportsProviderRequestError(
                    "Daily internal sports provider "
                    "quota has been reached."
                )
    
            try:
    
                response = self.session.post(
    
                    url=(
                        f"{self.gateway_url}"
                        "/v1/sports/request"
                    ),
    
                    headers={
                        "X-Sports-Gateway-Secret": (
                            self.gateway_secret
                        ),
                        "Accept": "application/json",
                    },
    
                    json={
                        "method": method,
                        "path": endpoint,
                        "params": params,
                    },
    
                    timeout=self.timeout,
                )
    
            except requests.Timeout as exc:
    
                raise SportsProviderRequestError(
                    f"Sports gateway timeout: {endpoint}"
                ) from exc
    
            except requests.RequestException as exc:
    
                raise SportsProviderRequestError(
                    f"Sports gateway request failed: {endpoint}"
                ) from exc
    
            try:
    
                gateway_data = response.json()
    
            except ValueError as exc:
    
                raise SportsProviderResponseError(
                    "Sports gateway returned invalid JSON."
                ) from exc
    
            if not isinstance(gateway_data, dict):
    
                raise SportsProviderResponseError(
                    "Sports gateway returned an unexpected response."
                )
    
            if not response.ok or not gateway_data.get("ok"):
    
                message = (
                    gateway_data.get("message")
                    or "Sports gateway request failed."
                )
    
                provider_status = gateway_data.get(
                    "http_status"
                )
    
                # Retry provider rate limits.
                if (
                    provider_status == 429
                    and attempt < max_attempts
                ):
    
                    retry_after = (
                        gateway_data.get("retry_after")
                        or 5
                    )
    
                    try:
                        retry_after = int(retry_after)
                    except (TypeError, ValueError):
                        retry_after = 5
    
                    retry_after = max(
                        1,
                        min(retry_after, 60),
                    )
    
                    time.sleep(retry_after)
    
                    continue
    
                raise SportsProviderRequestError(
                    f"Sports provider error on "
                    f"{endpoint}: {message}"
                )
    
            data = gateway_data.get("data")
    
            if not isinstance(data, dict):
    
                raise SportsProviderResponseError(
                    "API-Football returned an unexpected response."
                )
    
            provider_headers = (
                gateway_data.get("provider_headers")
                or {}
            )
    
            # Update the quota information using the
            # original API-Football response headers.
    
            self._update_rate_limits_from_headers(
                provider_headers
            )
    
            provider_status = gateway_data.get(
                "http_status",
                response.status_code,
            )
    
            print(
                "\n" + "=" * 70
            )
    
            print(
                "SPORTS PROVIDER REQUEST"
            )
    
            print(
                f"Provider: {self.name}"
            )
    
            print(
                f"Gateway endpoint: {endpoint}"
            )
    
            print(
                f"Parameters: {params}"
            )
    
            print(
                f"Provider HTTP Status: {provider_status}"
            )
    
            print(
                f"Quota Remaining: {self.requests_remaining}"
            )
    
            print(
                f"Quota Limit: {self.requests_limit}"
            )
    
            print(
                f"Minute Remaining: {self.rate_limit_remaining}"
            )
    
            print(
                f"Minute Limit: {self.rate_limit_limit}"
            )
    
            print(
                "=" * 70
            )
    
            return ProviderResponse(
    
                data=data,
    
                status_code=provider_status,
    
                endpoint=endpoint,
    
                params=params,
    
                requests_remaining=(
                    self.requests_remaining
                ),
    
                requests_limit=(
                    self.requests_limit
                ),
    
                rate_limit_remaining=(
                    self.rate_limit_remaining
                ),
    
                rate_limit_limit=(
                    self.rate_limit_limit
                ),
            )
    
        raise SportsProviderRequestError(
            f"Sports provider request failed: {endpoint}"
        )

    def _update_rate_limits_from_headers(
        self,
        headers: dict[str, Any],
    ) -> None:
    
        def get_integer(name):
    
            value = headers.get(name)
    
            try:
    
                return (
                    int(value)
                    if value is not None
                    else None
                )
    
            except (TypeError, ValueError):
    
                return None
    
        self.requests_remaining = get_integer(
            "x-ratelimit-requests-remaining"
        )
    
        self.requests_limit = get_integer(
            "x-ratelimit-requests-limit"
        )
    
        self.rate_limit_remaining = get_integer(
            "X-RateLimit-Remaining"
        )
    
        self.rate_limit_limit = get_integer(
            "X-RateLimit-Limit"
        )
    
        SportsProviderQuotaService.update_provider_quota(
            self.name,
    
            provider_remaining=(
                self.requests_remaining
            ),
    
            provider_limit=(
                self.requests_limit
            ),
        )
    
        SportsCache.set_provider_quota(
    
            remaining=self.requests_remaining,
    
            limit=self.requests_limit,
    
            minute_remaining=(
                self.rate_limit_remaining
            ),
    
            minute_limit=(
                self.rate_limit_limit
            ),
        )

    def can_make_request(
        self,
        priority: str = "normal",
    ) -> bool:
    
        if priority not in (
            "critical",
            "live",
            "essential",
            "normal",
            "low",
        ):
            return False
    
        if not SportsProviderQuotaService.can_request(
            self.name,
            priority=priority,
        ):
            return False
    
        minute_count = (
            SportsProviderQuotaService
            .get_provider_request_count(
                self.name
            )
        )
    
        minute_limit = (
            SportsProviderQuotaService
            .get_provider_per_minute_limit()
        )
    
        if minute_count >= minute_limit:
            return False
    
        quota = (
            SportsCache.get_provider_quota()
            or {}
        )
    
        provider_remaining = quota.get(
            "remaining"
        )
    
        if provider_remaining is None:
            return True
    
        reserve = (
            SportsProviderQuotaService
            .PRIORITY_RESERVES
            .get(
                priority,
                20,
            )
        )
    
        return provider_remaining > reserve

    @staticmethod
    def _build_error_message(
        endpoint: str,
        status_code: int,
        data: Any,
    ) -> str:

        if isinstance(data, dict):
            message = (
                data.get("message")
                or data.get("error")
                or data.get("errors")
            )

            if message:
                return (
                    f"Sports provider error "
                    f"{status_code} on {endpoint}: {message}"
                )

        return (
            f"Sports provider error "
            f"{status_code} on {endpoint}"
        )

    def get_competitions(self, **params) -> ProviderResponse:
        raise NotImplementedError

    def get_competition(
        self,
        competition_id: int,
        **params,
    ) -> ProviderResponse:
        raise NotImplementedError

    def get_countries(self, **params) -> ProviderResponse:
        raise NotImplementedError

    def get_teams(self, **params) -> ProviderResponse:
        raise NotImplementedError

    def get_team(
        self,
        team_id: int,
        **params,
    ) -> ProviderResponse:
        raise NotImplementedError

    def get_players(self, **params) -> ProviderResponse:
        raise NotImplementedError

    def get_player(
        self,
        player_id: int,
        **params,
    ) -> ProviderResponse:
        raise NotImplementedError

    def get_matches(self, **params) -> ProviderResponse:
        raise NotImplementedError

    def get_match(
        self,
        match_id: int,
        **params,
    ) -> ProviderResponse:
        raise NotImplementedError

    def get_match_events(
        self,
        match_id: int,
        **params,
    ) -> ProviderResponse:
        raise NotImplementedError

    def get_match_lineups(
        self,
        match_id: int,
        **params,
    ) -> ProviderResponse:
        raise NotImplementedError

    def get_match_statistics(
        self,
        match_id: int,
        **params,
    ) -> ProviderResponse:
        raise NotImplementedError

    def get_standings(self, **params) -> ProviderResponse:
        raise NotImplementedError

    def get_top_scorers(self, **params) -> ProviderResponse:
        raise NotImplementedError

    def get_top_assists(self, **params) -> ProviderResponse:
        raise NotImplementedError

class APIFootballProvider(HTTPBasedSportsProvider):

    name = "api-football"

    def __init__(
        self,
        api_key: str | None = None,
        base_url: str | None = None,
        timeout: int | None = None,
    ):

        super().__init__(
            api_key=None,
            base_url=base_url,
            timeout=timeout,
        )

        self.gateway_url = getattr(
            settings,
            "SPORTS_GATEWAY_URL",
            "",
        ).rstrip("/")

        self.gateway_secret = getattr(
            settings,
            "SPORTS_GATEWAY_SECRET",
            "",
        )

        if not self.gateway_url:

            raise SportsProviderConfigurationError(
                "SPORTS_GATEWAY_URL is not configured."
            )

        if not self.gateway_secret:

            raise SportsProviderConfigurationError(
                "SPORTS_GATEWAY_SECRET is not configured."
            )

    def get_competitions(self, **params) -> ProviderResponse:
      return self._request(
          "/leagues",
          params=params,
          priority="essential",
      )

    def get_competition(
        self,
        competition_id: int,
        **params,
    ) -> ProviderResponse:
    
        return self._request(
            "/leagues",
            params={
                "id": competition_id,
                **params,
            },
            priority="essential",
        )

    def get_countries(self, **params) -> ProviderResponse:
        return self._request(
            "/countries",
            params=params,
            priority="essential",
        )

    def get_teams(self, **params) -> ProviderResponse:
        return self._request(
            "/teams",
            params=params,
        )

    def get_team(
        self,
        team_id: int,
        **params,
    ) -> ProviderResponse:

        return self._request(
            "/teams",
            params={
                "id": team_id,
                **params,
            },
        )

    def get_players(self, **params) -> ProviderResponse:
        return self._request(
            "/players",
            params=params,
        )

    def get_player(
        self,
        player_id: int,
        **params,
    ) -> ProviderResponse:

        return self._request(
            "/players",
            params={
                "id": player_id,
                **params,
            },
        )

    def get_matches(self, **params) -> ProviderResponse:

      print("\n🔥 APIFOOTBALL get_matches()")
      print(f"Parameters: {params}")
  
      return self._request(
          "/fixtures",
          params=params,
      )

    def get_match(
        self,
        match_id: int,
        **params,
    ) -> ProviderResponse:

        return self._request(
            "/fixtures",
            params={
                "id": match_id,
                **params,
            },
        )

    def get_match_events(
        self,
        match_id: int,
        priority: str = "normal",
        **params,
    ) -> ProviderResponse:
    
        return self._request(
            "/fixtures/events",
            params={
                "fixture": match_id,
                **params,
            },
            priority=priority,
        )

    def get_match_lineups(
        self,
        match_id: int,
        priority: str = "normal",
        **params,
    ) -> ProviderResponse:
    
        return self._request(
            "/fixtures/lineups",
            params={
                "fixture": match_id,
                **params,
            },
            priority=priority,
        )

    def get_match_statistics(
        self,
        match_id: int,
        priority: str = "normal",
        **params,
    ) -> ProviderResponse:
    
        return self._request(
            "/fixtures/statistics",
            params={
                "fixture": match_id,
                **params,
            },
            priority=priority,
        )

    def get_standings(self, **params) -> ProviderResponse:
        return self._request(
            "/standings",
            params=params,
        )
  
    def get_top_scorers(self, **params) -> ProviderResponse:
        """
        Retrieve the top scorers for a competition and season.
    
        Required parameters:
            league: API-Football competition ID
            season: Season start year
        """
    
        return self._request(
            "/players/topscorers",
            params=params,
            priority="normal",
        )
  
    def get_top_assists(self, **params) -> ProviderResponse:
        """
        Retrieve the top assists providers for a competition and season.
    
        Required parameters:
            league: API-Football competition ID
            season: Season start year
        """
    
        return self._request(
            "/players/topassists",
            params=params,
            priority="normal",
        )
  
    def get_live_matches(self, **params) -> ProviderResponse:

        print("\n🔴 APIFOOTBALL get_live_matches()")
        print(f"Parameters: {params}")
    
        return self._request(
            "/fixtures",
            params={
                "live": "all",
                **params,
            },
            priority="live",
        )
  
    def get_live_match(
        self,
        match_id: int,
        priority: str = "live",
        **params,
    ) -> ProviderResponse:
    
        return self._request(
            "/fixtures",
            params={
                "id": match_id,
                **params,
            },
            priority=priority,
        )

    def get_matches_by_ids(
        self,
        match_ids: list[int],
        **params,
    ) -> ProviderResponse:
        """
        Retrieve up to 20 fixtures in one API request.
        """
    
        if not match_ids:
            return ProviderResponse(
                data={
                    "response": [],
                    "results": 0,
                },
                status_code=200,
                endpoint="/fixtures",
                params={},
            )
    
        if len(match_ids) > 20:
            raise ValueError(
                "API-Football supports a maximum of "
                "20 fixture IDs per request."
            )
    
        ids = "-".join(
            str(match_id)
            for match_id in match_ids
        )
    
        return self._request(
            "/fixtures",
            params={
                "ids": ids,
                **params,
            },
        )

def get_sports_provider() -> BaseSportsProvider:

    provider_name = getattr(
        settings,
        "SPORTS_PROVIDER",
        "api-football",
    )

    if provider_name == "api-football":

        return APIFootballProvider(

            base_url=getattr(
                settings,
                "API_FOOTBALL_BASE_URL",
                "https://v3.football.api-sports.io",
            ),

            timeout=getattr(
                settings,
                "SPORTS_PROVIDER_TIMEOUT",
                30,
            ),
        )

    raise SportsProviderConfigurationError(
        f"Unsupported sports provider: {provider_name}"
    )