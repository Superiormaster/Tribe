"""
Superior Ads tracking integration for Tribe.

Responsibilities:
- Generate unique impression and click event IDs.
- Prepare tracking metadata for selected ads.
- Record viewable impressions through Superior Ads.
- Generate click-through URLs handled by Superior Ads.
- Keep tracking failures from breaking the feed.
- Provide bounded retries for transient failures.

Important:
- Preparing tracking metadata does not record an impression.
- The frontend must report an impression only after the ad
  satisfies the configured viewability criteria.
- Clicks should navigate through the central tracking endpoint.
"""

import logging
import os
from uuid import uuid4

import requests
from django.conf import settings
from urllib.parse import urlencode, urljoin


logger = logging.getLogger(__name__)


SUPPORTED_PUBLISHER = "tribe"

SUPPORTED_PLACEMENTS = {
    "in_feed",
    "community_feed",
    "reels",
    "challenges",
    "sports",
}

DEFAULT_TIMEOUT = 3
MAX_RETRIES = 2


def create_event_id():
    """Generate a unique UUID for a tracking event."""
    return str(uuid4())


def get_tracking_base_url():
    """
    Return the configured Superior Ads base URL.

    Uses the same setting as the advertising client.
    """
    base_url = (
        getattr(settings, "SUPERIOR_ADS_BASE_URL", None)
        or os.getenv("SUPERIOR_ADS_BASE_URL", "")
    ).strip().rstrip("/")

    if not base_url:
        return None

    return base_url


def get_tracking_timeout():
    """Return a safe, bounded HTTP timeout."""
    value = getattr(
        settings,
        "SUPERIOR_ADS_TIMEOUT",
        DEFAULT_TIMEOUT,
    )

    try:
        value = float(value)
    except (TypeError, ValueError):
        value = DEFAULT_TIMEOUT

    if value <= 0:
        value = DEFAULT_TIMEOUT

    return min(value, 10.0)


def normalize_campaign_id(ad):
    """Return the campaign ID as a non-empty string."""
    if not isinstance(ad, dict):
        return None

    campaign_id = (
        ad.get("campaign_id")
        or ad.get("id")
    )

    if campaign_id is None:
        return None

    campaign_id = str(campaign_id).strip()

    return campaign_id or None


def normalize_placement(placement):
    """Validate a Tribe advertising placement."""
    if not isinstance(placement, str):
        return None

    placement = placement.strip().lower()

    if placement not in SUPPORTED_PLACEMENTS:
        return None

    return placement


def build_tracking_urls(campaign_id, publisher, placement, impression_event_id, click_event_id):
    base_url = settings.TRIBE_API_BASE_URL.rstrip("/")

    click_params = urlencode({
        "publisher": publisher,
        "placement": placement,
        "event_id": click_event_id,
    })

    return {
        "impression_url": (
            f"{base_url}/api/advertising/tracking/impression/"
        ),
        "click_url": (
            f"{base_url}/api/advertising/tracking/click/"
            f"{campaign_id}/?{click_params}"
        ),
    }


def prepare_ad_tracking(
    ad,
    *,
    placement,
    publisher=SUPPORTED_PUBLISHER,
):
    """
    Prepare tracking metadata for a rendered advertisement.

    No network request is made and no impression is recorded.

    The event IDs remain stable when the returned tracking
    dictionary is reused for the same rendered ad instance.
    """
    campaign_id = normalize_campaign_id(ad)
    placement = normalize_placement(placement)

    if not campaign_id or not placement:
        return None

    publisher = (
        str(publisher).strip().lower()
        if isinstance(publisher, str)
        else ""
    )

    if publisher != SUPPORTED_PUBLISHER:
        return None

    tracking = (
        ad.get("tracking")
        if isinstance(ad, dict)
        else None
    )

    if not isinstance(tracking, dict):
        tracking = {}

    impression_event_id = create_event_id()
    click_event_id = create_event_id()

    urls = build_tracking_urls(
        campaign_id=campaign_id,
        publisher=publisher,
        placement=placement,
        impression_event_id=impression_event_id,
        click_event_id=click_event_id,
    )

    if urls is None:
        logger.warning(
            "Superior Ads tracking URL is not configured."
        )

        return {
            "campaign_id": campaign_id,
            "publisher": publisher,
            "placement": placement,
            "impression_event_id": impression_event_id,
            "click_event_id": click_event_id,
            "impression_url": None,
            "click_url": None,
            "enabled": False,
        }

    return {
        "campaign_id": campaign_id,
        "publisher": publisher,
        "placement": placement,
        "impression_event_id": impression_event_id,
        "click_event_id": click_event_id,
        "impression_url": urls["impression_url"],
        "click_url": urls["click_url"],
        "enabled": True,
    }


def _post_tracking_event(
    *,
    campaign_id,
    event_id,
    publisher,
    placement,
    event_type,
):
    """
    Submit a tracking event to Superior Ads.

    Retries reuse the same event ID so the Flask backend's
    duplicate-event protection can prevent double counting.
    """
    base_url = get_tracking_base_url()

    if not base_url:
        return {
            "success": False,
            "status": "not_configured",
        }

    if event_type != "impression":
        return {
            "success": False,
            "status": "unsupported_event",
        }

    endpoint = urljoin(
        f"{base_url}/",
        "impression",
    )

    payload = {
        "campaign_id": campaign_id,
        "event_id": event_id,
        "publisher": publisher,
        "placement": placement,
    }

    timeout = get_tracking_timeout()

    for attempt in range(MAX_RETRIES + 1):
        try:
            response = requests.post(
                endpoint,
                json=payload,
                timeout=timeout,
                headers={
                    "Accept": "application/json",
                },
            )

            if response.status_code == 200:
                try:
                    result = response.json()
                except ValueError:
                    result = {}

                return {
                    "success": True,
                    "status": "recorded",
                    "duplicate": bool(
                        result.get("duplicate", False)
                    ),
                    "campaign_id": str(campaign_id),
                    "event_id": event_id,
                }

            # A duplicate event may be reported by the backend
            # as an already-recorded event. Treat it as successful
            # only when the backend explicitly confirms recording.
            if response.status_code == 409:
                try:
                    result = response.json()
                except ValueError:
                    result = {}

                if (
                    result.get("success") is True
                    and result.get("recorded") is True
                    and result.get("duplicate") is True
                ):
                    return {
                        "success": True,
                        "status": "duplicate",
                        "duplicate": True,
                        "campaign_id": str(campaign_id),
                        "event_id": event_id,
                    }

                # Invalid events and ineligible campaigns are not
                # transient errors. Do not retry them.
                return {
                    "success": False,
                    "status": "rejected",
                    "http_status": 409,
                }

            if response.status_code < 500:
                logger.warning(
                    "Superior Ads rejected %s event: "
                    "status=%s campaign=%s",
                    event_type,
                    response.status_code,
                    campaign_id,
                )

                return {
                    "success": False,
                    "status": "rejected",
                    "http_status": response.status_code,
                }

            logger.warning(
                "Superior Ads tracking server error: "
                "status=%s attempt=%s campaign=%s",
                response.status_code,
                attempt + 1,
                campaign_id,
            )

        except requests.Timeout:
            logger.warning(
                "Superior Ads tracking timed out: "
                "attempt=%s campaign=%s",
                attempt + 1,
                campaign_id,
            )

        except requests.ConnectionError:
            logger.warning(
                "Could not connect to Superior Ads tracking: "
                "attempt=%s campaign=%s",
                attempt + 1,
                campaign_id,
            )

        except requests.RequestException:
            logger.exception(
                "Superior Ads tracking request failed: "
                "campaign=%s",
                campaign_id,
            )

            return {
                "success": False,
                "status": "request_failed",
            }

        if attempt < MAX_RETRIES:
            continue

    return {
        "success": False,
        "status": "unavailable",
    }


def record_impression(
    ad=None,
    *,
    campaign_id=None,
    event_id=None,
    publisher=SUPPORTED_PUBLISHER,
    placement=None,
    tracking=None,
):
    """
    Record an impression with Superior Ads.

    Supply either an ad dictionary or explicit campaign/event IDs.
    When tracking metadata is supplied, reuse its impression event
    ID instead of generating a new one.

    Call this only after the frontend confirms viewability.
    """
    if isinstance(ad, dict):
        campaign_id = (
            campaign_id
            or normalize_campaign_id(ad)
        )

    if campaign_id is None:
        return {
            "success": False,
            "status": "invalid_campaign",
        }

    campaign_id = str(campaign_id).strip()

    if not campaign_id:
        return {
            "success": False,
            "status": "invalid_campaign",
        }

    placement = normalize_placement(placement)

    if not placement:
        return {
            "success": False,
            "status": "invalid_placement",
        }

    publisher = (
        publisher.strip().lower()
        if isinstance(publisher, str)
        else ""
    )

    if publisher != SUPPORTED_PUBLISHER:
        return {
            "success": False,
            "status": "invalid_publisher",
        }

    if isinstance(tracking, dict):
        event_id = (
            event_id
            or tracking.get("impression_event_id")
        )

    if not event_id:
        event_id = create_event_id()

    # Validate the UUID before sending it to Flask.
    try:
        from uuid import UUID

        parsed_event_id = UUID(str(event_id))

        if str(parsed_event_id) != str(event_id).lower():
            raise ValueError()

    except (ValueError, TypeError, AttributeError):
        return {
            "success": False,
            "status": "invalid_event_id",
        }

    return _post_tracking_event(
        campaign_id=campaign_id,
        event_id=str(event_id),
        publisher=publisher,
        placement=placement,
        event_type="impression",
    )


def record_click(
    ad=None,
    *,
    campaign_id=None,
    event_id=None,
    publisher=SUPPORTED_PUBLISHER,
    placement=None,
    tracking=None,
):
    """
    Return the click-through URL for the frontend to open.

    Actual click recording occurs when the user follows the
    central Superior Ads click URL.

    This function does not send a click request itself because
    the supplied Flask click endpoint records the click and
    redirects in the same GET request.
    """
    if isinstance(ad, dict):
        campaign_id = (
            campaign_id
            or normalize_campaign_id(ad)
        )

    if campaign_id is None:
        return {
            "success": False,
            "status": "invalid_campaign",
            "click_url": None,
        }

    campaign_id = str(campaign_id).strip()

    if not campaign_id:
        return {
            "success": False,
            "status": "invalid_campaign",
            "click_url": None,
        }

    placement = normalize_placement(placement)

    if not placement:
        return {
            "success": False,
            "status": "invalid_placement",
            "click_url": None,
        }

    publisher = (
        publisher.strip().lower()
        if isinstance(publisher, str)
        else ""
    )

    if publisher != SUPPORTED_PUBLISHER:
        return {
            "success": False,
            "status": "invalid_publisher",
            "click_url": None,
        }

    if isinstance(tracking, dict):
        event_id = (
            event_id
            or tracking.get("click_event_id")
        )

    if not event_id:
        event_id = create_event_id()

    try:
        from uuid import UUID

        parsed_event_id = UUID(str(event_id))

        if str(parsed_event_id) != str(event_id).lower():
            raise ValueError()

    except (ValueError, TypeError, AttributeError):
        return {
            "success": False,
            "status": "invalid_event_id",
            "click_url": None,
        }

    urls = build_tracking_urls(
        campaign_id=campaign_id,
        publisher=publisher,
        placement=placement,
        impression_event_id=create_event_id(),
        click_event_id=str(event_id),
    )

    if urls is None:
        return {
            "success": False,
            "status": "not_configured",
            "click_url": None,
        }

    return {
        "success": True,
        "status": "ready",
        "campaign_id": campaign_id,
        "event_id": str(event_id),
        "click_url": urls["click_url"],
    }