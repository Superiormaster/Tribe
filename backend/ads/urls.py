from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import (
    PublicAdListView,
    PublicAdDetailView,
    AdClickView,
    AdminAdViewSet,
)


router = DefaultRouter()

router.register(
    r"admin/ads",
    AdminAdViewSet,
    basename="admin-ads"
)


urlpatterns = [

    # Public APIs
    path(
        "ads/",
        PublicAdListView.as_view(),
        name="public-ads"
    ),

    path(
        "ads/<int:ad_id>/",
        PublicAdDetailView.as_view(),
        name="public-ad-detail"
    ),

    path(
        "ads/<int:ad_id>/click/",
        AdClickView.as_view(),
        name="ad-click"
    ),

    # Admin APIs
    path(
        "",
        include(router.urls)
    ),

]