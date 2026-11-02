from django.db.models import Prefetch

from wallets.premium.models import (
    CreatorPremium,
    CreatorPremiumItem,
    CreatorPremiumPurchase,
    CreatorSubscription,
)


def get_published_creator_premiums():
    return (
        CreatorPremium.objects
        .filter(status=CreatorPremium.STATUS_PUBLISHED)
        .select_related("creator")
        .prefetch_related(
            Prefetch(
                "items",
                queryset=CreatorPremiumItem.objects.select_related("post"),
            )
        )
        .order_by("-published_at", "-created_at")
    )


def get_creator_premiums(creator):
    return (
        CreatorPremium.objects
        .filter(creator=creator)
        .prefetch_related("items")
        .order_by("-created_at")
    )


def get_creator_premium_by_id(premium_id):
    return (
        CreatorPremium.objects
        .filter(
            id=premium_id,
            status=CreatorPremium.STATUS_PUBLISHED,
        )
        .select_related("creator")
        .prefetch_related("items")
        .first()
    )


def user_has_purchased_premium(user, premium):
    if not user or not user.is_authenticated:
        return False

    return CreatorPremiumPurchase.objects.filter(
        buyer=user,
        premium=premium,
        status=CreatorPremiumPurchase.STATUS_PAID,
    ).exists()


def user_has_creator_subscription(user, creator):
    if not user or not user.is_authenticated:
        return False

    from django.utils import timezone

    return CreatorSubscription.objects.filter(
        subscriber=user,
        creator=creator,
        status="active",
        current_period_end__gt=timezone.now(),
    ).exists()


def user_can_access_creator_premium(user, premium):
    """
    Creator access is granted to:
    - the creator who owns the product;
    - a user who purchased it;
    - a user with an active subscription to the creator.
    """
    if not user or not user.is_authenticated:
        return False

    if premium.creator_id == user.id:
        return True

    if user_has_purchased_premium(user, premium):
        return True

    return user_has_creator_subscription(user, premium.creator)