# ai/advertising/selectors.py

import logging
import random
import re
from datetime import date, datetime

import pycountry

from django.utils import timezone

from ai.advertising.External.client import get_superior_ads
from ai.advertising.External.tracking import prepare_ad_tracking

from ai.advertising.External.ad_rules.allocation import (
    nigeria_today,
)

logger = logging.getLogger(__name__)


DEFAULT_AD_LIMIT = 3
MAX_AD_LIMIT = 10

BROAD_INTERESTS = {
    "",
    "all",
    "general",
    "everything",
    "other",
    "any",
}

SUPPORTED_PLACEMENTS = {
    "in_feed",
    "community_feed",
    "reels",
    "challenges",
    "sports",
}


def normalize_text(value):
    if value is None:
        return ""

    return " ".join(
        str(value).strip().casefold().split()
    )


def normalize_interests(interests):
    if not interests:
        return set()

    if isinstance(interests, dict):
        values = interests.keys()

    elif isinstance(interests, (list, tuple, set)):
        values = interests

    elif isinstance(interests, str):
        values = [interests]

    else:
        return set()

    result = set()

    for value in values:
        if not isinstance(value, str):
            continue

        interest = normalize_text(value)

        if interest and interest not in BROAD_INTERESTS:
            result.add(interest)

    return result


def normalize_weighted_interests(interests):
    """
    Convert UserInterest scores into normalized weights.

    Example:
        {
            "football": 30,
            "technology": 10
        }
    """
    if not isinstance(interests, dict):
        return {
            interest: 1.0
            for interest in normalize_interests(interests)
        }

    result = {}

    for key, value in interests.items():
        if not isinstance(key, str):
            continue

        interest = normalize_text(key)

        if not interest or interest in BROAD_INTERESTS:
            continue

        try:
            weight = float(value)

        except (TypeError, ValueError):
            continue

        if weight <= 0:
            continue

        result[interest] = min(weight, 1000.0)

    return result


def resolve_country(country):
    """
    Normalize a country name or ISO alpha-2 code.
    
    Returns an uppercase ISO alpha-2 code, such as NG or US.
    Returns an empty string for empty, global, or unrecognized values.
    """
    value = normalize_text(country)
    
    if not value or value in {
        "all",
        "world",
        "worldwide",
        "global",
        "international",
    }:
        return ""
    
    value = value.strip()
    
    # Accept ISO alpha-2 country codes.
    if re.fullmatch(r"[a-z]{2}", value):
        country_data = pycountry.countries.get(
            alpha_2=value.upper()
        )
        return country_data.alpha_2 if country_data else ""
    
    # Resolve country names to ISO alpha-2 codes.
    try:
        country_data = pycountry.countries.lookup(value)
        return country_data.alpha_2
    except LookupError:
        return ""


def get_ad_locations(ad):
    """
    Extract the campaign's configured audience locations.

    Supports the payload structure returned by Superior Ads.
    """
    if not isinstance(ad, dict):
        return []

    audience = ad.get("audience")

    if not isinstance(audience, dict):
        return []

    locations = audience.get("locations", [])

    if isinstance(locations, str):
        locations = [locations]

    if not isinstance(locations, (list, tuple, set)):
        return []

    return [
        normalize_text(location)
        for location in locations
        if isinstance(location, str)
        and normalize_text(location)
    ]


def is_worldwide_target(locations):
    """
    Only explicit global markers mean worldwide targeting.
    """
    global_markers = {
        "all",
        "world",
        "worldwide",
        "global",
        "international",
        "*",
    }

    return any(
        location in global_markers
        for location in locations
    )


def matches_country(ad, user_country):
    """
    Check country targeting.

    Anonymous visitors or visitors with unknown countries are not
    automatically excluded.

    When a country is known, explicit country targeting is enforced.
    Campaigns without configured locations are treated as broadly
    targeted.
    """
    locations = get_ad_locations(ad)

    if is_worldwide_target(locations):
        return True

    # No explicit country targeting means no country restriction.
    if not locations:
        return True

    country_code = resolve_country(user_country)

    # Public visitors may not have a country in their profile.
    # Unknown is not the same as a confirmed country mismatch.
    if not country_code:
        return True

    normalized_locations = {
        location.upper()
        for location in locations
    }

    return country_code in normalized_locations


def get_ad_audience(ad):
    """Return the campaign's audience targeting configuration."""

    if not isinstance(ad, dict):
        return {}

    audience = ad.get("audience")

    if isinstance(audience, dict):
        return audience

    targeting = ad.get("targeting")

    if isinstance(targeting, dict):
        return targeting

    return {}


def calculate_user_age(date_of_birth, today=None):
    """Calculate age accurately, including whether the birthday has passed."""

    if not date_of_birth:
        return None

    if isinstance(date_of_birth, datetime):
        date_of_birth = date_of_birth.date()

    if isinstance(date_of_birth, str):
        try:
            date_of_birth = date.fromisoformat(
                date_of_birth[:10]
            )
        except ValueError:
            return None

    if not isinstance(date_of_birth, date):
        return None

    today = today or nigeria_today()

    if isinstance(today, datetime):
        today = today.date()

    if isinstance(today, str):
        try:
            today = date.fromisoformat(today[:10])
        except ValueError:
            return None

    if date_of_birth > today:
        return None

    return (
        today.year
        - date_of_birth.year
        - (
            (today.month, today.day)
            < (date_of_birth.month, date_of_birth.day)
        )
    )


def matches_age(ad, user_age):
    """
    Enforce age targeting when the user's age is known.

    An unknown age does not automatically exclude a public ad.
    A known age outside an explicit age range remains ineligible.
    """
    audience = get_ad_audience(ad)

    minimum = audience.get(
        "min_age",
        audience.get("age_min"),
    )

    maximum = audience.get(
        "max_age",
        audience.get("age_max"),
    )

    if minimum is None and maximum is None:
        return True

    # Public visitors may not have a recorded date of birth.
    if user_age is None:
        return True

    try:
        user_age = int(user_age)

        if minimum is not None:
            minimum = int(minimum)

        if maximum is not None:
            maximum = int(maximum)

    except (TypeError, ValueError):
        # Invalid profile or targeting data should not crash serving.
        return False

    if minimum is not None and user_age < minimum:
        return False

    if maximum is not None and user_age > maximum:
        return False

    return True


def get_ad_audience_interests(ad):
    """Return explicit audience interests configured by the advertiser."""

    audience = get_ad_audience(ad)

    interests = audience.get("interests", [])

    if isinstance(interests, str):
        interests = [interests]

    return normalize_interests(interests)


def matches_interests(ad, user_interests):
    """
    Enforce advertiser-defined interest targeting.

    Campaigns without specific audience interests are not restricted
    by interests.

    When interests are configured, at least one must match the user's
    recorded interests.
    """

    target_interests = get_ad_audience_interests(ad)

    if not target_interests:
        return True

    available_interests = normalize_interests(user_interests)

    if not available_interests:
        return False

    return bool(
        target_interests.intersection(available_interests)
    )


def get_campaign_dates(ad):
    """Extract the campaign's scheduling dates."""

    if not isinstance(ad, dict):
        return None, None

    start_date = (
        ad.get("start_date")
        or ad.get("starts_at")
    )

    end_date = (
        ad.get("end_date")
        or ad.get("ends_at")
    )

    return start_date, end_date


def get_daily_delivery_metadata(ad):
    """
    Read delivery metadata supplied by the authoritative Flask service.

    Flask must supply the actual impression count for this campaign,
    placement, and Nigeria calendar day.
    """

    if not isinstance(ad, dict):
        return None

    delivery = ad.get("delivery")

    if not isinstance(delivery, dict):
        return None

    if "actual_impressions_today" not in delivery:
        return None

    return delivery

def get_ad_placements(ad):
    """
    Read the placement configuration returned by Superior Ads.
    """
    placements = []

    placement = ad.get("placement")

    if isinstance(placement, str):
        placements.append(placement)

    targets = ad.get("targets")

    if isinstance(targets, list):
        for target in targets:
            if not isinstance(target, dict):
                continue

            target_placement = target.get("placement")

            if isinstance(target_placement, str):
                placements.append(target_placement)

    return {
        normalize_text(value)
        for value in placements
        if normalize_text(value)
    }


def matches_placement(ad, placement):
    """
    Require the campaign to support the requested placement.
    """
    placements = get_ad_placements(ad)

    return normalize_text(placement) in placements


def get_ad_categories(ad):
    """
    Extract explicit campaign categories, topics, and interests.
    """
    if not isinstance(ad, dict):
        return set()

    values = []

    for field in (
        "category",
        "topic",
        "interests",
        "categories",
        "topics",
    ):
        value = ad.get(field)

        if isinstance(value, str):
            values.append(value)

        elif isinstance(value, (list, tuple, set)):
            values.extend(
                item
                for item in value
                if isinstance(item, str)
            )

    for container_name in ("audience", "targeting"):
        container = ad.get(container_name)

        if not isinstance(container, dict):
            continue

        for field in ("interests", "categories", "topics"):
            value = container.get(field)

            if isinstance(value, str):
                values.append(value)

            elif isinstance(value, (list, tuple, set)):
                values.extend(
                    item
                    for item in value
                    if isinstance(item, str)
                )

    return {
        normalize_text(value)
        for value in values
        if normalize_text(value)
    }


def get_ad_text(ad):
    """
    Build searchable text from descriptive campaign fields.
    """
    if not isinstance(ad, dict):
        return ""

    values = []

    for field in (
        "name",
        "title",
        "description",
        "headline",
        "body",
        "category",
        "topic",
        "campaign_type",
        "objective",
    ):
        value = ad.get(field)

        if isinstance(value, str) and value.strip():
            values.append(value)

    return normalize_text(" ".join(values))


def calculate_ad_relevance(
    ad,
    *,
    category=None,
    topic=None,
    user_interests=None,
):
    """
    Rank an eligible ordinary ad using contextual relevance.

    Matching advertiser-selected audience interests receive a strong
    preference, but a nonmatching ad can still be served.

    This function does not determine Boost eligibility.
    """
    if not isinstance(ad, dict):
        return 0.0

    score = 0.0

    requested_category = normalize_text(category)
    requested_topic = normalize_text(topic)

    ad_categories = get_ad_categories(ad)
    ad_text = get_ad_text(ad)

    # Explicit category relevance.
    if requested_category:
        if requested_category in ad_categories:
            score += 10.0
        elif requested_category in ad_text:
            score += 4.0

    # Explicit topic relevance.
    if requested_topic:
        if requested_topic in ad_categories:
            score += 12.0
        elif requested_topic in ad_text:
            score += 6.0

    weighted_interests = normalize_weighted_interests(
        user_interests
    )

    advertiser_interests = get_ad_audience_interests(ad)

    # Strong preference for matches against interests explicitly
    # selected by the advertiser.
    matched_interests = (
        advertiser_interests.intersection(weighted_interests)
    )

    for interest in matched_interests:
        weight = weighted_interests[interest]

        score += 20.0 + min(weight, 100.0) * 1.5

    # Additional contextual relevance, even if an interest was not
    # explicitly selected by the advertiser.
    for interest, weight in weighted_interests.items():
        if weight <= 0:
            continue

        if interest in ad_categories:
            score += min(weight, 100.0) * 0.5

        elif interest in ad_text:
            score += min(weight, 100.0) * 0.25

    return round(score, 4)


def get_campaign_id(ad):
    if not isinstance(ad, dict):
        return None

    campaign_id = ad.get("campaign_id") or ad.get("id")

    if campaign_id is None:
        return None

    campaign_id = str(campaign_id).strip()

    return campaign_id or None


def filter_ads(
    ads,
    *,
    placement,
    user_country=None,
    user_age=None,
    user_interests=None,
    enforce_delivery=True,
):
    """
    Filter ordinary Superior Ads by placement and known eligibility.

    Interest matching is a ranking signal, not a hard requirement.
    Unknown country or age does not automatically block public delivery.

    Delivery enforcement remains the responsibility of the authoritative
    advertising delivery system. This function must not invent delivery
    metadata or reserve impressions.
    """
    filtered = []

    for ad in ads:
        if not isinstance(ad, dict):
            continue

        if not get_campaign_id(ad):
            continue

        # Placement is mandatory.
        if not matches_placement(ad, placement):
            continue

        # Known targeting mismatches remain enforced.
        if not matches_country(ad, user_country):
            continue

        if not matches_age(ad, user_age):
            continue

        # IMPORTANT:
        # Do not reject an ordinary ad merely because the visitor's
        # interests do not match its selected audience interests.
        #
        # Interest matching is handled by calculate_ad_relevance().
        filtered.append(dict(ad))

    return filtered


def rank_ads(
    ads,
    *,
    category=None,
    topic=None,
    user_interests=None,
    limit=DEFAULT_AD_LIMIT,
    shuffle_ties=True,
):
    try:
        limit = max(0, min(int(limit), MAX_AD_LIMIT))

    except (TypeError, ValueError):
        limit = DEFAULT_AD_LIMIT

    if limit == 0 or not isinstance(ads, (list, tuple)):
        return []

    unique_ads = []
    seen_ids = set()

    for ad in ads:
        if not isinstance(ad, dict):
            continue

        campaign_id = get_campaign_id(ad)

        if not campaign_id or campaign_id in seen_ids:
            continue

        seen_ids.add(campaign_id)

        scored_ad = dict(ad)

        scored_ad["_relevance_score"] = calculate_ad_relevance(
            scored_ad,
            category=category,
            topic=topic,
            user_interests=user_interests,
        )

        unique_ads.append(scored_ad)

    if shuffle_ties:
        random.shuffle(unique_ads)

    unique_ads.sort(
        key=lambda item: item["_relevance_score"],
        reverse=True,
    )

    return unique_ads[:limit]


def select_ads(
    *,
    placement="in_feed",
    category=None,
    topic=None,
    user_interests=None,
    user_country=None,
    user_age=None,
    limit=DEFAULT_AD_LIMIT,
    enforce_delivery=True,
):
    """
    Fetch Superior Ads candidates, apply targeting and delivery
    eligibility, rank eligible campaigns, and prepare tracking metadata.

    Impressions are not recorded here. The frontend must report them
    after the configured viewability criteria have been met.
    """

    if not isinstance(placement, str):
        return []

    placement = placement.strip().lower()

    if placement not in SUPPORTED_PLACEMENTS:
        logger.warning(
            "Unsupported placement: %r",
            placement,
        )
        return []

    try:
        limit = max(0, min(int(limit), MAX_AD_LIMIT))

    except (TypeError, ValueError):
        limit = DEFAULT_AD_LIMIT

    if limit == 0:
        return []

    candidate_limit = min(
        max(limit * 3, limit),
        MAX_AD_LIMIT,
    )

    try:
        candidates = get_superior_ads(
            placement=placement,
            category=category,
            topic=topic,
            limit=candidate_limit,
        )

    except Exception:
        logger.exception(
            "Could not retrieve Superior Ads for placement=%s.",
            placement,
        )
        return []

    if not isinstance(candidates, (list, tuple)):
        logger.warning(
            "Superior Ads returned an invalid candidate collection."
        )
        return []

    eligible_ads = filter_ads(
        candidates,
        placement=placement,
        user_country=user_country,
        user_age=user_age,
        user_interests=user_interests,
        enforce_delivery=enforce_delivery,
    )

    ranked_ads = rank_ads(
        eligible_ads,
        category=category,
        topic=topic,
        user_interests=user_interests,
        limit=limit,
    )

    tracked_ads = []

    for ad in ranked_ads:
        tracked_ad = dict(ad)

        # Internal allocation diagnostics should not automatically be
        # exposed to the frontend.
        tracked_ad.pop("_delivery", None)

        tracking = prepare_ad_tracking(
            tracked_ad,
            placement=placement,
            publisher="tribe",
        )

        if tracking:
            existing_tracking = tracked_ad.get("tracking")

            if not isinstance(existing_tracking, dict):
                existing_tracking = {}

            tracked_ad["tracking"] = {
                **existing_tracking,
                **tracking,
            }

        tracked_ads.append(tracked_ad)

    logger.info(
        "Tribe selected %s/%s ads for placement=%s country=%s.",
        len(tracked_ads),
        len(candidates),
        placement,
        resolve_country(user_country) or "unknown",
    )

    return tracked_ads