from django.urls import path

from wallets.premium.view.premium import (
    PremiumPlanListView,
    MyPremiumSubscriptionView,
    CancelPremiumSubscriptionView,
)

from wallets.premium.view.creator_premium import (
    CreatorPremiumListView,
    MyCreatorPremiumListCreateView,
    CreatorPremiumDetailView,
    UpdateMyCreatorPremiumView,
    PublishMyCreatorPremiumView,
    CreatorPremiumAccessCheckView,
    CreatorPremiumContentAccessView,
    CreatorPremiumContentListCreateView,
    CreatorPremiumContentDeleteView,
    CreatorPremiumPurchasesView,
)

from wallets.premium.view.payments import (
    StartTribePremiumCheckoutView,
    TribePremiumTRBCQuoteView,
)

from wallets.premium.view.creator_premium_checkout import (
    CreatorPremiumTRBCQuoteView,
    PurchaseCreatorPremiumWithTRBCView,
)

from wallets.views import TribePremiumBankTransferView, CreatorPremiumBankTransferView


urlpatterns = [
    # Tribe Premium
    path(
        "premium/plans/",
        PremiumPlanListView.as_view(),
        name="premium-plan-list",
    ),
    path(
        "premium/subscription/",
        MyPremiumSubscriptionView.as_view(),
        name="my-premium-subscription",
    ),
    path(
        "premium/subscription/cancel/",
        CancelPremiumSubscriptionView.as_view(),
        name="cancel-premium-subscription",
    ),
    path(
        "premium/trbc-quote/",
        TribePremiumTRBCQuoteView.as_view(),
        name="tribe-premium-trbc-quote",
    ),
    path(
        "premium/transfer/",
        TribePremiumBankTransferView.as_view(),
    ),

    # Creator Premium
    path(
        "creator-premium/",
        CreatorPremiumListView.as_view(),
        name="creator-premium-list",
    ),
    path(
        "creator-premium/mine/",
        MyCreatorPremiumListCreateView.as_view(),
        name="my-creator-premium-list-create",
    ),
    path(
        "creator-premium/<int:premium_id>/",
        CreatorPremiumDetailView.as_view(),
        name="creator-premium-detail",
    ),
    path(
        "creator-premium/<int:premium_id>/content/",
        CreatorPremiumContentListCreateView.as_view(),
        name="creator-premium-content-list-create",
    ),
    path(
        "creator-premium/<int:premium_id>/content/<int:item_id>/",
        CreatorPremiumContentDeleteView.as_view(),
        name="creator-premium-content-delete",
    ),
    path(
        "creator-premium/<int:premium_id>/edit/",
        UpdateMyCreatorPremiumView.as_view(),
        name="update-my-creator-premium",
    ),
    path(
        "creator-premium/<int:premium_id>/publish/",
        PublishMyCreatorPremiumView.as_view(),
        name="publish-my-creator-premium",
    ),
    path(
        "creator-premium/purchases/",
        CreatorPremiumPurchasesView.as_view(),
        name="creator-premium-purchases",
    ),
    path(
        "creator-premium/transfer/",
        CreatorPremiumBankTransferView.as_view(),
    ),
    path(
        "creator-premium/<int:premium_id>/access/",
        CreatorPremiumAccessCheckView.as_view(),
        name="creator-premium-access-check",
    ),

    # Premium checkout and payment verification
    path(
        "premium/checkout/",
        StartTribePremiumCheckoutView.as_view(),
        name="premium-checkout",
    ),

    path(
        "creator-premium/trbc-quote/",
        CreatorPremiumTRBCQuoteView.as_view(),
        name="creator-premium-trbc-quote",
    ),
  
    path(
        "creator-premium/purchase-trbc/",
        PurchaseCreatorPremiumWithTRBCView.as_view(),
        name="creator-premium-purchase-trbc",
    ),

    path(
        "creator-premium/<int:premium_id>/view-content/",
        CreatorPremiumContentAccessView.as_view(),
        name="creator-premium-view-content",
    ),
]