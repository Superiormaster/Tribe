from decimal import Decimal, ROUND_UP
from uuid import uuid4

from django.db import transaction
from django.utils import timezone

from wallets.constants import (
    TRBC_CURRENCY,
    TRBC_PURCHASE_VALUE_USD,
)
from wallets.tribe_coins.models import (
    TribeCoinAccount,
    TribeCoinPurchase,
    TribeCoinTransaction,
)
from wallets.services.flutterwave import (
    initialize_flutterwave_payment,
    verify_flutterwave_transaction,
)
from wallets.services.exchange_rates import (
    convert_amount,
    get_exchange_rate,
)


TRBC_PURCHASE_PACKAGES = {
    "starter": {
        "coins": Decimal("100"),
    },
    "basic": {
        "coins": Decimal("500"),
    },
    "standard": {
        "coins": Decimal("1000"),
    },
    "plus": {
        "coins": Decimal("5000"),
    },
    "creator": {
        "coins": Decimal("10000"),
    },
}


SUPPORTED_PAYMENT_CURRENCIES = {
    "NGN",
    "USD",
    "GBP",
    "EUR",
}


def get_purchase_package(package_id: str):
    """
    Return a server-controlled Tribe Coin package.
    """

    package = TRBC_PURCHASE_PACKAGES.get(
        package_id
    )

    if not package:
        raise ValueError(
            "Invalid Tribe Coin package."
        )

    return package


def calculate_package_usd_price(
    package_id: str,
) -> Decimal:
    """
    Calculate the USD reference price of a package.

    Example:

        100 TRBC × $0.01 = $1.00
    """

    package = get_purchase_package(
        package_id
    )

    coins = package["coins"]

    return (
        coins
        * TRBC_PURCHASE_VALUE_USD
    ).quantize(
        Decimal("0.01")
    )


def calculate_package_price(
    package_id: str,
    payment_currency: str,
) -> tuple[Decimal, Decimal]:
    """
    Return:

        payment_amount
        exchange_rate

    The package price is first calculated in USD.

    USD is then converted to the requested fiat
    payment currency.

    Returns:

        (payment_amount, exchange_rate)
    """

    currency = payment_currency.upper()

    if currency not in SUPPORTED_PAYMENT_CURRENCIES:
        raise ValueError(
            "Unsupported payment currency."
        )

    usd_price = calculate_package_usd_price(
        package_id
    )

    if currency == "USD":
        return (
            usd_price,
            Decimal("1"),
        )

    exchange_rate = (
        get_exchange_rate(
            "USD",
            currency,
        )
    )

    payment_amount = convert_amount(
        usd_price,
        "USD",
        currency,
    )

    return (
        payment_amount,
        exchange_rate,
    )


def generate_purchase_reference() -> str:
    """
    Generate a unique internal purchase reference.
    """

    return (
        f"TRBC-PURCHASE-"
        f"{uuid4().hex}"
    )


def create_pending_tribe_coin_purchase(
    *,
    user,
    package_id: str,
    payment_currency: str = "NGN",
):
    package = get_purchase_package(package_id)

    payment_currency = payment_currency.upper()

    (
        payment_amount,
        exchange_rate,
    ) = calculate_package_price(
        package_id,
        payment_currency,
    )

    if payment_currency == "NGN":
        payment_amount = payment_amount.quantize(
            Decimal("1"),
            rounding=ROUND_UP,
        )

    coins = package["coins"]

    provider_reference = generate_purchase_reference()

    purchase = TribeCoinPurchase.objects.create(
        user=user,
        coins=coins,
        payment_amount=payment_amount,
        payment_currency=payment_currency,
        payment_provider="flutterwave",
        provider_reference=provider_reference,
        status="pending",
        exchange_rate=exchange_rate,
        metadata={
            "package_id": package_id,
            "reference_currency": "USD",
            "reference_price_usd": str(
                calculate_package_usd_price(
                    package_id
                )
            ),
            "trbc_currency": TRBC_CURRENCY,
        },
    )

    return {
        "purchase": purchase,
        "package_id": package_id,
        "coins": coins,
        "payment_amount": payment_amount,
        "payment_currency": payment_currency,
        "exchange_rate": exchange_rate,
    }


def create_tribe_coin_purchase(
    *,
    user,
    package_id: str,
    payment_currency: str = "NGN",
    redirect_url: str,
    customer_email: str,
    customer_name: str = "",
    customer_phone: str = "",
):
    """
    Create a pending Tribe Coin purchase and initialize
    Flutterwave checkout.

    The purchase is NOT credited yet.

    Coins are only credited after successful
    server-side payment verification.
    """

    result = create_pending_tribe_coin_purchase(
        user=user,
        package_id=package_id,
        payment_currency=payment_currency,
    )

    purchase = result["purchase"]

    try:
        checkout_url = (
            initialize_flutterwave_payment(
                amount=result["payment_amount"],
                currency=result["payment_currency"],
                tx_ref=purchase.provider_reference,
                redirect_url=redirect_url,
                customer_email=customer_email,
                customer_name=customer_name,
                customer_phone=customer_phone,
                title="Tribe Coin Purchase",
            )
        )

    except Exception:
        purchase.status = "failed"

        purchase.metadata = {
            **purchase.metadata,
            "initialization_error": True,
        }

        purchase.save(
            update_fields=[
                "status",
                "metadata",
                "updated_at",
            ]
        )

        raise

    return {
        **result,
        "checkout_url": checkout_url,
    }


@transaction.atomic
def complete_tribe_coin_purchase(
    *,
    purchase: TribeCoinPurchase,
    flutterwave_transaction_id: str,
):
    """
    Verify a Flutterwave payment and credit the purchased
    Tribe Coins exactly once.

    This function is idempotent.

    Purchased TRBC is credited only after successful
    server-side verification.
    """

    purchase = (
        TribeCoinPurchase.objects
        .select_for_update()
        .get(
            pk=purchase.pk
        )
    )

    if purchase.status == "completed":
        account = (
            TribeCoinAccount.objects
            .select_for_update()
            .get(
                user=purchase.user
            )
        )

        return {
            "purchase": purchase,
            "account": account,
            "already_processed": True,
        }

    if purchase.status != "pending":
        raise ValueError(
            "This purchase cannot be processed."
        )

    payment = verify_flutterwave_transaction(
        flutterwave_transaction_id
    )

    payment_status = str(
        payment.get("status", "")
    ).lower()

    if payment_status != "successful":
        raise ValueError(
            "Flutterwave payment was not successful."
        )

    verified_reference = payment.get(
        "tx_ref"
    )

    if verified_reference != purchase.provider_reference:
        raise ValueError(
            "Payment reference does not match "
            "the purchase."
        )

    verified_currency = str(
        payment.get("currency", "")
    ).upper()

    if verified_currency != (
        purchase.payment_currency.upper()
    ):
        raise ValueError(
            "Payment currency does not match "
            "the purchase."
        )

    verified_amount = Decimal(
        str(
            payment.get(
                "amount",
                "0",
            )
        )
    )

    if verified_amount < purchase.payment_amount:
        raise ValueError(
            "Verified payment amount is lower "
            "than the purchase amount."
        )

    account, _ = (
        TribeCoinAccount.objects
        .select_for_update()
        .get_or_create(
            user=purchase.user
        )
    )

    account.purchased_balance += (
        purchase.coins
    )

    account.lifetime_purchased += (
        purchase.coins
    )

    account.save(
        update_fields=[
            "purchased_balance",
            "lifetime_purchased",
            "updated_at",
        ]
    )

    transaction_reference = (
        f"TRBC-PURCHASE-"
        f"{purchase.id}-"
        f"{uuid4().hex[:12]}"
    )

    TribeCoinTransaction.objects.create(
        account=account,
        transaction_type=(
            TribeCoinTransaction.TYPE_PURCHASE
        ),
        source=(
            TribeCoinTransaction.SOURCE_PURCHASE
        ),
        balance_type=(
            TribeCoinTransaction.BALANCE_PURCHASED
        ),
        direction=(
            TribeCoinTransaction.DIRECTION_CREDIT
        ),
        amount=purchase.coins,
        description=(
            f"Purchased {purchase.coins} TRBC"
        ),
        reference=transaction_reference,
        source_type="tribe_coin_purchase",
        source_id=str(
            purchase.id
        ),
        metadata={
            "purchase_id": purchase.id,
            "package_id": purchase.metadata.get(
                "package_id"
            ),
            "payment_amount": str(
                purchase.payment_amount
            ),
            "payment_currency": (
                purchase.payment_currency
            ),
            "flutterwave_transaction_id": str(
                flutterwave_transaction_id
            ),
            "provider_reference": (
                purchase.provider_reference
            ),
        },
        completed_at=timezone.now(),
    )

    purchase.status = "completed"

    purchase.metadata = {
        **purchase.metadata,
        "flutterwave_transaction_id": str(
            flutterwave_transaction_id
        ),
        "verified_amount": str(
            verified_amount
        ),
        "verified_currency": (
            verified_currency
        ),
    }

    purchase.completed_at = timezone.now()

    purchase.save(
        update_fields=[
            "status",
            "metadata",
            "completed_at",
            "updated_at",
        ]
    )

    return {
        "purchase": purchase,
        "account": account,
        "already_processed": False,
    }