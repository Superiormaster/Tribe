"""
Tribe Boost tracking integration.

Responsibilities:

- Generate event IDs for impression, qualified-view and engagement events.
- Prepare tracking metadata for Django-native Boost campaigns.
- Leave event recording and financial accounting to Django's
  track_boost_event() service.
- Never send Boost tracking events to Superior Ads / Flask.

Preparing tracking metadata does not record an event or spend TRBC.
The client must submit an impression event only after the impression
meets Tribe's viewability criteria.
"""

from uuid import uuid4

SUPPORTED_PUBLISHER = "tribe_boost"

SUPPORTED_EVENTS = {
    "impression",
    "qualified_view",
    "engagement",
}

def create_boost_event_id():
    """Generate a UUID for one logical tracking event."""
    return str(uuid4())

def _positive_int(value):
    """Return a positive integer, or None for an invalid value."""
    try:
      value = int(value)
    except (TypeError, ValueError):
      return None
    
    return value if value > 0 else None

def normalize_boost_campaign_id(campaign):
    """
      Extract the Django BoostCampaign primary key.
      
      The combined selector returns the Django campaign ID in `id`.
      `tribe_campaign_id` is also accepted for compatibility.
    """
    if not isinstance(campaign, dict):
        return None
    
    campaign_id = campaign.get("tribe_campaign_id")
    
    if campaign_id is None:
        campaign_id = campaign.get("id")
    
    return _positive_int(campaign_id)

def normalize_boost_post_id(campaign):
    """Extract the associated Tribe post ID."""
    if not isinstance(campaign, dict):
        return None
    
    post_id = campaign.get("tribe_post_id")
    
    if post_id is None:
        post = campaign.get("post")
    
        if isinstance(post, dict):
            post_id = post.get("id")
    
    return _positive_int(post_id)

def prepare_boost_tracking(campaign):
    """
      Prepare client tracking metadata for a Django BoostCampaign.
      
      This function performs no network requests and records no events.
      
      The returned event IDs must be reused for retries of the same
      logical event. Do not generate a replacement ID for a retry.
    """
    if not isinstance(campaign, dict):
        return None
    
    campaign_id = normalize_boost_campaign_id(campaign)
    post_id = normalize_boost_post_id(campaign)
    
    if campaign_id is None or post_id is None:
        return None
    
    return {
        "source": SUPPORTED_PUBLISHER,
        "tracking_system": "tribe",
        "campaign_type": "tribe_boost",
        "campaign_id": campaign_id,
        "campaign_reference": str(campaign_id),
        "tribe_campaign_id": campaign_id,
        "tribe_post_id": post_id,
        "impression_event_id": create_boost_event_id(),
        "qualified_view_event_id": create_boost_event_id(),
        "engagement_event_id": create_boost_event_id(),
        "enabled": True,
        "events_endpoint": "/api/advertising/boost/events/",
    }