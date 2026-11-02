"""Central configuration for advertising allocation and delivery."""

DEFAULT_CURRENCY = "NGN"

# Reporting order only. This does not determine which platform
# receives its budget first.
DEFAULT_PLATFORM_ORDER = (
    "superior-news",
    "tribe",
)

# Cost per 1,000 impressions, in NGN.
CPM_RATES = {
    "superior-news": {
        "homepage_banner": 7000,
        "article_banner": 7000,
        "in_content": 7000,
        "sidebar": 7000,
    },
    "tribe": {
        "in_feed": 7000,
        "reels": 7000,
        "community_feed": 7000,
        "sports": 7000,
        "challenges": 7000,
    },
}

# False because pricing.targets may be the general price catalogue,
# rather than the advertiser's selected placements.
PRICING_TARGETS_ARE_SELECTED = False

# Pause an individual campaign/placement after its daily impression
# allowance has been reached.
PAUSE_ON_DAILY_IMPRESSION_LIMIT = True

# Nigeria's local timezone for campaign-day calculations.
CAMPAIGN_TIMEZONE = "Africa/Lagos"