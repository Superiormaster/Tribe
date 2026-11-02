from datetime import date
from decimal import Decimal
from uuid import UUID

from django.db import IntegrityError, transaction
from django.db.models import F, Sum
from django.utils import timezone

from ai.advertising.models import (
    BoostCampaign,
    TribeBoostDailyDelivery,
    TribeBoostEvent,
    TribeBoostReach,
    TribeBoostReservation,
)
from wallets.tribe_coins.models import PostBoost

from ai.advertising.boost_rules.constants import (
    BOOST_CURRENCY,
    BOOST_ENFORCE_DAILY_LIMIT,
    BOOST_MINIMUM_BUDGET,
    BOOST_OBJECTIVES,
    BOOST_STOP_WHEN_BUDGET_EXHAUSTED,
)
from .delivery import (
    as_decimal,
    billable_impression_cost,
    daily_impression_limit,
    money,
    total_budget_impression_limit,
)


EVENT_IMPRESSION = "impression"
EVENT_QUALIFIED_VIEW = "qualified_view"
EVENT_ENGAGEMENT = "engagement"

SUPPORTED_EVENTS = {
    EVENT_IMPRESSION,
    EVENT_QUALIFIED_VIEW,
    EVENT_ENGAGEMENT,
}

RESERVATION_EVENT_FIELDS = {
    EVENT_IMPRESSION: "impression_event_id",
    EVENT_QUALIFIED_VIEW: "qualified_view_event_id",
    EVENT_ENGAGEMENT: "engagement_event_id",
}


class BoostTrackingError(Exception):
    """Expected Boost tracking validation error."""


def _validate_campaign(campaign, event_date, *, new_impression=False):
    """Validate campaign ownership, payment, budget and delivery schedule."""

    if campaign.currency != BOOST_CURRENCY:
        raise BoostTrackingError("unsupported_currency")

    if campaign.objective not in BOOST_OBJECTIVES:
        raise BoostTrackingError("unsupported_objective")

    if not campaign.start_date or not campaign.end_date:
        raise BoostTrackingError("missing_schedule")

    if campaign.start_date > campaign.end_date:
        raise BoostTrackingError("invalid_schedule")

    if not campaign.start_date <= event_date <= campaign.end_date:
        raise BoostTrackingError("outside_campaign_schedule")

    # Existing impressions may still generate their subsequent
    # qualified-view or engagement events after a campaign is paused
    # or completed. New impressions require a deliverable campaign.
    if new_impression and campaign.status not in (
        BoostCampaign.STATUS_SCHEDULED,
        BoostCampaign.STATUS_ACTIVE,
    ):
        raise BoostTrackingError("campaign_not_deliverable")

    budget = as_decimal(campaign.budget_trbc)
    spent = as_decimal(campaign.spent_trbc)

    if budget < BOOST_MINIMUM_BUDGET:
        raise BoostTrackingError("budget_below_minimum")

    if spent < Decimal("0") or spent > budget:
        raise BoostTrackingError("invalid_spend")

    if (
        new_impression
        and BOOST_STOP_WHEN_BUDGET_EXHAUSTED
        and spent >= budget
    ):
        raise BoostTrackingError("budget_exhausted")

    if not campaign.payment_transaction_id or not campaign.paid_at:
        raise BoostTrackingError("payment_not_confirmed")

    if campaign.post_id is None:
        raise BoostTrackingError("post_not_found")

    post_owner_id = getattr(campaign.post, "user_id", None)

    if post_owner_id is not None and post_owner_id != campaign.user_id:
        raise BoostTrackingError("post_owner_mismatch")


def _get_or_create_daily_row(campaign, event_date):
    """Get a locked daily delivery row. Call inside transaction.atomic()."""

    try:
        row, _created = TribeBoostDailyDelivery.objects.get_or_create(
            campaign=campaign,
            delivery_date=event_date,
            defaults={
                "impressions": 0,
                "qualified_views": 0,
                "engagements": 0,
                "spend_trbc": Decimal("0"),
            },
        )
    except IntegrityError:
        # A concurrent request may have created this unique row.
        row = TribeBoostDailyDelivery.objects.get(
            campaign=campaign,
            delivery_date=event_date,
        )

    return TribeBoostDailyDelivery.objects.select_for_update().get(
        pk=row.pk
    )


def _record_unique_reach(campaign, tribe_user_id, event_id):
    """Record a campaign's unique reached user."""

    try:
        with transaction.atomic():
            TribeBoostReach.objects.create(
                campaign=campaign,
                tribe_user_id=tribe_user_id,
                first_event_id=event_id,
            )

        return True

    except IntegrityError:
        if TribeBoostReach.objects.filter(
            campaign=campaign,
            tribe_user_id=tribe_user_id,
        ).exists():
            return False

        raise


def _duplicate_result(event):
    return {
        "success": True,
        "duplicate": True,
        "event_id": event.event_id,
        "campaign_id": event.campaign_id,
        "event_type": event.event_type,
    }


def _parse_positive_id(value, error_code):
    try:
        parsed = int(value)
    except (TypeError, ValueError):
        raise BoostTrackingError(error_code)

    if parsed <= 0:
        raise BoostTrackingError(error_code)

    return parsed


def _get_post_boost_for_update(campaign):
    """
    Lock and validate the corresponding PostBoost record.

    PostBoost remains part of the accounting path, as requested.
    """

    post_boost = (
        PostBoost.objects
        .select_for_update()
        .filter(campaign_id=campaign.pk)
        .first()
    )

    if post_boost is None:
        raise BoostTrackingError("post_boost_not_found")

    if post_boost.post_id != campaign.post_id:
        raise BoostTrackingError("post_boost_post_mismatch")

    if post_boost.user_id != campaign.user_id:
        raise BoostTrackingError("post_boost_owner_mismatch")

    if post_boost.currency != campaign.currency:
        raise BoostTrackingError("post_boost_currency_mismatch")

    if post_boost.status != PostBoost.STATUS_ACTIVE:
        raise BoostTrackingError("post_boost_not_active")

    post_boost_budget = as_decimal(post_boost.budget)
    post_boost_spent = as_decimal(post_boost.spent)

    if (
        post_boost_budget < Decimal("0")
        or post_boost_spent < Decimal("0")
        or post_boost_spent > post_boost_budget
    ):
        raise BoostTrackingError("post_boost_invalid_spend")

    return post_boost


def track_boost_event(
    *,
    event_id,
    delivery_id,
    campaign_id,
    tribe_user_id,
    tribe_post_id,
    event_type,
    event_date=None,
    metadata=None,
):
    """
    Validate and record an authenticated Tribe Boost event.

    TribeBoostReservation authorizes the event.
    BoostCampaign and PostBoost accounting are updated atomically
    for billable impressions.
    """

    event_id = str(event_id or "").strip()

    if not event_id or len(event_id) > 150:
        raise BoostTrackingError("invalid_event_id")

    try:
        event_uuid = UUID(event_id)
        delivery_uuid = UUID(str(delivery_id))
    except (TypeError, ValueError, AttributeError):
        raise BoostTrackingError("invalid_delivery_or_event_id")

    event_id = str(event_uuid)

    campaign_id = _parse_positive_id(
        campaign_id,
        "invalid_campaign_user_or_post_id",
    )
    tribe_user_id = _parse_positive_id(
        tribe_user_id,
        "invalid_campaign_user_or_post_id",
    )
    tribe_post_id = _parse_positive_id(
        tribe_post_id,
        "invalid_campaign_user_or_post_id",
    )

    event_type = str(event_type or "").strip().lower()

    if event_type not in SUPPORTED_EVENTS:
        raise BoostTrackingError("unsupported_event_type")

    # Do not trust client-supplied metadata for authoritative fields.
    client_metadata = metadata if isinstance(metadata, dict) else {}

    with transaction.atomic():
        campaign = (
            BoostCampaign.objects
            .select_for_update()
            .select_related("post", "user")
            .filter(pk=campaign_id)
            .first()
        )

        if campaign is None:
            raise BoostTrackingError("campaign_not_found")

        # Idempotency: an already-recorded event should remain a
        # successful duplicate even if the campaign was later paused.
        existing = (
            TribeBoostEvent.objects
            .filter(event_id=event_id)
            .first()
        )

        if existing is not None:
            if (
                existing.campaign_id != campaign.pk
                or existing.event_type != event_type
                or existing.tribe_user_id != tribe_user_id
                or existing.tribe_post_id != tribe_post_id
            ):
                raise BoostTrackingError("event_id_conflict")

            return _duplicate_result(existing)

        reservation = (
            TribeBoostReservation.objects
            .select_for_update()
            .filter(
                delivery_id=delivery_uuid,
                campaign=campaign,
                post_id=tribe_post_id,
                tribe_user_id=tribe_user_id,
            )
            .first()
        )

        if reservation is None:
            raise BoostTrackingError("reservation_not_found")

        if campaign.post_id != tribe_post_id:
            raise BoostTrackingError("post_campaign_mismatch")

        expected_field = RESERVATION_EVENT_FIELDS[event_type]
        expected_event_id = str(getattr(reservation, expected_field))

        if event_id != expected_event_id:
            raise BoostTrackingError("event_reservation_mismatch")

        authoritative_date = reservation.delivery_date

        # The reservation date, not the client, controls accounting.
        if event_date is not None:
            if isinstance(event_date, str):
                try:
                    supplied_date = date.fromisoformat(event_date)
                except ValueError:
                    raise BoostTrackingError("invalid_event_date")
            elif isinstance(event_date, date):
                supplied_date = event_date
            else:
                raise BoostTrackingError("invalid_event_date")

            if supplied_date != authoritative_date:
                raise BoostTrackingError("reservation_date_mismatch")

        _validate_campaign(
            campaign,
            authoritative_date,
            new_impression=(event_type == EVENT_IMPRESSION),
        )

        # Build authoritative metadata; ignore client attempts to
        # overwrite the delivery ID or placement.
        server_metadata = {
            "delivery_id": str(reservation.delivery_id),
            "placement": reservation.placement,
        }

        # Keep useful non-authoritative diagnostic metadata.
        for key in ("source", "watch_duration_ms", "client_version"):
            if key in client_metadata:
                value = client_metadata[key]

                if isinstance(value, (str, int, float, bool)):
                    server_metadata[key] = value

        now = timezone.now()

        if event_type == EVENT_IMPRESSION:
            if reservation.status != TribeBoostReservation.STATUS_RESERVED:
                raise BoostTrackingError("reservation_already_consumed")

            if reservation.expires_at <= now:
                reservation.status = TribeBoostReservation.STATUS_EXPIRED
                reservation.save(update_fields=["status", "updated_at"])
                raise BoostTrackingError("reservation_expired")

            daily = _get_or_create_daily_row(
                campaign,
                authoritative_date,
            )

            total_impressions = (
                TribeBoostDailyDelivery.objects
                .filter(campaign=campaign)
                .aggregate(total=Sum("impressions"))["total"]
                or 0
            )

            total_limit = total_budget_impression_limit(campaign)

            if total_impressions >= total_limit:
                raise BoostTrackingError(
                    "total_impression_limit_reached"
                )

            if BOOST_ENFORCE_DAILY_LIMIT:
                daily_limit = daily_impression_limit(campaign)

                if daily.impressions >= daily_limit:
                    raise BoostTrackingError(
                        "daily_impression_limit_reached"
                    )

            impression_cost = billable_impression_cost(1)

            next_campaign_spend = money(
                as_decimal(campaign.spent_trbc) + impression_cost
            )

            if next_campaign_spend > as_decimal(campaign.budget_trbc):
                raise BoostTrackingError("budget_exhausted")

            # Keep PostBoost in the accounting path.
            post_boost = _get_post_boost_for_update(campaign)

            next_post_boost_spend = money(
                as_decimal(post_boost.spent) + impression_cost
            )

            if next_post_boost_spend > as_decimal(post_boost.budget):
                raise BoostTrackingError("post_boost_budget_exceeded")

            event = TribeBoostEvent.objects.create(
                event_id=event_id,
                campaign=campaign,
                tribe_campaign_id=campaign.pk,
                tribe_user_id=tribe_user_id,
                tribe_post_id=tribe_post_id,
                event_type=event_type,
                event_date=authoritative_date,
                metadata=server_metadata,
            )

            # Update daily and campaign accounting within this transaction.
            daily.impressions = F("impressions") + 1
            daily.spend_trbc = F("spend_trbc") + impression_cost
            daily.save(
                update_fields=[
                    "impressions",
                    "spend_trbc",
                    "updated_at",
                ]
            )

            campaign.spent_trbc = next_campaign_spend
            campaign.save(
                update_fields=["spent_trbc", "updated_at"]
            )

            post_boost.spent = next_post_boost_spend
            post_boost.save(
                update_fields=["spent", "updated_at"]
            )

            reservation.status = TribeBoostReservation.STATUS_IMPRESSION
            reservation.save(
                update_fields=["status", "updated_at"]
            )

        else:
            # Qualified views and engagements require a successfully
            # recorded impression on this exact reservation.
            if reservation.status != TribeBoostReservation.STATUS_IMPRESSION:
                raise BoostTrackingError("impression_required")

            daily = _get_or_create_daily_row(
                campaign,
                authoritative_date,
            )

            event = TribeBoostEvent.objects.create(
                event_id=event_id,
                campaign=campaign,
                tribe_campaign_id=campaign.pk,
                tribe_user_id=tribe_user_id,
                tribe_post_id=tribe_post_id,
                event_type=event_type,
                event_date=authoritative_date,
                metadata=server_metadata,
            )

            if event_type == EVENT_QUALIFIED_VIEW:
                daily.qualified_views = F("qualified_views") + 1
                daily.save(
                    update_fields=["qualified_views", "updated_at"]
                )

                _record_unique_reach(
                    campaign,
                    tribe_user_id,
                    event_id,
                )

            elif event_type == EVENT_ENGAGEMENT:
                daily.engagements = F("engagements") + 1
                daily.save(
                    update_fields=["engagements", "updated_at"]
                )

                _record_unique_reach(
                    campaign,
                    tribe_user_id,
                    event_id,
                )

        # Refresh F() updates before returning current accounting totals.
        campaign.refresh_from_db(fields=["spent_trbc"])

        total_impressions = (
            TribeBoostDailyDelivery.objects
            .filter(campaign=campaign)
            .aggregate(total=Sum("impressions"))["total"]
            or 0
        )

        return {
            "success": True,
            "duplicate": False,
            "event_id": event.event_id,
            "delivery_id": str(reservation.delivery_id),
            "campaign_id": campaign.pk,
            "event_type": event_type,
            "objective": campaign.objective,
            "impressions": total_impressions,
            "spent_trbc": str(campaign.spent_trbc),
        }