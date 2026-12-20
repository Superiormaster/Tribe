import json
import re

import requests


FLUTTERWAVE_BASE_URL = "https://api.flutterwave.com/v3"
REQUEST_TIMEOUT = (15, 30)
MAX_RESPONSE_SIZE = 1024 * 1024

ALLOWED_ENDPOINTS = {
    ("GET", "/transfers/fee"),
    ("GET", "/transfers/rates"),
    ("GET", "/transfers"),
    ("POST", "/transfers"),
}

TRANSFER_ID_PATTERN = re.compile(r"^[A-Za-z0-9_-]{1,150}$")


class FlutterwaveError(Exception):
    def __init__(
        self,
        message,
        *,
        uncertain=False,
        http_status=None,
        provider_response=None,
    ):
        super().__init__(message)
        self.uncertain = uncertain
        self.http_status = http_status
        self.provider_response = provider_response or {}


def _validate_request(method, path):
    method = str(method).upper()
    path = str(path)

    if (method, path) in ALLOWED_ENDPOINTS:
        return method, path

    match = re.fullmatch(
        r"/transfers/([A-Za-z0-9_-]{1,150})(/retries)?",
        path,
    )

    if match:
        transfer_id = match.group(1)
        is_retry_endpoint = bool(match.group(2))

        if not TRANSFER_ID_PATTERN.fullmatch(transfer_id):
            raise FlutterwaveError("Invalid transfer ID.")

        if is_retry_endpoint and method in {"GET", "POST"}:
            return method, path

        if not is_retry_endpoint and method == "GET":
            return method, path

    raise FlutterwaveError(
        "Flutterwave endpoint is not permitted."
    )


def request_flutterwave(
    method,
    path,
    *,
    params=None,
    payload=None,
    secret_key=None,
):
    method, path = _validate_request(method, path)

    if not secret_key:
        raise FlutterwaveError(
            "Flutterwave credentials are not configured."
        )

    is_submission = (
        method == "POST"
        and path == "/transfers"
    )

    response = None

    try:
        response = requests.request(
            method=method,
            url=f"{FLUTTERWAVE_BASE_URL}{path}",
            headers={
                "Authorization": f"Bearer {secret_key}",
                "Content-Type": "application/json",
                "Accept": "application/json",
            },
            params=params,
            json=payload,
            timeout=REQUEST_TIMEOUT,
            stream=True,
        )

        http_status = response.status_code

        raw = response.raw.read(
            MAX_RESPONSE_SIZE + 1,
            decode_content=True,
        )

        if len(raw) > MAX_RESPONSE_SIZE:
            raise FlutterwaveError(
                "Flutterwave response exceeded the allowed size.",
                uncertain=is_submission,
                http_status=http_status,
            )

        try:
            data = json.loads(raw.decode("utf-8"))
        except (ValueError, UnicodeDecodeError) as exc:
            raise FlutterwaveError(
                "Flutterwave returned an invalid response.",
                uncertain=is_submission,
                http_status=http_status,
                provider_response={"http_status": http_status},
            ) from exc

    except requests.exceptions.RequestException as exc:
        raise FlutterwaveError(
            "Connection to Flutterwave failed.",
            uncertain=is_submission,
        ) from exc

    finally:
        if response is not None:
            response.close()

    if not isinstance(data, dict):
        raise FlutterwaveError(
            "Flutterwave returned an unexpected response.",
            uncertain=is_submission,
            http_status=http_status,
        )

    if http_status >= 400:
        raise FlutterwaveError(
            data.get("message", "Flutterwave request failed."),
            uncertain=is_submission,
            http_status=http_status,
            provider_response=data,
        )

    if data.get("status") != "success":
        raise FlutterwaveError(
            data.get("message", "Flutterwave did not confirm the request."),
            uncertain=is_submission,
            http_status=http_status,
            provider_response=data,
        )

    return data.get("data")
