"""
Shared campaign normalization for Superior Ads and Tribe Boost.

Important boundaries:
- AdvertisingCampaign remains an NGN advertising campaign.
- TribeBoostCampaign remains a TRBC-funded Tribe Boost campaign.
- Tracking is not performed here.
- Payment is not performed here.
- Normalization does not decide whether a campaign is eligible to serve.

This module only converts supported campaign objects into a consistent
representation for the shared eligibility, AI, and delivery pipeline.
"""

from dataclasses import dataclass, field
from datetime import date, datetime
from decimal import Decimal, InvalidOperation
from typing import Any, Optional


CAMPAIGN_TYPE_ADVERTISING = "advertising"
CAMPAIGN_TYPE_TRIBE_BOOST = "tribe_boost"

SUPPORTED_OBJECTIVES = {
    "engagement",
    "reach",
    "traffic",
}

SUPPORTED_TRIBE_PLACEMENTS = {
    "in_feed",
    "community_feed",
    "reels",
    "challenges",
    "sports",
}


@dataclass(frozen=True)
class NormalizedCampaign:
    """
    Common, read-only representation of a campaign.

    campaign_type identifies the original campaign system.
    source_campaign_id identifies the original database record.
    tracking_system explicitly preserves tracking ownership.
    """

    campaign_type: str
    source_campaign_id: int
    reference: Optional[str]

    publisher: str
    status: str
    objective: Optional[str]

    currency: str
    budget: Decimal
    spent: Decimal

    start_date: Optional[date]
    end_date: Optional[date]

    placements: tuple[str, ...]

    audience_type: str
    audience_countries: tuple[str, ...]
    audience_tribes: tuple[str, ...]
    audience_age_min: Optional[int]
    audience_age_max: Optional[int]
    audience_gender: str

    title: str
    description: str
    content_text: str
    destination_url: Optional[str]

    impression_limit: Optional[int] = None
    click_limit: Optional[int] = None

    impressions: int = 0
    clicks: int = 0
    engagements: int = 0
    reach: int = 0

    tracking_system: str = ""
    metadata: dict[str, Any] = field(default_factory=dict)


class CampaignNormalizationError(ValueError):
    """Raised when a campaign cannot safely be normalized."""


def _text(value: Any, default: str = "") -> str:
    """Convert a value to trimmed text without returning 'None'."""
    if value is None:
        return default

    return str(value).strip()


def _decimal(value: Any, field_name: str) -> Decimal:
    """Convert a monetary value to Decimal without silently guessing."""
    try:
        result = Decimal(str(value))
    except (InvalidOperation, TypeError, ValueError):
        raise CampaignNormalizationError(
            f"Invalid monetary value for {field_name}."
        )

    if not result.is_finite() or result < 0:
        raise CampaignNormalizationError(
            f"{field_name} must be a finite, non-negative amount."
        )

    return result


def _optional_int(value: Any) -> Optional[int]:
    if value is None or value == "":
        return None

    try:
        return int(value)
    except (TypeError, ValueError):
        return None


def _date_value(value: Any) -> Optional[date]:
    """
    Normalize SQLAlchemy date/datetime values to dates.

    This intentionally does not convert time zones or decide campaign
    eligibility. Scheduling policy belongs in the eligibility service.
    """
    if isinstance(value, datetime):
        return value.date()

    if isinstance(value, date):
        return value

    if isinstance(value, str):
        value = value.strip()

        if not value:
            return None

        try:
            return date.fromisoformat(value[:10])
        except ValueError:
            return None

    return None


def _list_of_strings(value: Any) -> tuple[str, ...]:
    """Normalize list-like values while preserving numeric IDs."""
    if not isinstance(value, (list, tuple, set)):
        return ()

    return tuple(
        str(item).strip()
        for item in value
        if item is not None and str(item).strip()
    )


def _dict_value(value: Any) -> dict:
    return value if isinstance(value, dict) else {}


def normalize_advertising_campaign(
    campaign: Any,
    *,
    publisher: str,
    placement: str,
) -> NormalizedCampaign:
    """
    Normalize an existing Superior Ads AdvertisingCampaign.

    This function does not approve payment, validate advertiser payment,
    or record tracking events. Those checks must remain in their own
    existing services.
    """
    if campaign is None:
        raise CampaignNormalizationError(
            "Advertising campaign is missing."
        )

    request = getattr(campaign, "request", None)

    if request is None:
        raise CampaignNormalizationError(
            "Advertising campaign has no associated request."
        )

    campaign_id = getattr(campaign, "id", None)

    if campaign_id is None:
        raise CampaignNormalizationError(
            "Advertising campaign has no database ID."
        )

    audience = getattr(campaign, "audience", None)

    # Advertising audience structures may differ from Tribe Boost's
    # direct audience fields. Only read attributes known to exist;
    # target-specific filtering remains the eligibility service's job.
    audience_countries = _list_of_strings(
        getattr(audience, "countries", None)
    )
    audience_tribes = _list_of_strings(
        getattr(audience, "tribes", None)
    )

    raw_start = getattr(campaign, "start_date", None)
    raw_end = getattr(campaign, "end_date", None)

    start_date = _date_value(raw_start)
    end_date = _date_value(raw_end)

    if start_date and end_date and end_date < start_date:
        raise CampaignNormalizationError(
            "Advertising campaign end date precedes start date."
        )

    budget = _decimal(
        getattr(campaign, "budget", 0),
        "advertising budget",
    )

    # Do not infer spend from impressions. Use the campaign's actual
    # financial fields only if they exist.
    spent = _decimal(
        getattr(campaign, "spent", 0),
        "advertising spend",
    )

    content_text = " ".join(
        part
        for part in (
            _text(getattr(campaign, "name", None)),
            _text(getattr(campaign, "description", None)),
            _text(getattr(request, "name", None)),
            _text(getattr(request, "description", None)),
        )
        if part
    )

    return NormalizedCampaign(
        campaign_type=CAMPAIGN_TYPE_ADVERTISING,
        source_campaign_id=int(campaign_id),
        reference=_text(
            getattr(campaign, "reference", None)
        ) or None,

        publisher=_text(publisher).lower(),
        status=_text(getattr(campaign, "status", None)).lower(),
        objective=None,

        currency=_text(
            getattr(campaign, "currency", None),
            default="NGN",
        ).upper(),
        budget=budget,
        spent=spent,

        start_date=start_date,
        end_date=end_date,

        # The caller provides the requested placement. This is not
        # proof that the campaign targets that placement. The eligibility
        # service must verify the actual campaign targets.
        placements=(placement,),

        audience_type="custom",
        audience_countries=audience_countries,
        audience_tribes=audience_tribes,
        audience_age_min=_optional_int(
            getattr(audience, "age_min", None)
        ),
        audience_age_max=_optional_int(
            getattr(audience, "age_max", None)
        ),
        audience_gender=_text(
            getattr(audience, "gender", None),
            default="all",
        ).lower(),

        title=_text(getattr(campaign, "name", None)),
        description=_text(
            getattr(campaign, "description", None)
        ),
        content_text=content_text,
        destination_url=_text(
            getattr(campaign, "destination_url", None)
        ) or None,

        impression_limit=_optional_int(
            getattr(campaign, "impression_limit", None)
        ),
        click_limit=_optional_int(
            getattr(campaign, "click_limit", None)
        ),

        impressions=int(
            getattr(campaign, "impressions", 0) or 0
        ),
        clicks=int(
            getattr(campaign, "clicks", 0) or 0
        ),

        # AdvertisingCampaign does not currently expose all these
        # metrics in the model supplied, so don't invent values.
        engagements=0,
        reach=0,

        tracking_system="superior_ads",
        metadata={
            "format": _text(
                getattr(campaign, "format", None)
            ),
            "platform_scope": _text(
                getattr(campaign, "platform_scope", None)
            ),
            "ad_network": _text(
                getattr(campaign, "ad_network", None)
            ),
        },
    )


def normalize_tribe_boost_campaign(
    campaign: Any,
    *,
    publisher: str = "tribe",
    placement: Optional[str] = None,
) -> NormalizedCampaign:
    """
      Normalize a Django BoostCampaign into the shared representation.
      
      Uses the actual BoostCampaign model fields.
      Does not perform payment verification, audience checks, delivery
      accounting, tracking, or AI ranking.
    """
    if campaign is None:
        raise CampaignNormalizationError(
            "Tribe Boost campaign is missing."
        )
    
    campaign_id = getattr(campaign, "pk", None)
    
    if campaign_id is None:
        raise CampaignNormalizationError(
            "Tribe Boost campaign has no database ID."
        )
    
    currency = _text(
        getattr(campaign, "currency", None),
        default="TRBC",
    ).upper()
    
    if currency != "TRBC":
        raise CampaignNormalizationError(
            "Tribe Boost campaigns must use TRBC."
        )
    
    objective = _text(
        getattr(campaign, "objective", None)
    ).lower()
    
    if objective not in SUPPORTED_OBJECTIVES:
        raise CampaignNormalizationError(
            "Unsupported Tribe Boost objective."
        )
    
    budget = _decimal(
        getattr(campaign, "budget_trbc", None),
        "Tribe Boost budget",
    )
    
    spent = _decimal(
        getattr(campaign, "spent_trbc", None),
        "Tribe Boost spend",
    )
    
    if spent > budget:
        raise CampaignNormalizationError(
            "Tribe Boost spending exceeds its budget."
        )
    
    post = getattr(campaign, "post", None)

    if post is None:
        raise CampaignNormalizationError(
            "Tribe Boost has no associated post."
        )
    
    if getattr(post, "is_deleted", False):
        raise CampaignNormalizationError(
            "Cannot normalize a Boost campaign with a deleted post."
        )
    
    if not getattr(post, "is_approved", False):
        raise CampaignNormalizationError(
            "Cannot normalize a Boost campaign with an unapproved post."
        )
    
    if getattr(post, "is_rejected", False):
        raise CampaignNormalizationError(
            "Cannot normalize a Boost campaign with a rejected post."
        )
    
    start_date = _date_value(
        getattr(campaign, "start_date", None)
    )
    end_date = _date_value(
        getattr(campaign, "end_date", None)
    )
    
    if start_date is None or end_date is None:
        raise CampaignNormalizationError(
            "Tribe Boost campaign has an invalid schedule."
        )
    
    if end_date < start_date:
        raise CampaignNormalizationError(
            "Tribe Boost campaign end date precedes start date."
        )
    
    audience_type = _text(
        getattr(campaign, "audience_type", None),
        default="all",
    ).lower()
    
    if audience_type not in {"all", "custom"}:
        raise CampaignNormalizationError(
            "Unsupported Tribe Boost audience type."
        )
    
    audience_gender = _text(
        getattr(campaign, "audience_gender", None),
        default="all",
    ).lower() or "all"
    
    audience_age_min = _optional_int(
        getattr(campaign, "audience_age_min", None)
    )
    audience_age_max = _optional_int(
        getattr(campaign, "audience_age_max", None)
    )
    
    if (
        audience_age_min is not None
        and audience_age_max is not None
        and audience_age_min > audience_age_max
    ):
        raise CampaignNormalizationError(
            "Tribe Boost minimum age exceeds maximum age."
        )
    
    delivery_metadata = getattr(
        campaign, "delivery_metadata", None
    )
    delivery_config = getattr(
        campaign, "delivery_config", None
    )
    ai_instructions = getattr(
        campaign, "ai_instructions", None
    )
    
    delivery_metadata = (
        dict(delivery_metadata)
        if isinstance(delivery_metadata, dict)
        else {}
    )
    delivery_config = (
        dict(delivery_config)
        if isinstance(delivery_config, dict)
        else {}
    )
    ai_instructions = (
        dict(ai_instructions)
        if isinstance(ai_instructions, dict)
        else {}
    )
    
    content_type = _text(
        getattr(post, "content_type", None)
    ).lower()
    
    if content_type not in {
        "text", "image", "short_video", "long_video"
    }:
        raise CampaignNormalizationError(
            "Unsupported Tribe post content type."
        )
    
    # Reels placement is only a candidate for short videos.
    # Community-specific reel restrictions are checked separately.
    placements = (
        "in_feed",
        "community_feed",
        "reels",
    ) if content_type == "short_video" else (
        "in_feed",
        "community_feed",
    )
    
    post_text = _text(getattr(post, "caption", None))
    
    media_items = []
    for media in post.media_files.all():
        media_items.append({
            "url": _text(getattr(media, "file", None)),
            "thumbnail": _text(getattr(media, "thumbnail", None)),
            "media_type": _text(getattr(media, "media_type", None)),
            "order": getattr(media, "order", 0),
        })
    
    community = getattr(post, "community", None)
    tribe = getattr(community, "tribe", None) if community else None
    
    return NormalizedCampaign(
        campaign_type=CAMPAIGN_TYPE_TRIBE_BOOST,
        source_campaign_id=int(campaign.pk),
        reference=str(campaign.pk),
    
        publisher="tribe",
        status=_text(campaign.status).lower(),
        objective=_text(campaign.objective).lower(),
    
        currency="TRBC",
        budget=_decimal(campaign.budget_trbc, "Tribe Boost budget"),
        spent=_decimal(campaign.spent_trbc, "Tribe Boost spend"),
    
        start_date=start_date,
        end_date=end_date,
    
        placements=placements,
    
        audience_type=audience_type,
        audience_countries=_list_of_strings(
            campaign.audience_countries
        ),
        audience_tribes=_list_of_strings(
            campaign.audience_tribes
        ),
        audience_age_min=audience_age_min,
        audience_age_max=audience_age_max,
        audience_gender=audience_gender,
    
        title=_text(delivery_metadata.get("title")),
        description=_text(
            delivery_metadata.get("description")
        ),
        content_text=post_text,
        destination_url=None,
    
        impression_limit=None,
        click_limit=None,
        impressions=0,
        clicks=0,
        engagements=0,
        reach=0,
    
        tracking_system="tribe",
        metadata={
            "post_id": campaign.post_id,
            "user_id": campaign.user_id,
            "content_type": content_type,
            "post_community_id": getattr(post, "community_id", None),
            "post_media": media_items,
            "tribe_id": getattr(tribe, "pk", None),
            "tribe_allows_reels": (
                getattr(tribe, "allow_reels", False)
                if tribe is not None
                else False
            ),
            "delivery_metadata": delivery_metadata,
            "delivery_config": delivery_config,
            "ai_instructions": ai_instructions,
            "payment_transaction_id": (
                _text(campaign.payment_transaction_id) or None
            ),
            "paid_at": (
                campaign.paid_at.isoformat()
                if campaign.paid_at
                else None
            ),
        },
    )


def normalize_campaign(
    campaign: Any,
    *,
    campaign_type: str,
    publisher: str,
    placement: str,
) -> NormalizedCampaign:
    """
    Explicit dispatcher for the shared campaign pipeline.

    Callers must specify the campaign type. We intentionally avoid
    guessing campaign identity from field names because both campaign
    models can evolve independently.
    """
    campaign_type = _text(campaign_type).lower()

    if campaign_type == CAMPAIGN_TYPE_ADVERTISING:
        return normalize_advertising_campaign(
            campaign,
            publisher=publisher,
            placement=placement,
        )

    if campaign_type == CAMPAIGN_TYPE_TRIBE_BOOST:
        return normalize_tribe_boost_campaign(
            campaign,
            publisher=publisher,
            placement=placement,
        )

    raise CampaignNormalizationError(
        f"Unsupported campaign type: {campaign_type or 'missing'}."
    )