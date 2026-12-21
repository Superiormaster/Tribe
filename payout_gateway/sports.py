import json
import re

import requests


API_FOOTBALL_BASE_URL = (
    "https://v3.football.api-sports.io"
)

REQUEST_TIMEOUT = (15, 30)

MAX_RESPONSE_SIZE = 2 * 1024 * 1024


ALLOWED_ENDPOINTS = {
    "/leagues",
    "/countries",
    "/teams",
    "/players",
    "/fixtures",
    "/fixtures/events",
    "/fixtures/lineups",
    "/fixtures/statistics",
    "/standings",
    "/players/topscorers",
    "/players/topassists",
}


class SportsGatewayError(Exception):

    def __init__(
        self,
        message,
        *,
        http_status=None,
        provider_response=None,
    ):
        super().__init__(message)

        self.http_status = http_status

        self.provider_response = (
            provider_response or {}
        )


def validate_sports_request(method, path):

    method = str(method).upper()
    path = str(path)

    if method != "GET":
        raise SportsGatewayError(
            "Only GET requests are permitted."
        )

    if path not in ALLOWED_ENDPOINTS:
        raise SportsGatewayError(
            "Sports endpoint is not permitted."
        )

    return method, path


def request_api_football(
    method,
    path,
    *,
    params=None,
    api_key=None,
):

    method, path = validate_sports_request(
        method,
        path,
    )

    if not api_key:
        raise SportsGatewayError(
            "API-Football credentials are not configured."
        )

    params = params or {}

    if not isinstance(params, dict):
        raise SportsGatewayError(
            "Invalid query parameters."
        )

    response = None

    try:

        response = requests.request(
            method=method,

            url=(
                f"{API_FOOTBALL_BASE_URL}"
                f"{path}"
            ),

            headers={
                "x-apisports-key": api_key,
                "Accept": "application/json",
            },

            params=params,

            timeout=REQUEST_TIMEOUT,

            stream=True,
        )

        http_status = response.status_code

        raw = response.raw.read(
            MAX_RESPONSE_SIZE + 1,
            decode_content=True,
        )

        if len(raw) > MAX_RESPONSE_SIZE:

            raise SportsGatewayError(
                "API-Football response exceeded "
                "the permitted size.",
                http_status=http_status,
            )

        try:

            data = json.loads(
                raw.decode("utf-8")
            )

        except (
            ValueError,
            UnicodeDecodeError,
        ) as exc:

            raise SportsGatewayError(
                "API-Football returned invalid JSON.",
                http_status=http_status,
            ) from exc

        if not isinstance(data, dict):

            raise SportsGatewayError(
                "API-Football returned an unexpected response.",
                http_status=http_status,
            )

        provider_headers = {
            "x-ratelimit-requests-remaining": (
                response.headers.get(
                    "x-ratelimit-requests-remaining"
                )
            ),

            "x-ratelimit-requests-limit": (
                response.headers.get(
                    "x-ratelimit-requests-limit"
                )
            ),

            "X-RateLimit-Remaining": (
                response.headers.get(
                    "X-RateLimit-Remaining"
                )
            ),

            "X-RateLimit-Limit": (
                response.headers.get(
                    "X-RateLimit-Limit"
                )
            ),

            "Retry-After": (
                response.headers.get(
                    "Retry-After"
                )
            ),
        }

        return {
            "data": data,
            "http_status": http_status,
            "provider_headers": provider_headers,
        }

    except requests.exceptions.Timeout as exc:

        raise SportsGatewayError(
            "Connection to API-Football timed out."
        ) from exc

    except requests.exceptions.RequestException as exc:

        raise SportsGatewayError(
            "Connection to API-Football failed."
        ) from exc

    finally:

        if response is not None:
            response.close()