from decimal import Decimal, InvalidOperation, ROUND_UP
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
    verify_flutterwave_transaction_by_reference,
    create_flutterwave_virtual_account,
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


def create_tribe_coin_transfer(
    *,
    user,
    package_id: str,
    expires: int = 3600,
):
    """
    Create a pending NGN Tribe Coin purchase and generate
    a temporary Flutterwave virtual bank account.

    Coins are NOT credited until payment verification.
    """

    payment_currency = "NGN"

    email = getattr(user, "email", "")

    if not email:
        raise ValueError(
            "A valid email address is required for bank transfer."
        )

    if expires < 60 or expires > 5270401:
        raise ValueError(
            "Transfer expiry must be between 60 seconds "
            "and 2 months."
        )

    result = create_pending_tribe_coin_purchase(
        user=user,
        package_id=package_id,
        payment_currency=payment_currency,
    )

    purchase = result["purchase"]

    try:
        full_name = (
            user.get_full_name()
            if hasattr(user, "get_full_name")
            else str(user)
        )

        name_parts = full_name.strip().split(maxsplit=1)

        firstname = name_parts[0] if name_parts else ""
        lastname = name_parts[1] if len(name_parts) > 1 else ""

        account = create_flutterwave_virtual_account(
            amount=result["payment_amount"],
            email=email,
            tx_ref=purchase.provider_reference,
            firstname=firstname,
            lastname=lastname,
            phonenumber=str(
                getattr(user, "phone", "") or ""
            ),
            currency="NGN",
            expires=expires,
            narration="Tribe Coin Purchase",
        )

    except Exception:
        purchase.status = "failed"

        purchase.metadata = {
            **purchase.metadata,
            "payment_method": "bank_transfer",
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

    # Store the account details against this purchase.
    purchase.metadata = {
        **purchase.metadata,
        "payment_method": "bank_transfer",
        "virtual_account": {
            "account_number": account.get(
                "account_number"
            ),
            "bank_name": account.get(
                "bank_name"
            ),
            "account_name": "Tribe Coin Purchase",
            "flutterwave_reference": account.get(
                "flw_ref"
            ),
            "order_reference": account.get(
                "order_ref"
            ),
            "created_at": account.get(
                "created_at"
            ),
            "expires_at": account.get(
                "expiry_date"
            ),
            "amount": account.get(
                "amount"
            ),
        },
    }

    purchase.save(
        update_fields=[
            "metadata",
            "updated_at",
        ]
    )

    return {
        **result,
        "virtual_account": purchase.metadata[
            "virtual_account"
        ],
    }


@transaction.atomic
def complete_tribe_coin_purchase(
    *,
    purchase: TribeCoinPurchase,
    flutterwave_transaction_id=None,
    transaction_reference=None,
    expected_payment_type="",
):
    """
    Verify a Flutterwave payment and credit TRBC exactly once.

    Supports verification by transaction ID or transaction reference.
    """

    purchase = (
        TribeCoinPurchase.objects
        .select_for_update()
        .get(pk=purchase.pk)
    )

    if purchase.status == "completed":
        account = (
            TribeCoinAccount.objects
            .select_for_update()
            .get(user=purchase.user)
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

    # ---------------------------------------------
    # VERIFY WITH FLUTTERWAVE
    # ---------------------------------------------

    if transaction_reference:
        transaction_reference = str(
            transaction_reference
        ).strip()

        if transaction_reference != purchase.provider_reference:
            raise ValueError(
                "Transaction reference does not match the purchase."
            )

        payment = verify_flutterwave_transaction_by_reference(
            transaction_reference
        )

    elif flutterwave_transaction_id:
        payment = verify_flutterwave_transaction(
            str(flutterwave_transaction_id)
        )

    else:
        raise ValueError(
            "A transaction ID or reference is required."
        )

    # ---------------------------------------------
    # VALIDATE VERIFIED TRANSACTION
    # ---------------------------------------------

    verified_reference = str(
        payment.get("tx_ref") or ""
    ).strip()

    if verified_reference != purchase.provider_reference:
        raise ValueError(
            "Payment reference does not match the purchase."
        )

    payment_status = str(
        payment.get("status") or ""
    ).strip().lower()

    if payment_status != "successful":
        raise ValueError(
            "Flutterwave payment was not successful."
        )

    verified_currency = str(
        payment.get("currency") or ""
    ).strip().upper()

    if verified_currency != purchase.payment_currency.upper():
        raise ValueError(
            "Payment currency does not match the purchase."
        )

    try:
        verified_amount = Decimal(
            str(payment.get("amount"))
        )
    except (InvalidOperation, TypeError, ValueError):
        raise ValueError(
            "Invalid payment amount returned by Flutterwave."
        )

    if not verified_amount.is_finite() or verified_amount <= 0:
        raise ValueError(
            "Invalid verified payment amount."
        )

    if verified_amount < purchase.payment_amount:
        raise ValueError(
            "Verified payment amount is lower than the purchase amount."
        )

    verified_payment_type = str(
        payment.get("payment_type") or ""
    ).strip().lower()

    if expected_payment_type:
        expected_payment_type = expected_payment_type.strip().lower()

        accepted_types = {
            "card": {"card", "debit_card"},
            "bank_transfer": {"bank_transfer"},
        }

        allowed_types = accepted_types.get(
            expected_payment_type,
            {expected_payment_type},
        )

        if verified_payment_type not in allowed_types:
            raise ValueError(
                "Payment method does not match the purchase."
            )

    verified_transaction_id = payment.get("id")

    if not verified_transaction_id:
        raise ValueError(
            "Flutterwave transaction ID is missing."
        )

    # ---------------------------------------------
    # CREDIT TRIBE COINS
    # ---------------------------------------------

    account, _ = (
        TribeCoinAccount.objects
        .select_for_update()
        .get_or_create(user=purchase.user)
    )

    account.purchased_balance += purchase.coins
    account.lifetime_purchased += purchase.coins

    account.save(
        update_fields=[
            "purchased_balance",
            "lifetime_purchased",
            "updated_at",
        ]
    )

    transaction_reference = (
        f"TRBC-PURCHASE-{purchase.id}-{uuid4().hex[:12]}"
    )

    TribeCoinTransaction.objects.create(
        account=account,
        transaction_type=TribeCoinTransaction.TYPE_PURCHASE,
        source=TribeCoinTransaction.SOURCE_PURCHASE,
        balance_type=TribeCoinTransaction.BALANCE_PURCHASED,
        direction=TribeCoinTransaction.DIRECTION_CREDIT,
        amount=purchase.coins,
        description=f"Purchased {purchase.coins} TRBC",
        reference=transaction_reference,
        source_type="tribe_coin_purchase",
        source_id=str(purchase.id),
        metadata={
            "purchase_id": purchase.id,
            "package_id": purchase.metadata.get("package_id"),
            "payment_amount": str(purchase.payment_amount),
            "payment_currency": purchase.payment_currency,
            "flutterwave_transaction_id": str(
                verified_transaction_id
            ),
            "provider_reference": purchase.provider_reference,
            "verified_payment_type": verified_payment_type,
        },
        completed_at=timezone.now(),
    )

    # ---------------------------------------------
    # MARK PURCHASE COMPLETED
    # ---------------------------------------------

    purchase.status = "completed"

    purchase.metadata = {
        **(purchase.metadata or {}),
        "flutterwave_transaction_id": str(
            verified_transaction_id
        ),
        "verified_amount": str(verified_amount),
        "verified_currency": verified_currency,
        "verified_payment_type": verified_payment_type,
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