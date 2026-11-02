from django.urls import path
from rest_framework.routers import DefaultRouter
from .boost_view import (
    my_boost_campaigns,
    boost_campaign_analytics,
)
from .views import (
    confirm_boost_payment,
    create_boost,
    boost_detail,
    update_boost,
    CampaignAdInteractionViewSet,
)
from ai.advertising.boost_tracking_views import (
    TribeBoostTrackingView,
)
from ai.advertising.external_tracking_views import (
    track_external_ad_impression,
    track_external_ad_click,
)
from ai.advertising.External.views import serve_ads, serve_combined_ads

router = DefaultRouter()
router.register(
    r"campaign-ad-interactions",
    CampaignAdInteractionViewSet,
    basename="campaign-ad-interactions",
)

urlpatterns = [
    path(
        "boosts/",
        create_boost,
        name="create-boost",
    ),
    path(
        "boosts/<int:boost_id>/",
        boost_detail,
        name="boost-detail",
    ),
    path(
        "advertising/boosts/<int:boost_id>/update/",
        update_boost,
        name="boost-update",
    ),
    path(
        "boosts/<int:boost_id>/confirm/",
        confirm_boost_payment,
        name="confirm-boost-payment",
    ),
    path(
        "serve",
        serve_ads,
        name="serve_ads",
    ),

    path(
        "ads/combined/",
        serve_combined_ads,
        name="serve_combined_ads",
    ),

    path(
        "boosts/mine/",
        my_boost_campaigns,
        name="my-boost-campaigns",
    ),

    path(
        "boosts/<int:campaign_id>/analytics/",
        boost_campaign_analytics,
        name="boost-campaign-analytics",
    ),

    path(
        "boost/events/",
        TribeBoostTrackingView.as_view(),
        name="tribe-boost-track-event",
    ),

    path(
        "tracking/impression/",
        track_external_ad_impression,
        name="external-ad-impression",
    ),
    path(
        "tracking/click/<str:campaign_id>/",
        track_external_ad_click,
        name="external-ad-click",
    ),
]

urlpatterns += router.urls