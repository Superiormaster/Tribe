from datetime import timedelta
from decimal import Decimal
from uuid import UUID

from django.db import transaction
from django.db.models import Sum
from django.utils import timezone

from ai.advertising.models import (
    BoostCampaign,
    TribeBoostDailyDelivery,
    TribeBoostReservation,
)
from ai.advertising.boost_rules.constants import (
    BOOST_CURRENCY,
    BOOST_ENFORCE_DAILY_LIMIT,
    BOOST_STOP_WHEN_BUDGET_EXHAUSTED,
)
from ai.advertising.boost_rules.services.delivery import (
    as_decimal,
    daily_impression_limit,
    total_budget_impression_limit,
    billable_impression_cost,
)

from wallets.tribe_coins.models import PostBoost


RESERVATION_TTL_SECONDS = 300

SUPPORTED_PLACEMENTS = {
    "in_feed",
    "community_feed",
    "reels",
}


def reserve_boost_delivery(
    *,
    user,
    campaign,
    post,
    placement,
):
    """
    Atomically reserve one delivery opportunity.

    This function:
    - Does not record an impression.
    - Does not deduct TRBC.
    - Does not increase campaign spend.
    - Respects daily and total impression limits.
    - Respects campaign and PostBoost budgets.
    - Returns a reservation that can be confirmed by the frontend.
    """

    if not user or not user.is_authenticated:
        return None

    placement = str(placement or "").strip().lower()

    if placement not in SUPPORTED_PLACEMENTS:
        return None

    campaign_id = getattr(campaign, "pk", None)
    post_id = getattr(post, "pk", None)

    if not campaign_id or not post_id:
        return None

    now = timezone.now()
    today = timezone.localdate()

    with transaction.atomic():

        # Serializes reservations for this campaign.
        locked_campaign = (
            BoostCampaign.objects
            .select_for_update()
            .select_related("post", "user")
            .filter(pk=campaign_id)
            .first()
        )

        if locked_campaign is None:
            return None

        if locked_campaign.post_id != post_id:
            return None

        if locked_campaign.user_id != getattr(
            post, "user_id", None
        ):
            return None

        if locked_campaign.user_id != getattr(
            campaign, "user_id", None
        ):
            return None

        if locked_campaign.currency != BOOST_CURRENCY:
            return None

        if locked_campaign.status not in (
            BoostCampaign.STATUS_SCHEDULED,
            BoostCampaign.STATUS_ACTIVE,
        ):
            return None

        if (
            not locked_campaign.start_date
            or not locked_campaign.end_date
            or not (
                locked_campaign.start_date
                <= today
                <= locked_campaign.end_date
            )
        ):
            return None

        if (
            not locked_campaign.payment_transaction_id
            or not locked_campaign.paid_at
        ):
            return None

        if getattr(post, "is_deleted", False):
            return None

        if getattr(post, "is_rejected", False):
            return None

        if not getattr(post, "is_approved", True):
            return None

        budget = as_decimal(locked_campaign.budget_trbc)
        spent = as_decimal(locked_campaign.spent_trbc)

        if budget <= 0 or spent < 0 or spent > budget:
            return None

        if (
            BOOST_STOP_WHEN_BUDGET_EXHAUSTED
            and spent >= budget
        ):
            return None

        if placement == "reels":
            if getattr(actual_post, "content_type", None) != "short_video":
                return None

            post_community = getattr(actual_post, "community", None)

            if (
                post_community is not None
                and not getattr(post_community, "allow_reels", True)
            ):
                return None
  
        # Lock the existing delivery record.
        post_boost = (
            PostBoost.objects
            .select_for_update()
            .filter(campaign_id=locked_campaign.pk)
            .first()
        )

        if post_boost is None:
            return None

        if post_boost.post_id != locked_campaign.post_id:
            return None

        if post_boost.user_id != locked_campaign.user_id:
            return None

        if post_boost.currency != locked_campaign.currency:
            return None

        if post_boost.status != PostBoost.STATUS_ACTIVE:
            return None

        if (
            as_decimal(post_boost.spent) < 0
            or as_decimal(post_boost.spent)
            > as_decimal(post_boost.budget)
        ):
            return None

        TribeBoostReservation.objects.filter(
            campaign=locked_campaign,
            status=TribeBoostReservation.STATUS_RESERVED,
            expires_at__lte=now,
        ).update(
            status=TribeBoostReservation.STATUS_EXPIRED,
        )

        active_reservations = TribeBoostReservation.objects.filter(
            campaign=locked_campaign,
            status=TribeBoostReservation.STATUS_RESERVED,
            expires_at__gt=now,
        )

        # Return the existing valid reservation for a repeated request.
        existing_reservation = (
            active_reservations
            .filter(
                tribe_user_id=user.pk,
                delivery_date=today,
                placement=placement,
                post_id=post_id,
            )
            .order_by("-created_at")
            .first()
        )

        if existing_reservation is not None:
            return existing_reservation

        # Create the daily accounting row if necessary, then lock it.
        daily, _created = (
            TribeBoostDailyDelivery.objects.get_or_create(
                campaign=locked_campaign,
                delivery_date=today,
                defaults={
                    "impressions": 0,
                    "qualified_views": 0,
                    "engagements": 0,
                    "spend_trbc": Decimal("0"),
                },
            )
        )

        daily = (
            TribeBoostDailyDelivery.objects
            .select_for_update()
            .get(pk=daily.pk)
        )

        actual_total = (
            TribeBoostDailyDelivery.objects
            .filter(campaign=locked_campaign)
            .aggregate(total=Sum("impressions"))["total"]
            or 0
        )

        active_total_reservations = active_reservations.count()

        total_limit = total_budget_impression_limit(
            locked_campaign
        )

        # Actual impressions plus outstanding reservations must fit.
        if actual_total + active_total_reservations >= total_limit:
            return None

        daily_reservations = active_reservations.filter(
            delivery_date=today,
        ).count()

        if BOOST_ENFORCE_DAILY_LIMIT:
            daily_limit = daily_impression_limit(
                locked_campaign
            )

            if daily.impressions + daily_reservations >= daily_limit:
                return None

        impression_cost = billable_impression_cost(1)

        # Include other unexpired reservations when protecting the
        # remaining campaign and PostBoost budgets.
        reserved_cost = (
            Decimal(active_total_reservations)
            * impression_cost
        )

        if spent + reserved_cost + impression_cost > budget:
            return None

        post_boost_budget = as_decimal(post_boost.budget)
        post_boost_spent = as_decimal(post_boost.spent)

        if (
            post_boost_spent
            + reserved_cost
            + impression_cost
            > post_boost_budget
        ):
            return None

        # Only after every check succeeds do we create the reservation.
        return TribeBoostReservation.objects.create(
            campaign=locked_campaign,
            post=locked_campaign.post,
            tribe_user_id=user.pk,
            placement=placement,
            delivery_date=today,
            status=TribeBoostReservation.STATUS_RESERVED,
            expires_at=now + timedelta(
                seconds=RESERVATION_TTL_SECONDS
            ),
        )