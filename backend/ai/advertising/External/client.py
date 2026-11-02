# advertising/client.py

import logging
import os
from decimal import Decimal, InvalidOperation
from urllib.parse import urlparse, urljoin

import requests
from django.conf import settings


logger = logging.getLogger(__name__)


SUPPORTED_PUBLISHER = "tribe"

SUPPORTED_PLACEMENTS = {
    "in_feed",
    "community_feed",
    "reels",
    "challenges",
    "sports",
}

SUPPORTED_MEDIA_TYPES = {
    "image",
    "gif",
    "video",
}


class SuperiorAdsError(Exception):
    """Raised when communication with Superior Ads fails."""


def get_superior_ads_base_url():
    """
    Read and validate the central Superior Ads API URL.

    Prefer Django settings, with an environment-variable fallback.
    """
    base_url = (
        getattr(settings, "SUPERIOR_ADS_BASE_URL", None)
        or os.getenv("SUPERIOR_ADS_BASE_URL", "")
    ).strip().rstrip("/")

    if not base_url:
        raise SuperiorAdsError(
            "SUPERIOR_ADS_BASE_URL is not configured."
        )

    parsed = urlparse(base_url)

    if (
        parsed.scheme not in {"http", "https"}
        or not parsed.hostname
        or parsed.username
        or parsed.password
        or parsed.query
        or parsed.fragment
    ):
        raise SuperiorAdsError(
            "SUPERIOR_ADS_BASE_URL is invalid."
        )

    if parsed.scheme != "https":
        local_hosts = {
            "localhost",
            "127.0.0.1",
            "::1",
        }

        if (
            not getattr(settings, "DEBUG", False)
            or parsed.hostname.lower() not in local_hosts
        ):
            raise SuperiorAdsError(
                "HTTPS is required for Superior Ads outside "
                "local development."
            )

    return base_url


def normalize_tracking_url(url, base_url):
    """
    Validate a tracking or media URL.

    Relative URLs are resolved against the configured Superior Ads
    base URL. Production URLs must use HTTPS.
    """
    if not isinstance(url, str) or not url.strip():
        return None

    normalized = urljoin(
        f"{base_url}/",
        url.strip(),
    )

    parsed = urlparse(normalized)

    if (
        parsed.scheme not in {"http", "https"}
        or not parsed.hostname
        or parsed.username
        or parsed.password
    ):
        return None

    if parsed.scheme != "https":
        local_hosts = {
            "localhost",
            "127.0.0.1",
            "::1",
        }

        if (
            not getattr(settings, "DEBUG", False)
            or parsed.hostname.lower() not in local_hosts
        ):
            return None

    return normalized


def normalize_ad(ad, base_url):
    """
    Validate and normalize one campaign.

    Preserves the complete campaign payload, including:
    advertiser, audience, budget, payments, targets, placement
    prices, dates, destination URL, tracking, and media.
    """
    if not isinstance(ad, dict):
        return None

    campaign_id = ad.get("campaign_id") or ad.get("id")

    if campaign_id is None or not str(campaign_id).strip():
        return None

    tracking = ad.get("tracking")

    if not isinstance(tracking, dict):
        return None

    click_url = normalize_tracking_url(
        tracking.get("click_url"),
        base_url,
    )

    impression_url = normalize_tracking_url(
        tracking.get("impression_url"),
        base_url,
    )

    if not click_url or not impression_url:
        logger.warning(
            "Discarding Superior Ads campaign %s: "
            "invalid tracking URLs.",
            campaign_id,
        )
        return None

    # Normalize media URLs without discarding the other
    # metadata supplied for each asset.
    media_assets = ad.get("media")

    if not isinstance(media_assets, list):
        media_assets = []

    valid_media = []

    for media in media_assets:
        if not isinstance(media, dict):
            continue

        media_url = media.get("url")
        media_type = media.get("media_type")

        if (
            not isinstance(media_url, str)
            or not media_url.strip()
            or media_type not in SUPPORTED_MEDIA_TYPES
        ):
            continue

        normalized_media_url = normalize_tracking_url(
            media_url,
            base_url,
        )

        if not normalized_media_url:
            continue

        normalized_media = dict(media)
        normalized_media["url"] = normalized_media_url

        thumbnail_url = media.get("thumbnail_url")

        if thumbnail_url:
            normalized_thumbnail_url = normalize_tracking_url(
                thumbnail_url,
                base_url,
            )

            normalized_media["thumbnail_url"] = (
                normalized_thumbnail_url
            )

        valid_media.append(normalized_media)

    normalized_ad = dict(ad)

    normalized_ad["campaign_id"] = campaign_id

    normalized_ad["tracking"] = {
        **tracking,
        "click_url": click_url,
        "impression_url": impression_url,
    }

    normalized_ad["media"] = valid_media

    # Preserve placement details and pricing from the API.
    targets = ad.get("targets")

    if not isinstance(targets, list):
        targets = []

    normalized_targets = []

    for target in targets:
        if not isinstance(target, dict):
            continue

        normalized_target = dict(target)

        price = target.get("placement_price")

        if price is not None:
            try:
                normalized_target["placement_price"] = float(
                    Decimal(str(price))
                )
            except (InvalidOperation, TypeError, ValueError):
                normalized_target["placement_price"] = None

        normalized_targets.append(normalized_target)

    normalized_ad["targets"] = normalized_targets

    return normalized_ad


def normalize_pricing(pricing):
    """
    Validate the pricing summary without losing its fields.

    Placement prices represent configured placement prices,
    not confirmed advertiser payments or earned revenue.
    """
    if not isinstance(pricing, dict):
        return {
            "available": False,
            "currency": "NGN",
            "total": None,
            "placements": [],
        }

    normalized = dict(pricing)

    placements = pricing.get("placements")

    if not isinstance(placements, list):
        placements = []

    normalized_placements = []

    for item in placements:
        if not isinstance(item, dict):
            continue

        normalized_item = dict(item)

        price = item.get("price")

        if price is not None:
            try:
                normalized_item["price"] = float(
                    Decimal(str(price))
                )
            except (InvalidOperation, TypeError, ValueError):
                normalized_item["price"] = None

        normalized_placements.append(normalized_item)

    normalized["placements"] = normalized_placements

    total = pricing.get("total")

    if total is not None:
        try:
            normalized["total"] = float(
                Decimal(str(total))
            )
        except (InvalidOperation, TypeError, ValueError):
            normalized["total"] = None
            normalized["available"] = False
    else:
        normalized["total"] = None

    normalized.setdefault("currency", "NGN")
    normalized.setdefault("available", False)

    return normalized


def normalize_api_response(payload, base_url, limit):
    """
    Normalize both the current nested API response and legacy
    list-based responses.

    Current:
        {
            "success": true,
            "publisher": "tribe",
            "placement": "in_feed",
            "ads": {
                "ads": [...],
                "total_ads": 4,
                "pricing": {...}
            }
        }

    Legacy:
        {
            "success": true,
            "ads": [...]
        }

    Returns a consistent response dictionary.
    """
    if not isinstance(payload, dict):
        return None

    if payload.get("success") is not True:
        logger.warning(
            "Superior Ads rejected the request: %s",
            payload.get("error", "Unknown error"),
        )
        return None

    ads_container = payload.get("ads")

    pricing = payload.get("pricing")
    reported_total_ads = payload.get("total_ads")

    if isinstance(ads_container, dict):
        # New nested response.
        ads = ads_container.get("ads")

        pricing = ads_container.get("pricing", pricing)

        reported_total_ads = ads_container.get(
            "total_ads",
            reported_total_ads,
        )

        response_publisher = (
            ads_container.get("publisher")
            or payload.get("publisher")
            or SUPPORTED_PUBLISHER
        )

        response_placement = (
            ads_container.get("placement")
            or payload.get("placement")
        )

        response_category = (
            ads_container.get("category")
            if "category" in ads_container
            else payload.get("category")
        )

        response_topic = (
            ads_container.get("topic")
            if "topic" in ads_container
            else payload.get("topic")
        )

        requested_limit = ads_container.get(
            "requested_limit",
            limit,
        )

    elif isinstance(ads_container, list):
        # Legacy response.
        ads = ads_container

        response_publisher = (
            payload.get("publisher")
            or SUPPORTED_PUBLISHER
        )

        response_placement = payload.get("placement")
        response_category = payload.get("category")
        response_topic = payload.get("topic")
        requested_limit = limit

    elif ads_container is None:
        # Legacy single-ad response.
        single_ad = payload.get("ad")

        ads = (
            [single_ad]
            if isinstance(single_ad, dict)
            else []
        )

        response_publisher = (
            payload.get("publisher")
            or SUPPORTED_PUBLISHER
        )

        response_placement = payload.get("placement")
        response_category = payload.get("category")
        response_topic = payload.get("topic")
        requested_limit = limit

    else:
        logger.warning(
            "Unexpected Superior Ads response: "
            "'ads' must be a list or nested response object."
        )
        return None

    if not isinstance(ads, list):
        logger.warning(
            "Superior Ads response does not contain a valid ads list."
        )
        return None

    try:
        reported_total_ads = (
            max(0, int(reported_total_ads))
            if reported_total_ads is not None
            else len(ads)
        )
    except (TypeError, ValueError):
        reported_total_ads = len(ads)

    normalized_ads = []
    seen_campaign_ids = set()

    for ad in ads:
        normalized_ad = normalize_ad(ad, base_url)

        if normalized_ad is None:
            continue

        campaign_key = str(
            normalized_ad["campaign_id"]
        )

        if campaign_key in seen_campaign_ids:
            continue

        seen_campaign_ids.add(campaign_key)
        normalized_ads.append(normalized_ad)

        if len(normalized_ads) >= limit:
            break

    return {
        "success": True,
        "publisher": response_publisher,
        "placement": response_placement,
        "category": response_category,
        "topic": response_topic,
        "requested_limit": requested_limit,
        "total_ads": reported_total_ads,
        "returned_ads": len(normalized_ads),
        "ads": normalized_ads,
        "pricing": normalize_pricing(pricing),
    }


def get_superior_ads_response(
    placement="in_feed",
    category=None,
    topic=None,
    limit=5,
    timeout=None,
):
    """
    Retrieve the complete Superior Ads response.

    Returns a dictionary containing:
        success
        publisher
        placement
        category
        topic
        requested_limit
        total_ads
        returned_ads
        ads
        pricing

    Returns an empty, consistently shaped response if the
    service is unavailable or the request fails.
    """

    empty_response = {
        "success": False,
        "publisher": SUPPORTED_PUBLISHER,
        "placement": placement,
        "category": category,
        "topic": topic,
        "requested_limit": 0,
        "total_ads": 0,
        "returned_ads": 0,
        "ads": [],
        "pricing": {
            "available": False,
            "currency": "NGN",
            "total": None,
            "placements": [],
        },
    }

    if not isinstance(placement, str):
        return empty_response

    placement = placement.strip().lower()
    empty_response["placement"] = placement

    if placement not in SUPPORTED_PLACEMENTS:
        logger.warning(
            "Unsupported Superior Ads placement: %r",
            placement,
        )
        return empty_response

    try:
        limit = max(0, min(int(limit), 20))
    except (TypeError, ValueError):
        limit = 5

    empty_response["requested_limit"] = limit

    if limit == 0:
        return empty_response

    try:
        base_url = get_superior_ads_base_url()

    except SuperiorAdsError:
        logger.exception(
            "Superior Ads base URL is not configured correctly."
        )
        return empty_response

    endpoint = urljoin(
        f"{base_url}/",
        "api/advertising/serve",
    )

    if timeout is None:
        timeout = getattr(
            settings,
            "SUPERIOR_ADS_TIMEOUT",
            3,
        )

    try:
        timeout = float(timeout)

        if timeout <= 0:
            timeout = 3

    except (TypeError, ValueError):
        timeout = 3

    params = {
        "publisher": SUPPORTED_PUBLISHER,
        "placement": placement,
        "limit": limit,
    }

    if category:
        params["category"] = str(category).strip()

    if topic:
        params["topic"] = str(topic).strip()

    try:
        response = requests.get(
            endpoint,
            params=params,
            timeout=timeout,
            headers={
                "Accept": "application/json",
            },
        )

        response.raise_for_status()

        payload = response.json()

    except requests.Timeout:
        logger.warning(
            "Superior Ads timed out for placement %s.",
            placement,
        )
        return empty_response

    except requests.ConnectionError:
        logger.warning(
            "Could not connect to Superior Ads at %s.",
            endpoint,
        )
        return empty_response

    except requests.RequestException:
        logger.exception(
            "Superior Ads request failed for placement %s.",
            placement,
        )
        return empty_response

    except ValueError:
        logger.exception(
            "Superior Ads returned invalid JSON."
        )
        return empty_response

    normalized_response = normalize_api_response(
        payload,
        base_url,
        limit,
    )

    if normalized_response is None:
        return empty_response

    logger.info(
        "Superior Ads: publisher=%s placement=%s "
        "selected=%s returned=%s price=%s %s",
        normalized_response["publisher"],
        normalized_response["placement"],
        normalized_response["total_ads"],
        normalized_response["returned_ads"],
        normalized_response["pricing"].get("total"),
        normalized_response["pricing"].get("currency", "NGN"),
    )

    return normalized_response


def get_superior_ads(
    placement="in_feed",
    category=None,
    topic=None,
    limit=5,
    timeout=None,
):
    """
    Backward-compatible list-returning interface.

    Existing Tribe code can continue iterating over ads.
    Use get_superior_ads_response() when pricing and response
    metadata are also required.
    """
    result = get_superior_ads_response(
        placement=placement,
        category=category,
        topic=topic,
        limit=limit,
        timeout=timeout,
    )

    return result["ads"]


def get_superior_ad(
    placement="in_feed",
    category=None,
    topic=None,
):
    """Return one eligible ad for a Tribe placement."""
    ads = get_superior_ads(
        placement=placement,
        category=category,
        topic=topic,
        limit=1,
    )

    return ads[0] if ads else None