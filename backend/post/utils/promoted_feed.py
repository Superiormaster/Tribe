import logging
from decimal import Decimal, InvalidOperation

from django.db.models import Prefetch

from post.models import Post
from ai.advertising.models import BoostCampaign
from ai.advertising.services.combined_ads_service import (
    get_combined_ads,
)
from ai.advertising.boost_rules.services.reservations import (
    reserve_boost_delivery,
)

logger = logging.getLogger(__name__)

SUPPORTED_PROMOTED_PLACEMENTS = {
    "in_feed",
    "community_feed",
    "reels",
}

BOOST_CAMPAIGN_TYPE = "tribe_boost"


def _positive_int(value):
    try:
        value = int(value)
    except (TypeError, ValueError):
        return None

    return value if value > 0 else None


def _safe_limit(value, default=3, maximum=10):
    try:
        value = int(value)
    except (TypeError, ValueError):
        value = default

    return max(1, min(value, maximum))


def _get_campaign_id(ad):
    if not isinstance(ad, dict):
        return None

    return _positive_int(
        ad.get("tribe_campaign_id", ad.get("id"))
    )


def _get_post_id(ad):
    if not isinstance(ad, dict):
        return None

    post_id = ad.get("tribe_post_id")

    if post_id is None:
        post_data = ad.get("post")

        if isinstance(post_data, dict):
            post_id = post_data.get("id")

    return _positive_int(post_id)


def _load_campaign_and_post(campaign_id, post_id):
    """
    Resolve the authoritative campaign and its actual Django Post.

    Do not trust the post ID supplied in the combined-ad dictionary
    without checking it against the campaign's database relationship.
    """
    campaign = (
        BoostCampaign.objects
        .select_related("post", "user")
        .filter(
            pk=campaign_id,
            post_id=post_id,
            status__in=[
                BoostCampaign.STATUS_SCHEDULED,
                BoostCampaign.STATUS_ACTIVE,
            ],
        )
        .first()
    )

    if campaign is None:
        return None, None

    post = campaign.post

    if post is None:
        return None, None

    if getattr(post, "is_deleted", False):
        return None, None

    if getattr(post, "is_rejected", False):
        return None, None

    if not getattr(post, "is_approved", True):
        return None, None

    if (
        getattr(post, "user_id", None) is not None
        and post.user_id != campaign.user_id
    ):
        return None, None

    return campaign, post


def _placement_post_is_eligible(
    post,
    placement,
    community=None,
):
    """
    Validate placement-specific restrictions for promoted posts.

    A paid Boost may appear in any eligible community feed, regardless
    of the community to which the original post belongs.
    """
    placement = str(placement or "").strip().lower()

    if placement == "reels":
        if getattr(post, "content_type", None) != "short_video":
            return False

        post_community = getattr(post, "community", None)

        if (
            post_community is not None
            and not getattr(post_community, "allow_reels", True)
        ):
            return False

    # Do not restrict a boosted post to its original community.
    return True


def _score(ad):
    for key in ("selection_score", "objective_score", "relevance_score"):
        try:
            value = Decimal(str(ad.get(key, 0)))
            if value.is_finite():
                return float(value)
        except (InvalidOperation, TypeError, ValueError):
            continue

    return 0.0


def get_promoted_feed_items(
    *,
    user,
    placement,
    community=None,
    limit=3,
    reserve_delivery=None,
):
    """
    Return real Tribe Post objects wrapped in feed-item dictionaries.

    reserve_delivery must be connected to a real, atomic reservation
    implementation before this adapter is used for production delivery.

    This function does not record impressions or deduct TRBC itself.
    """
    placement = str(placement or "").strip().lower()

    if placement not in SUPPORTED_PROMOTED_PLACEMENTS:
        return []

    if not user or not getattr(user, "is_authenticated", False):
        return []

    if reserve_delivery is None:
        logger.warning(
            "Boost delivery skipped: no reservation service configured."
        )
        return []

    limit = _safe_limit(limit)

    try:
        combined_ads = get_combined_ads(
            user=user,
            placement=placement,
            limit=min(limit * 5, 100),
        )
    
        logger.warning(
            "COMMUNITY BOOST DEBUG: user=%s placement=%s candidate_count=%s",
            getattr(user, "pk", None),
            placement,
            len(combined_ads) if isinstance(combined_ads, list) else "not-a-list",
        )
    
        for candidate in combined_ads or []:
            if isinstance(candidate, dict):
                logger.warning(
                    "COMMUNITY BOOST CANDIDATE: %s",
                    {
                        "campaign_type": candidate.get("campaign_type"),
                        "type": candidate.get("type"),
                        "id": candidate.get("id"),
                        "tribe_campaign_id": candidate.get("tribe_campaign_id"),
                        "tribe_post_id": candidate.get("tribe_post_id"),
                        "campaign_id": candidate.get("campaign_id"),
                        "post_id": candidate.get("post_id"),
                    },
                )
    
    except Exception:
        logger.exception(
            "Failed to select combined ads for placement %s.",
            placement,
        )
        return []

    promoted_items = []
    seen_campaign_ids = set()
    seen_post_ids = set()

    for ad in combined_ads or []:
        if not isinstance(ad, dict):
            continue

        campaign_id = _get_campaign_id(ad)
        post_id = _get_post_id(ad)

        if campaign_id is None or post_id is None:
            continue

        if campaign_id in seen_campaign_ids or post_id in seen_post_ids:
            continue

        campaign, post = _load_campaign_and_post(
            campaign_id,
            post_id,
        )

        if campaign is None or post is None:
            continue

        if not _placement_post_is_eligible(
            post,
            placement,
            community,
        ):
            continue

        try:
            reservation = reserve_delivery(
                user=user,
                campaign=campaign,
                post=post,
                placement=placement,
            )
        except Exception:
            logger.exception(
                "Boost reservation failed for campaign %s.",
                campaign_id,
            )
            continue
        
        if reservation is None:
            continue
        
        promoted_items.append({
            "type": "post",
            "data": post,
            "score": _score(ad),
            "created_at": post.created_at,
            "is_promoted": True,
            "promotion": {
                "type": "tribe_boost",
                "campaign_id": campaign.pk,
                "post_id": post.pk,
                "delivery_id": str(reservation.delivery_id),
                "placement": placement,
                "objective": campaign.objective,
                "tracking_system": "tribe",
                "tracking": {
                    "impression_event_id": str(
                        reservation.impression_event_id
                    ),
                    "qualified_view_event_id": str(
                        reservation.qualified_view_event_id
                    ),
                    "engagement_event_id": str(
                        reservation.engagement_event_id
                    ),
                },
            },
        })

        seen_campaign_ids.add(campaign.pk)
        seen_post_ids.add(post.pk)

        if len(promoted_items) >= limit:
            break

    return promoted_items

def get_superior_ad_feed_items(
    *,
    user,
    placement,
    community=None,
    limit=3,
):
    """
    Select ordinary Superior Ads campaigns for a Tribe feed.

    Ordinary ads:
      campaign_type = "advertising"
      tracking_system = "superior_ads"

    This function does not:
      - Select Tribe Boost posts for delivery.
      - Reserve Boost delivery capacity.
      - Deduct TRBC.
      - Change campaign budgets or statuses.

    Returns generic feed wrappers that can be merged with organic
    items and Tribe Boost promotions.
    """
    from ai.advertising.services.combined_ads_service import (
        get_combined_ads,
    )

    try:
        limit = max(0, int(limit))
    except (TypeError, ValueError, OverflowError):
        limit = 3

    if limit == 0:
        return []

    # Ask for extra candidates because the combined selector may also
    # return Boost candidates, which this function deliberately excludes.
    try:
        candidates = get_combined_ads(
            user=user,
            placement=placement,
            limit=max(limit * 5, 100),
        )
    except Exception:
        import logging

        logging.getLogger(__name__).exception(
            "Failed to select Superior Ads feed campaigns."
        )
        return []

    results = []
    seen_campaign_ids = set()

    for ad in candidates or []:
        if not isinstance(ad, dict):
            continue

        # Never treat a Tribe Boost campaign as an ordinary ad.
        if ad.get("campaign_type") != "advertising":
            continue

        if ad.get("tracking_system") != "superior_ads":
            continue

        if ad.get("publisher") != "tribe":
            continue

        if ad.get("status") != "active":
            continue

        # Ensure the campaign is appropriate for the requested placement.
        if ad.get("placement") != placement:
            continue

        campaign_id = ad.get("campaign_id") or ad.get("id")

        if campaign_id is None:
            continue

        try:
            campaign_id = int(campaign_id)
        except (TypeError, ValueError, OverflowError):
            continue

        if campaign_id in seen_campaign_ids:
            continue

        seen_campaign_ids.add(campaign_id)

        # Keep the existing Superior Ads tracking data intact.
        # Do not replace its tracking URLs with Tribe Boost event URLs.
        ad_data = dict(ad)
        ad_data["campaign_id"] = campaign_id
        ad_data["publisher"] = "tribe"
        ad_data["placement"] = placement
        ad_data["campaign_type"] = "advertising"
        ad_data["tracking_system"] = "superior_ads"

        results.append({
            "type": "superior_ad",
            "item_type": "superior_ad",
            "campaign_type": "advertising",
            "tracking_system": "superior_ads",
            "campaign_id": campaign_id,
            "data": ad_data,
        })

        if len(results) >= max(limit, 4):
          break

    return results