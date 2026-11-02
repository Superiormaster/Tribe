# referrals/urls.py

from django.urls import path

from referrals.views import (
    MyReferralCodeView,
    MyReferralCodeDetailsView,
    ReferralSummaryView,
    ReferralHistoryView,
    ReferralRewardsView,
    ValidateReferralCodeView,
)


app_name = "referrals"

urlpatterns = [
    path(
        "code/",
        MyReferralCodeView.as_view(),
        name="my-referral-code",
    ),
    path(
        "code/details/",
        MyReferralCodeDetailsView.as_view(),
        name="my-referral-code-details",
    ),
    path(
        "summary/",
        ReferralSummaryView.as_view(),
        name="referral-summary",
    ),
    path(
        "history/",
        ReferralHistoryView.as_view(),
        name="referral-history",
    ),
    path(
        "rewards/",
        ReferralRewardsView.as_view(),
        name="referral-rewards",
    ),
    path(
        "validate/",
        ValidateReferralCodeView.as_view(),
        name="validate-referral-code",
    ),
]