from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import (
    NotFound,
    ValidationError,
)

from wallets.premium.models import (
    PremiumPlan,
    PremiumSubscription,
)

from wallets.premium.selectors.premium import (
    get_active_premium_plans,
    get_user_active_premium_subscription,
)

from datetime import timedelta


def list_premium_plans():
    return get_active_premium_plans()


def get_premium_plan(plan_id):
    try:
        return PremiumPlan.objects.get(
            id=plan_id,
            is_active=True,
        )
    except PremiumPlan.DoesNotExist:
        raise NotFound("Premium plan not found.")


def get_current_subscription(user):
    return get_user_active_premium_subscription(user)


@transaction.atomic
def cancel_premium_subscription(user):
    """
    Cancel the user's current subscription.

    This marks the subscription cancelled but does not shorten
    its already-paid period. Access checks should continue to
    use the status and current_period_end according to your
    chosen cancellation policy.
    """
    subscription = (
        PremiumSubscription.objects
        .select_for_update()
        .filter(
            user=user,
            status=PremiumSubscription.STATUS_ACTIVE,
            current_period_end__gt=timezone.now(),
        )
        .order_by("-current_period_end")
        .first()
    )

    if not subscription:
        raise ValidationError(
            "You do not have an active Tribe Premium subscription."
        )

    subscription.status = PremiumSubscription.STATUS_CANCELLED
    subscription.cancelled_at = timezone.now()

    subscription.save(
        update_fields=[
            "status",
            "cancelled_at",
            "updated_at",
        ]
    )

    return subscription

@transaction.atomic
def activate_premium_subscription(
    *,
    user,
    plan,
    period_start,
    period_end,
    payment_provider,
    provider_reference,
):
    """
    Call only after the payment has been verified server-side.

    The payment verification handler must also prevent the same
    provider reference from being processed more than once.
    """
    if period_end <= period_start:
        raise ValidationError("Invalid subscription period.")

    return PremiumSubscription.objects.create(
        user=user,
        plan=plan,
        status=PremiumSubscription.STATUS_ACTIVE,
        started_at=period_start,
        current_period_start=period_start,
        current_period_end=period_end,
        payment_provider=payment_provider,
        provider_reference=provider_reference,
    )

