from django.urls import path

from .views import (
    ApplyFoundingCreatorView,
    MyFoundingCreatorStatusView,
    AdminFoundingApplicationsView,
    ApproveFoundingCreatorView,
    RejectFoundingCreatorView,
    FoundingCreatorsListView,
    IsFoundingCreatorView,
)


urlpatterns = [

    path(
        "apply/",
        ApplyFoundingCreatorView.as_view(),
        name="founding-creator-apply",
    ),

    path(
        "me/",
        MyFoundingCreatorStatusView.as_view(),
        name="founding-creator-me",
    ),

    path(
        "applications/",
        AdminFoundingApplicationsView.as_view(),
        name="founding-creator-applications",
    ),

    path(
        "applications/<int:application_id>/approve/",
        ApproveFoundingCreatorView.as_view(),
        name="founding-creator-approve",
    ),

    path(
        "applications/<int:application_id>/reject/",
        RejectFoundingCreatorView.as_view(),
        name="founding-creator-reject",
    ),

    path(
        "check/<int:user_id>/",
        IsFoundingCreatorView.as_view(),
        name="check-founding-creator",
    ),

    path(
        "creators/",
        FoundingCreatorsListView.as_view(),
        name="founding-creators-list",
    ),

]