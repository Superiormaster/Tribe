import logging

from ai.advertising.services.boost_service import (
    get_boost_candidates_for_user,
)
from ai.advertising.services.ad_selector import (
    select_combined_django_campaigns,
)
from ai.advertising.External.selectors import (
    calculate_user_age,
    select_ads,
)
from ai.advertising.External.ad_rules.allocation import (
    nigeria_today,
)
from notifications.recommendations.interests import get_interest_map

logger = logging.getLogger(__name__)

COMBINED_PLACEMENTS = {
    "in_feed",
    "community_feed",
    "reels",
}

def _build_user_context(user, placement):
    """Build shared context once for ordinary ads and Boost selection."""
    context = {
      "user_country": "",
      "user_age": None,
      "user_interests": {},
    }
    
    if user is None:
        return context
    
    context["user_country"] = (
        getattr(user, "country_code", "")
        or getattr(user, "country", "")
        or ""
    )
    
    date_of_birth = getattr(user, "date_of_birth", None)
    
    if date_of_birth:
        context["user_age"] = calculate_user_age(
            date_of_birth,
            today=nigeria_today(),
        )
    
    # Do not fetch interests for placements that don't need them.
    if placement in COMBINED_PLACEMENTS:
        try:
            context["user_interests"] = get_interest_map(user) or {}
        except Exception:
            logger.exception(
                "Could not load interests for user %s.",
                user.pk,
            )
    
    return context

def get_combined_ads(
    *,
    user,
    placement,
    category=None,
    topic=None,
    limit=3,
):
    """
      Return one mixed list of ordinary ads and eligible Tribe Boost posts.
      
      Ordinary-ad selection remains in the Superior Ads selector.
      Boost eligibility and scoring remain in boost_service.
      This service does not implement tracking or financial accounting.
    """
    placement = str(placement or "").strip().lower()
    
    if placement not in COMBINED_PLACEMENTS:
        raise ValueError("Unsupported combined advertising placement.")
    
    try:
        limit = int(limit)
    except (TypeError, ValueError, OverflowError):
        limit = 3
    
    limit = max(1, min(limit, 10))
    
    context = _build_user_context(user, placement)
    
    # 1. Select ordinary Superior Ads.
    try:
        ordinary_ads = select_ads(
            placement=placement,
            category=category,
            topic=topic,
            user_interests=context["user_interests"],
            user_age=context["user_age"],
            user_country=context["user_country"],
            limit=limit,
        )
    
        if not isinstance(ordinary_ads, list):
            ordinary_ads = []
    
    except Exception:
        logger.exception(
            "Could not select Superior Ads for placement %s.",
            placement,
        )
        ordinary_ads = []
    
    # 2. Retrieve Boost candidates through their existing strict filters.
    try:
        boost_candidates = get_boost_candidates_for_user(
            user=user,
            placement=placement,
            limit=limit,
            interest_map=context["user_interests"],
        )
    
    except Exception:
        logger.exception(
            "Could not retrieve Tribe Boost candidates for %s.",
            placement,
        )
        boost_candidates = []
    
    # 3. Combine into one list with explicit source markers.
    return select_combined_django_campaigns(
        advertising_campaigns=ordinary_ads,
        boost_candidates=boost_candidates,
        publisher="tribe",
        placement=placement,
        limit=limit,
    )