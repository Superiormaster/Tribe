from datetime import date
from decimal import Decimal, InvalidOperation, ROUND_DOWN

from django.utils import timezone

from ai.advertising.boost_rules.constants import (
    BOOST_CPM_TRBC,
    BOOST_CURRENCY,
    BOOST_DELIVERABLE_STATUSES,
    BOOST_ENFORCE_END_DATE,
    BOOST_ENFORCE_START_DATE,
    BOOST_OBJECTIVES,
    BOOST_STOP_WHEN_BUDGET_EXHAUSTED,
    BOOST_MINIMUM_BUDGET,
)


ZERO = Decimal("0")
ONE_THOUSAND = Decimal("1000")
DECIMAL_QUANTUM = Decimal("0.00000001")


def as_decimal(value, default=ZERO):
    if value is None:
        return default

    try:
        result = Decimal(str(value))

        if not result.is_finite():
            return default

        return result

    except (InvalidOperation, TypeError, ValueError):
        return default


def money(value):
    return as_decimal(value).quantize(
        DECIMAL_QUANTUM,
        rounding=ROUND_DOWN,
    )


def campaign_duration_days(campaign):
    if not campaign.start_date or not campaign.end_date:
        return 0

    if campaign.end_date < campaign.start_date:
        return 0

    return (campaign.end_date - campaign.start_date).days + 1


def campaign_day_number(campaign, today):
    if not campaign.start_date or not campaign.end_date:
        return 0

    if not campaign.start_date <= today <= campaign.end_date:
        return 0

    return (today - campaign.start_date).days + 1


def daily_budget_allocation(campaign):
    duration = campaign_duration_days(campaign)
    budget = as_decimal(campaign.budget_trbc)

    if duration <= 0 or budget <= ZERO:
        return money(ZERO)

    return money(budget / Decimal(duration))


def daily_impression_limit(campaign):
    if BOOST_CPM_TRBC <= ZERO:
        return 0

    result = (
        daily_budget_allocation(campaign)
        * ONE_THOUSAND
        / BOOST_CPM_TRBC
    )

    return int(result.to_integral_value(rounding=ROUND_DOWN))


def total_budget_impression_limit(campaign):
    budget = as_decimal(campaign.budget_trbc)

    if budget <= ZERO or BOOST_CPM_TRBC <= ZERO:
        return 0

    result = budget * ONE_THOUSAND / BOOST_CPM_TRBC

    return int(result.to_integral_value(rounding=ROUND_DOWN))


def billable_impression_cost(impression_count):
    count = max(0, int(impression_count))

    return money(
        Decimal(count) * BOOST_CPM_TRBC / ONE_THOUSAND
    )


def campaign_is_deliverable(campaign, today=None):
    today = today or timezone.localdate()

    if campaign.currency != BOOST_CURRENCY:
        return False, "unsupported_currency"

    if campaign.objective not in BOOST_OBJECTIVES:
        return False, "unsupported_objective"

    if campaign.status not in BOOST_DELIVERABLE_STATUSES:
        return False, "campaign_not_deliverable"

    if not campaign.start_date or not campaign.end_date:
        return False, "missing_schedule"

    if campaign.start_date > campaign.end_date:
        return False, "invalid_schedule"

    if BOOST_ENFORCE_START_DATE and today < campaign.start_date:
        return False, "not_started"

    if BOOST_ENFORCE_END_DATE and today > campaign.end_date:
        return False, "campaign_expired"

    budget = as_decimal(campaign.budget_trbc)
    spent = as_decimal(campaign.spent_trbc)

    if budget < BOOST_MINIMUM_BUDGET:
        return False, "budget_below_minimum"

    if spent < ZERO:
        return False, "invalid_spend"

    if (
        BOOST_STOP_WHEN_BUDGET_EXHAUSTED
        and spent >= budget
    ):
        return False, "budget_exhausted"

    # Payment must be verified server-side.
    if (
        getattr(campaign, "payment_transaction_id", None) is None
        or not campaign.payment_transaction_id.strip()
    ):
        return False, "payment_not_confirmed"

    if getattr(campaign, "paid_at", None) is None:
        return False, "payment_not_confirmed"

    # Adapt these field names to your actual Post model.
    post = campaign.post

    if not post:
        return False, "post_not_found"

    if getattr(post, "is_deleted", False):
        return False, "post_deleted"

    if getattr(post, "status", None) not in (None, "approved", "published"):
        return False, "post_not_approved"

    # A campaign's owner must match the promoted post's owner.
    # Change "user_id" if your Post model uses another ownership field.
    post_owner_id = getattr(post, "user_id", None)

    if post_owner_id is not None and post_owner_id != campaign.user_id:
        return False, "post_owner_mismatch"

    return True, None


def campaign_delivery_limits(campaign, today=None):
    today = today or timezone.localdate()

    return {
        "duration_days": campaign_duration_days(campaign),
        "campaign_day": campaign_day_number(campaign, today),
        "daily_budget_trbc": str(
            daily_budget_allocation(campaign)
        ),
        "daily_impression_limit": daily_impression_limit(campaign),
        "total_impression_limit": total_budget_impression_limit(campaign),
        "cpm_trbc": str(BOOST_CPM_TRBC),
    }