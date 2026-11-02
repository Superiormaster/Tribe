import logging
from urllib.parse import urlencode, urljoin
from uuid import UUID

import requests

from django.conf import settings
from django.http import (
    JsonResponse,
    HttpResponseRedirect,
)
from django.views.decorators.http import require_GET, require_POST

logger = logging.getLogger(__name__)

SUPPORTED_PUBLISHER = "tribe"

# Exclude sports and challenges because their existing
# integrations should remain unchanged.
SUPPORTED_PLACEMENTS = {
    "in_feed",
    "community_feed",
    "reels",
    "challenges",
    "sports",
}

DEFAULT_TIMEOUT = 3


def _tracking_base_url():
    base_url = (
        getattr(settings, "SUPERIOR_ADS_BASE_URL", None)
        or ""
    ).strip().rstrip("/")

    return base_url or None


def _valid_event_id(value):
    if not isinstance(value, str):
        return False

    try:
        return str(UUID(value)) == value.lower()
    except (ValueError, TypeError, AttributeError):
        return False


def _valid_placement(value):
    return (
        isinstance(value, str)
        and value.strip().lower() in SUPPORTED_PLACEMENTS
    )


def _error(message, status=400):
    return JsonResponse(
        {
            "success": False,
            "error": message,
        },
        status=status,
    )


@require_POST
def track_external_ad_impression(request):
    """
    Record an ordinary Tribe ad impression through Superior Ads.

    The frontend must call this only after the ad satisfies
    the configured viewability criteria.
    """
    import json

    try:
        payload = json.loads(request.body or b"{}")
    except (json.JSONDecodeError, UnicodeDecodeError):
        return _error("invalid_json")

    if not isinstance(payload, dict):
        return _error("invalid_payload")

    campaign_id = payload.get("campaign_id")
    event_id = payload.get("event_id")
    publisher = payload.get("publisher", SUPPORTED_PUBLISHER)
    placement = payload.get("placement")

    if campaign_id is None or not str(campaign_id).strip():
        return _error("invalid_campaign_id")

    campaign_id = str(campaign_id).strip()

    if len(campaign_id) > 100:
        return _error("invalid_campaign_id")

    if not _valid_event_id(event_id):
        return _error("invalid_event_id")

    if publisher != SUPPORTED_PUBLISHER:
        return _error("invalid_publisher")

    if not _valid_placement(placement):
        return _error("unsupported_placement")

    placement = placement.strip().lower()

    base_url = _tracking_base_url()

    if not base_url:
        return _error(
            "tracking_service_not_configured",
            503,
        )

    endpoint = urljoin(
        f"{base_url}/",
        "api/advertising/impression",
    )

    try:
        response = requests.post(
            endpoint,
            json={
                "campaign_id": campaign_id,
                "event_id": event_id,
                "publisher": publisher,
                "placement": placement,
            },
            headers={
                "Accept": "application/json",
            },
            timeout=min(
                max(
                    float(
                        getattr(
                            settings,
                            "SUPERIOR_ADS_TIMEOUT",
                            DEFAULT_TIMEOUT,
                        )
                    ),
                    0.5,
                ),
                10.0,
            ),
        )

        try:
            result = response.json()
        except ValueError:
            result = {}

        if response.status_code == 200:
            return JsonResponse({
                "success": True,
                "campaign_id": campaign_id,
                "event_id": event_id,
                "duplicate": bool(
                    result.get("duplicate", False)
                ),
            })

        # Preserve the rejection from Superior Ads.
        if response.status_code < 500:
            return JsonResponse(
                {
                    "success": False,
                    "error": "impression_rejected",
                    "upstream_status": response.status_code,
                },
                status=400,
            )

        logger.warning(
            "Superior Ads impression endpoint returned %s "
            "for campaign %s.",
            response.status_code,
            campaign_id,
        )

        return _error("tracking_service_unavailable", 503)

    except (requests.RequestException, ValueError):
        logger.exception(
            "Could not forward impression for campaign %s.",
            campaign_id,
        )

        return _error("tracking_service_unavailable", 503)


@require_GET
def track_external_ad_click(request, campaign_id):
    """
    Redirect the user through Superior Ads click tracking.

    Flask records the click and redirects to the destination
    configured for the campaign. This endpoint never accepts
    an arbitrary destination URL from the browser.
    """
    campaign_id = str(campaign_id).strip()

    if not campaign_id or len(campaign_id) > 100:
        return _error("invalid_campaign_id")

    publisher = request.GET.get(
        "publisher",
        SUPPORTED_PUBLISHER,
    )

    placement = request.GET.get("placement", "")
    event_id = request.GET.get("event_id", "")

    if publisher != SUPPORTED_PUBLISHER:
        return _error("invalid_publisher")

    if not _valid_placement(placement):
        return _error("unsupported_placement")

    if not _valid_event_id(event_id):
        return _error("invalid_event_id")

    base_url = _tracking_base_url()

    if not base_url:
        return _error(
            "tracking_service_not_configured",
            503,
        )

    click_url = urljoin(
        f"{base_url}/",
        f"api/advertising/click/{campaign_id}",
    )

    query = urlencode({
        "publisher": publisher,
        "placement": placement.strip().lower(),
        "event_id": event_id,
    })

    return HttpResponseRedirect(
        f"{click_url}?{query}"
    )