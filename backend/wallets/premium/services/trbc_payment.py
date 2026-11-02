from datetime import timedelta
from decimal import Decimal, ROUND_UP

from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from wallets.premium.models import (
    PremiumPlan,
    PremiumSubscription,
)

from wallets.services.exchange_rates import (
    convert_amount,
)

from wallets.tribe_coins.models import (
    TribeCoinAccount,
    TribeCoinTransaction,
)

from wallets.constants import (
    TRBC_PURCHASE_VALUE_USD,
)


def _trbc_amount(value):
    return Decimal(str(value)).quantize(
        Decimal("0.00000001"),
        rounding=ROUND_UP,
    )


@transaction.atomic
def pay_premium_with_trbc(
    user,
    plan,
):
    """
    Pay for Tribe Premium using TRBC.

    PremiumPlan prices are stored in their canonical
    database currency, normally NGN.

    Flow:

        Premium price (NGN)
            ↓
        NGN → USD
            ↓
        USD → TRBC
            ↓
        Check balance
            ↓
        Deduct purchased TRBC first
            ↓
        Deduct earned TRBC second
            ↓
        Activate Premium
    """

    existing = (
        PremiumSubscription.objects
        .filter(
            user=user,
            status__in=[
                PremiumSubscription.STATUS_ACTIVE,
                PremiumSubscription.STATUS_CANCELLED,
            ],
            current_period_end__gt=timezone.now(),
        )
        .select_for_update()
        .first()
    )

    if existing:
        raise ValidationError(
            "You already have an active Tribe Premium subscription."
        )

    source_currency = (
        plan.currency or "NGN"
    ).upper()

    plan_price = Decimal(
        str(plan.price)
    )

    if plan_price <= 0:
        raise ValidationError(
            "Invalid Premium plan price."
        )

    try:
        plan_price_usd = convert_amount(
            amount=plan_price,
            base_currency=source_currency,
            target_currency="USD",
        )
    except (
        ValueError,
        KeyError,
    ) as exc:
        raise ValidationError(
            "Unable to determine the Premium price in USD."
        ) from exc

    plan_price_usd = Decimal(
        str(plan_price_usd)
    )

    if plan_price_usd <= 0:
        raise ValidationError(
            "Invalid USD Premium price."
        )

    required_trbc = (
        plan_price_usd
        / TRBC_PURCHASE_VALUE_USD
    )

    required_trbc = _trbc_amount(
        required_trbc
    )

    if required_trbc <= 0:
        raise ValidationError(
            "Invalid TRBC Premium price."
        )

    coin_account = (
        TribeCoinAccount.objects
        .select_for_update()
        .filter(user=user)
        .first()
    )

    if not coin_account:
        raise ValidationError(
            "You do not have a Tribe Coin account."
        )

    total_balance = (
        coin_account.purchased_balance
        + coin_account.reward_balance
        + coin_account.earnings_balance
    )

    if total_balance < required_trbc:
        raise ValidationError(
            f"You need {required_trbc} TRBC "
            f"to subscribe to this Premium plan. "
            f"Your current balance is "
            f"{total_balance} TRBC."
        )

    purchased_used = min(
        coin_account.purchased_balance,
        required_trbc,
    )

    remaining = (
        required_trbc
        - purchased_used
    )

    # Earned/reward TRBC covers the remainder.
    earned_used = remaining

    # Safety check
    if coin_account.reward_balance < earned_used:
        raise ValidationError(
            "You do not have enough TRBC "
            "to complete this Premium purchase."
        )

    coin_account.purchased_balance -= (
        purchased_used
    )

    coin_account.reward_balance -= (
        earned_used
    )

    coin_account.lifetime_spent += (
        required_trbc
    )

    coin_account.save(
        update_fields=[
            "purchased_balance",
            "reward_balance",
            "lifetime_spent",
            "updated_at",
        ]
    )

    now = timezone.now()

    reference = (
        f"TRBC-PREMIUM-{user.id}-"
        f"{now.strftime('%Y%m%d%H%M%S%f')}"
    )

    transaction_metadata = {
        "plan_id": plan.id,
        "plan_name": plan.name,
        "price": str(plan_price),
        "price_currency": source_currency,
        "price_usd": str(plan_price_usd),
        "trbc_amount": str(required_trbc),
        "purchased_trbc_used": str(purchased_used),
        "earned_trbc_used": str(earned_used),
        "payment_method": "trbc",
    }

    # Record the purchased TRBC deduction.
    if purchased_used > 0:
        TribeCoinTransaction.objects.create(
            account=coin_account,
            transaction_type=TribeCoinTransaction.TYPE_SPEND,
            source=TribeCoinTransaction.SOURCE_PREMIUM,
            balance_type=TribeCoinTransaction.BALANCE_PURCHASED,
            direction=TribeCoinTransaction.DIRECTION_DEBIT,
            amount=purchased_used,
            description=f"Tribe Premium subscription - {plan.name}",
            reference=f"{reference}-PURCHASED",
            metadata=transaction_metadata,
            completed_at=now,
        )

    # Record the earned/reward TRBC deduction.
    if earned_used > 0:
        TribeCoinTransaction.objects.create(
            account=coin_account,
            transaction_type=TribeCoinTransaction.TYPE_SPEND,
            source=TribeCoinTransaction.SOURCE_PREMIUM,
            balance_type=TribeCoinTransaction.BALANCE_REWARD,
            direction=TribeCoinTransaction.DIRECTION_DEBIT,
            amount=earned_used,
            description=f"Tribe Premium subscription - {plan.name}",
            reference=f"{reference}-REWARD",
            metadata=transaction_metadata,
            completed_at=now,
        )

    if plan.billing_period == "monthly":
        period_end = now + timedelta(days=30)

    elif plan.billing_period == "yearly":
        period_end = now + timedelta(days=365)

    else:
        raise ValidationError(
            "Unsupported Premium billing period."
        )

    subscription = (
        PremiumSubscription.objects.create(
            user=user,
            plan=plan,

            status=(
                PremiumSubscription.STATUS_ACTIVE
            ),

            started_at=now,

            current_period_start=now,

            current_period_end=period_end,

            payment_provider="tribe_coin",

            provider_reference=reference,
        )
    )

    return {
        "success": True,

        "payment_method": "trbc",

        "reference": reference,

        "price": str(plan_price),

        "price_currency": source_currency,

        "price_usd": str(plan_price_usd),

        "trbc_amount": str(required_trbc),

        "purchased_trbc_used": str(
            purchased_used
        ),

        "earned_trbc_used": str(
            earned_used
        ),

        "subscription": {
            "id": subscription.id,

            "status": subscription.status,

            "current_period_start": (
                subscription.current_period_start
            ),

            "current_period_end": (
                subscription.current_period_end
            ),
        },
    }


def get_trbc_premium_quote(user, plan):
    """
    Return the Premium price in USD and TRBC,
    together with the user's current TRBC balance.

    This function does not deduct coins.
    """

    source_currency = (
        plan.currency or "NGN"
    ).upper()

    plan_price = Decimal(str(plan.price))

    if plan_price <= 0:
        raise ValidationError("Invalid Premium plan price.")

    try:
        price_usd = convert_amount(
            amount=plan_price,
            base_currency=source_currency,
            target_currency="USD",
        )
    except Exception as exc:
        raise ValidationError(
            "Unable to convert the Premium price to USD."
        ) from exc

    price_usd = Decimal(str(price_usd))

    if price_usd <= 0:
        raise ValidationError("Invalid USD Premium price.")

    if TRBC_PURCHASE_VALUE_USD <= 0:
        raise ValidationError("Invalid TRBC conversion rate.")

    # Round UP so the calculated amount cannot undercharge.
    required_trbc = (
        price_usd / TRBC_PURCHASE_VALUE_USD
    ).quantize(
        Decimal("0.00000001"),
        rounding=ROUND_UP,
    )

    account = (
        TribeCoinAccount.objects
        .filter(user=user)
        .first()
    )

    if account:
        reward_balance = account.reward_balance
        purchased_balance = account.purchased_balance
        earnings_balance = account.earnings_balance
    else:
        reward_balance = Decimal("0")
        purchased_balance = Decimal("0")
        earnings_balance = Decimal("0")

    total_balance = (
        purchased_balance
        + reward_balance
        + earnings_balance
    )

    return {
        "payment_method": "trbc",
        "plan_id": plan.id,
        "plan_name": plan.name,
        "price": str(plan_price),
        "price_currency": source_currency,
        "price_usd": str(price_usd),
        "required_trbc": str(required_trbc),
        "trbc_currency": "TRBC",
        "reward_balance": str(reward_balance),
        "purchased_balance": str(purchased_balance),
        "earnings_balance": str(earnings_balance),
        "total_balance": str(total_balance),
        "sufficient_balance": total_balance >= required_trbc,
    }