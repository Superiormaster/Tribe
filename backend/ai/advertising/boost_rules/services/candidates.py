from datetime import date

from django.utils import timezone

from ai.advertising.models import BoostCampaign

from .cache import (
    boost_cache_get,
    boost_cache_set,
    get_boost_cache_version,
)
from ai.advertising.boost_rules.constants import (
    BOOST_CAMPAIGN_CACHE_TTL_SECONDS,
    BOOST_CACHE_KEY_PREFIX,
    BOOST_OBJECTIVE_METRICS,
)
from .delivery import (
    campaign_delivery_limits,
    campaign_is_deliverable,
)


def _cache_key(today):
    version = get_boost_cache_version()

    return (
        f"{BOOST_CACHE_KEY_PREFIX}:"
        f"v{version}:candidates:{today.isoformat()}"
    )


def serialize_boost_campaign(campaign, today):
    limits = campaign_delivery_limits(
        campaign,
        today=today,
    )

    post = campaign.post

    # Adapt these attributes to your actual Post model.
    post_data = {
        "id": post.pk,
        "text": getattr(post, "text", ""),
        "caption": getattr(post, "caption", ""),
        "media_url": getattr(post, "media_url", None),
    }

    return {
        "source": "tribe_boost",
        "campaign_id": campaign.pk,
        "tribe_campaign_id": campaign.pk,
        "tribe_user_id": campaign.user_id,
        "tribe_post_id": campaign.post_id,
        "objective": campaign.objective,
        "objective_metric": BOOST_OBJECTIVE_METRICS.get(
            campaign.objective
        ),
        "currency": campaign.currency,
        "budget_trbc": str(campaign.budget_trbc),
        "spent_trbc": str(campaign.spent_trbc),
        "start_date": campaign.start_date.isoformat(),
        "end_date": campaign.end_date.isoformat(),
        "audience": {
            "type": campaign.audience_type,
            "countries": campaign.audience_countries or [],
            "tribes": campaign.audience_tribes or [],
            "age_min": campaign.audience_age_min,
            "age_max": campaign.audience_age_max,
            "gender": campaign.audience_gender,
        },
        "post": post_data,
        "delivery": limits,
        "delivery_config": campaign.delivery_config or {},
        "delivery_metadata": campaign.delivery_metadata or {},
        "ai_instructions": campaign.ai_instructions or {},
    }


def get_boost_candidates(today=None, use_cache=True):
    today = today or timezone.localdate()
    key = _cache_key(today)

    if use_cache:
        cached = boost_cache_get(key)

        if cached is not None:
            return cached

    queryset = (
        BoostCampaign.objects
        .filter(
            currency="TRBC",
            status__in=["accepted", "scheduled", "active"],
            start_date__lte=today,
            end_date__gte=today,
        )
        .select_related("post", "user")
        .order_by("created_at")
    )

    campaigns = []

    for campaign in queryset.iterator(chunk_size=200):
        eligible, _reason = campaign_is_deliverable(
            campaign,
            today=today,
        )

        if eligible:
            campaigns.append(
                serialize_boost_campaign(campaign, today)
            )

    result = {
        "success": True,
        "source": "tribe_boost",
        "date": today.isoformat(),
        "count": len(campaigns),
        "campaigns": campaigns,
    }

    if use_cache:
        boost_cache_set(
            key,
            result,
            timeout=BOOST_CAMPAIGN_CACHE_TTL_SECONDS,
        )

    return result