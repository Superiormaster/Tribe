import uuid

from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import (
    NotFound,
    PermissionDenied,
    ValidationError,
)

from wallets.premium.models import (
    CreatorPremium,
    CreatorPremiumPurchase,
)

from wallets.premium.selectors.creator_premium import (
    get_creator_premium_by_id,
    user_can_access_creator_premium,
)

from wallets.premium.services.premium import (
    get_current_subscription,
)
from decimal import Decimal, ROUND_UP

from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import (
    NotFound,
    ValidationError,
)

from wallets.tribe_coins.models import (
    TribeCoinAccount,
    TribeCoinTransaction,
)

from wallets.services.exchange_rates import (
    convert_amount,
)

from wallets.constants import (
    TRBC_PURCHASE_VALUE_USD,
)


def _trbc_amount(value):
    return Decimal(str(value)).quantize(
        Decimal("0.00000001"),
        rounding=ROUND_UP,
    )


def _get_creator_premium_price(premium):
    """Convert a Creator Premium price to USD and TRBC."""

    currency = (premium.currency or "NGN").upper()
    price = Decimal(str(premium.price))

    if price <= 0:
        raise ValidationError(
            "Invalid Creator Premium price."
        )

    if TRBC_PURCHASE_VALUE_USD <= 0:
        raise ValidationError(
            "Invalid TRBC conversion rate."
        )

    try:
        price_usd = convert_amount(
            amount=price,
            base_currency=currency,
            target_currency="USD",
        )
    except (ValueError, KeyError) as exc:
        raise ValidationError(
            "Unable to convert the Creator Premium price to USD."
        ) from exc

    price_usd = Decimal(str(price_usd))

    if price_usd <= 0:
        raise ValidationError(
            "Invalid Creator Premium USD price."
        )

    required_trbc = _trbc_amount(
        price_usd / Decimal(str(TRBC_PURCHASE_VALUE_USD))
    )

    if required_trbc <= 0:
        raise ValidationError(
            "Invalid Creator Premium TRBC price."
        )

    return {
        "price": price,
        "price_currency": currency,
        "price_usd": price_usd,
        "required_trbc": required_trbc,
    }

def get_creator_premium_trbc_quote(*, user, premium_id):
    premium = (
        CreatorPremium.objects
        .filter(
            id=premium_id,
            status=CreatorPremium.STATUS_PUBLISHED,
        )
        .select_related("creator")
        .first()
    )

    if not premium:
        raise NotFound(
            "Creator Premium content not found."
        )

    if premium.creator_id == user.id:
        raise ValidationError(
            "You cannot purchase your own premium content."
        )

    pricing = _get_creator_premium_price(premium)

    account = (
        TribeCoinAccount.objects
        .filter(user=user)
        .first()
    )

    if account:
        purchased_balance = account.purchased_balance
        reward_balance = account.reward_balance
        earnings_balance = account.earnings_balance
    else:
        purchased_balance = Decimal("0")
        reward_balance = Decimal("0")
        earnings_balance = Decimal("0")

    total_balance = (
        purchased_balance
        + reward_balance
        + earnings_balance
    )

    already_purchased = CreatorPremiumPurchase.objects.filter(
        buyer=user,
        premium=premium,
        status=CreatorPremiumPurchase.STATUS_PAID,
    ).exists()

    return {
        "payment_method": "trbc",
        "premium_id": premium.id,
        "title": premium.title,
        "creator_id": premium.creator_id,
        "price": str(pricing["price"]),
        "price_currency": pricing["price_currency"],
        "price_usd": str(pricing["price_usd"]),
        "required_trbc": str(pricing["required_trbc"]),
        "trbc_currency": "TRBC",
        "purchased_balance": str(purchased_balance),
        "reward_balance": str(reward_balance),
        "earnings_balance": str(earnings_balance),
        "total_balance": str(total_balance),
        "sufficient_balance": (
            total_balance >= pricing["required_trbc"]
        ),
        "already_purchased": already_purchased,
    }

@transaction.atomic
def purchase_creator_premium_with_trbc(
    *,
    buyer,
    premium_id,
):
    """
    Complete a Creator Premium purchase using TRBC.

    Deduction order:
        1. Purchased balance
        2. Reward balance
        3. Earnings balance

    The creator receives the full TRBC amount in their
    earnings balance.

    No platform commission is deducted.

    All balance changes, ledger entries, and purchase
    creation happen in one database transaction.
    """

    # --------------------------------------------------
    # 1. Lock the premium product.
    # --------------------------------------------------

    try:
        premium = (
            CreatorPremium.objects
            .select_for_update()
            .select_related("creator")
            .get(
                id=premium_id,
                status=CreatorPremium.STATUS_PUBLISHED,
            )
        )
    except CreatorPremium.DoesNotExist:
        raise NotFound(
            "Creator Premium content not found."
        )

    if premium.creator_id == buyer.id:
        raise ValidationError(
            "You cannot purchase your own premium content."
        )

    # --------------------------------------------------
    # 2. Prevent duplicate successful purchases.
    # --------------------------------------------------

    already_purchased = (
        CreatorPremiumPurchase.objects
        .filter(
            buyer=buyer,
            premium=premium,
            status=CreatorPremiumPurchase.STATUS_PAID,
        )
        .exists()
    )

    if already_purchased:
        raise ValidationError(
            "You have already purchased this content."
        )

    # --------------------------------------------------
    # 3. Calculate the authoritative TRBC price.
    # --------------------------------------------------

    pricing = _get_creator_premium_price(premium)

    required_trbc = pricing["required_trbc"]

    # --------------------------------------------------
    # 4. Ensure both users have coin accounts.
    # --------------------------------------------------

    buyer_account, _ = (
        TribeCoinAccount.objects.get_or_create(
            user=buyer,
        )
    )

    creator_account, _ = (
        TribeCoinAccount.objects.get_or_create(
            user=premium.creator,
        )
    )

    # Lock accounts in a consistent order to reduce
    # the risk of deadlocks during concurrent purchases.
    account_ids = sorted(
        [buyer_account.pk, creator_account.pk]
    )

    locked_accounts = {
        account.pk: account
        for account in (
            TribeCoinAccount.objects
            .select_for_update()
            .filter(pk__in=account_ids)
            .order_by("pk")
        )
    }

    buyer_account = locked_accounts.get(
        buyer_account.pk
    )

    creator_account = locked_accounts.get(
        creator_account.pk
    )

    if not buyer_account or not creator_account:
        raise ValidationError(
            "Unable to load the required TRBC accounts."
        )

    # --------------------------------------------------
    # 5. Verify the buyer's current balance.
    # --------------------------------------------------

    total_balance = (
        buyer_account.purchased_balance
        + buyer_account.reward_balance
        + buyer_account.earnings_balance
    )

    if total_balance < required_trbc:
        raise ValidationError({
            "detail": "Insufficient TRBC balance.",
            "required_trbc": str(required_trbc),
            "available_trbc": str(total_balance),
        })

    # --------------------------------------------------
    # 6. Create the completed purchase record.
    #
    # The amount/currency fields retain the product's
    # advertised fiat price.
    #
    # TRBC amounts are recorded separately in the
    # coin transaction ledger.
    # --------------------------------------------------

    reference = (
        f"tribe-premium-{uuid.uuid4().hex}"
    )

    now = timezone.now()

    purchase = CreatorPremiumPurchase.objects.create(
        buyer=buyer,
        premium=premium,
        creator=premium.creator,
        amount=premium.price,
        currency=premium.currency,
        trbc_amount=required_trbc,
        status=CreatorPremiumPurchase.STATUS_PAID,
        payment_provider="trbc",
        payment_reference=reference,
        purchased_at=now,
    )

    # --------------------------------------------------
    # 7. Deduct TRBC in the required order.
    # --------------------------------------------------

    remaining = required_trbc

    deductions = []

    balance_fields = [
        (
            "purchased_balance",
            TribeCoinTransaction.BALANCE_PURCHASED,
        ),
        (
            "reward_balance",
            TribeCoinTransaction.BALANCE_REWARD,
        ),
        (
            "earnings_balance",
            TribeCoinTransaction.BALANCE_EARNINGS,
        ),
    ]

    for field_name, balance_type in balance_fields:
        if remaining <= 0:
            break

        available = getattr(
            buyer_account,
            field_name,
        )

        if available <= 0:
            continue

        deducted = min(
            available,
            remaining,
        )

        setattr(
            buyer_account,
            field_name,
            available - deducted,
        )

        remaining -= deducted

        deductions.append({
            "balance_type": balance_type,
            "amount": deducted,
        })

    # This should be impossible after the balance check,
    # but retain the guard against unexpected inconsistencies.
    if remaining > 0:
        raise ValidationError(
            "Unable to complete the TRBC deduction."
        )

    buyer_account.lifetime_spent += required_trbc

    buyer_account.save(
        update_fields=[
            "purchased_balance",
            "reward_balance",
            "earnings_balance",
            "lifetime_spent",
            "updated_at",
        ]
    )

    # --------------------------------------------------
    # 8. Record each buyer debit.
    #
    # Separate ledger entries preserve the origin of
    # the TRBC used for the purchase.
    # --------------------------------------------------

    for deduction in deductions:
        TribeCoinTransaction.objects.create(
            account=buyer_account,
            transaction_type=(
                TribeCoinTransaction.TYPE_SPEND
            ),
            source=(
                TribeCoinTransaction.SOURCE_PREMIUM
            ),
            balance_type=deduction["balance_type"],
            direction=(
                TribeCoinTransaction.DIRECTION_DEBIT
            ),
            amount=deduction["amount"],
            description=(
                f"Creator Premium purchase: "
                f"{premium.title}"
            ),
            reference=(
                f"cpr-{uuid.uuid4().hex}"
            ),
            source_type="creator_premium_purchase",
            source_id=str(purchase.pk),
            metadata={
                "purchase_id": purchase.pk,
                "premium_id": premium.pk,
                "creator_id": premium.creator_id,
                "buyer_id": buyer.id,
                "payment_reference": reference,
                "required_trbc": str(required_trbc),
                "balance_origin": deduction["balance_type"],
                "currency": "TRBC",
            },
            completed_at=now,
        )

    # --------------------------------------------------
    # 9. Credit the creator's earnings balance.
    #
    # The creator receives the FULL amount paid.
    # --------------------------------------------------

    creator_account.earnings_balance += required_trbc
    creator_account.lifetime_earned += required_trbc

    creator_account.save(
        update_fields=[
            "earnings_balance",
            "lifetime_earned",
            "updated_at",
        ]
    )

    # --------------------------------------------------
    # 10. Record the creator credit.
    # --------------------------------------------------

    TribeCoinTransaction.objects.create(
        account=creator_account,
        transaction_type=(
            TribeCoinTransaction.TYPE_EARNINGS
        ),
        source=(
            TribeCoinTransaction.SOURCE_PREMIUM
        ),
        balance_type=(
            TribeCoinTransaction.BALANCE_EARNINGS
        ),
        direction=(
            TribeCoinTransaction.DIRECTION_CREDIT
        ),
        amount=required_trbc,
        description=(
            f"Earnings from Creator Premium: "
            f"{premium.title}"
        ),
        reference=f"cpr-{uuid.uuid4().hex}",
        source_type="creator_premium_purchase",
        source_id=str(purchase.pk),
        metadata={
            "purchase_id": purchase.pk,
            "premium_id": premium.pk,
            "buyer_id": buyer.id,
            "creator_id": premium.creator_id,
            "payment_reference": reference,
            "gross_trbc": str(required_trbc),
            "platform_fee_trbc": "0",
            "currency": "TRBC",
        },
        completed_at=now,
    )

    # --------------------------------------------------
    # 11. Return the completed purchase result.
    # --------------------------------------------------

    return {
        "success": True,
        "payment_method": "trbc",
        "reference": reference,
        "purchase_id": purchase.pk,
        "premium_id": premium.pk,
        "title": premium.title,
        "trbc_amount": str(required_trbc),
        "trbc_currency": "TRBC",
        "platform_fee_trbc": "0",
        "creator_earnings_credited": str(required_trbc),
        "buyer_remaining_balance": str(
            buyer_account.total_balance
        ),
        "creator_earnings_balance": str(
            creator_account.earnings_balance
        ),
        "purchased_at": now.isoformat(),
        "detail": (
            "Creator Premium purchased successfully."
        ),
    }

def list_published_creator_premiums():
    from wallets.premium.selectors.creator_premium import (
        get_published_creator_premiums,
    )

    return get_published_creator_premiums()


def get_published_product(premium_id):
    premium = get_creator_premium_by_id(premium_id)

    if not premium:
        raise NotFound("Premium content not found.")

    return premium


def create_creator_premium(*, creator, validated_data):
    return CreatorPremium.objects.create(
        creator=creator,
        **validated_data,
    )


def update_creator_premium(
    *,
    creator,
    premium_id,
    validated_data,
):
    try:
        premium = CreatorPremium.objects.get(
            id=premium_id,
            creator=creator,
        )
    except CreatorPremium.DoesNotExist:
        raise NotFound("Premium content not found.")

    for field, value in validated_data.items():
        setattr(premium, field, value)

    premium.save()
    return premium


@transaction.atomic
def publish_creator_premium(*, creator, premium_id):
    try:
        premium = (
            CreatorPremium.objects
            .select_for_update()
            .get(
                id=premium_id,
                creator=creator,
            )
        )
    except CreatorPremium.DoesNotExist:
        raise NotFound("Premium content not found.")

    if not premium.title.strip():
        raise ValidationError("A title is required.")

    if premium.price <= 0:
        raise ValidationError("The price must be greater than zero.")

    premium.status = CreatorPremium.STATUS_PUBLISHED
    premium.published_at = timezone.now()

    premium.save(
        update_fields=[
            "status",
            "published_at",
            "updated_at",
        ]
    )

    return premium

def can_access_premium(*, user, premium_id):
    premium = get_published_product(premium_id)

    return user_can_access_creator_premium(
        user,
        premium,
    )

def require_tribe_premium_creator(user):
    """
    Creator Premium tools are available only to creators
    with an active Tribe Premium subscription.
    """
    if not user or not user.is_authenticated:
        raise PermissionDenied(
            "You must be signed in."
        )

    subscription = get_current_subscription(user)

    if not subscription:
        raise PermissionDenied(
            "An active Tribe Premium subscription is required "
            "to use Creator Premium."
        )

    return subscription