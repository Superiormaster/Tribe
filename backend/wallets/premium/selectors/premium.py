from django.utils import timezone

from wallets.premium.models import (
    PremiumPlan,
    PremiumSubscription,
)


def get_active_premium_plans():
    return PremiumPlan.objects.filter(
        is_active=True,
    ).order_by("price")


def get_user_active_premium_subscription(user):
    """
    Return the user's currently valid Tribe Premium subscription,
    or None if the user does not have one.
    """
    now = timezone.now()

    return (
        PremiumSubscription.objects
        .filter(
            user=user,
            status__in=[
                PremiumSubscription.STATUS_ACTIVE,
                PremiumSubscription.STATUS_CANCELLED,
            ],
            current_period_end__gt=now,
        )
        .select_related("plan")
        .order_by("-current_period_end")
        .first()
    )


def user_has_tribe_premium(user):
    if not user or not user.is_authenticated:
        return False

    return get_user_active_premium_subscription(user) is not None