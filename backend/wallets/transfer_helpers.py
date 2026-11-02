from decimal import Decimal

from django.db import transaction

from wallets.premium.models import PaymentTransaction
from wallets.services.flutterwave import (
    create_flutterwave_virtual_account,
    generate_payment_reference,
)


def get_user_name_parts(user):
    full_name = (
        getattr(user, "get_full_name", lambda: "")()
        or getattr(user, "username", "")
        or "Tribe User"
    ).strip()

    parts = full_name.split()

    firstname = parts[0] if parts else "Tribe"
    lastname = " ".join(parts[1:]) if len(parts) > 1 else "User"

    return firstname, lastname


def create_bank_transfer_payment(
    *,
    user,
    amount,
    currency,
    transaction_type,
    metadata,
    narration,
    reference=None,
):
    """
    Creates the internal pending payment first,
    then creates the Flutterwave temporary account.
    """

    amount = Decimal(str(amount))

    reference = reference or generate_payment_reference("TRIBE")

    firstname, lastname = get_user_name_parts(user)

    email = getattr(user, "email", None)

    if not email:
        raise ValueError(
            "Your account must have an email address "
            "before you can use bank transfer."
        )

    payment = PaymentTransaction.objects.create(
        user=user,
        reference=reference,
        amount=amount,
        currency=currency,
        transaction_type=transaction_type,
        provider="flutterwave",
        status=PaymentTransaction.STATUS_PENDING,
        provider_response={},
    )

    try:
        flutterwave_data = create_flutterwave_virtual_account(
            amount=amount,
            email=email,
            tx_ref=reference,
            firstname=firstname,
            lastname=lastname,
            phonenumber=getattr(
                user,
                "phone_number",
                "",
            ) or "",
            currency=currency,
            expires=3600,
            narration=narration,
        )

    except Exception:
        payment.status = PaymentTransaction.STATUS_FAILED
        payment.provider_response = {
            "error": "Unable to create virtual account."
        }
        payment.save(
            update_fields=[
                "status",
                "provider_response",
            ]
        )
        raise

    payment.provider_reference = (
        flutterwave_data.get("flw_ref", "")
    )

    payment.provider_response = {
        "flutterwave": flutterwave_data,
        "metadata": metadata,
    }

    payment.save(
        update_fields=[
            "provider_reference",
            "provider_response",
        ]
    )

    return payment, flutterwave_data

def serialize_transfer_details(
    *,
    payment,
    flutterwave_data,
):
    return {
        "bank_name": flutterwave_data.get(
            "bank_name",
            "",
        ),
        "account_name": flutterwave_data.get(
            "note",
            "Tribe",
        ),
        "account_number": flutterwave_data.get(
            "account_number",
            "",
        ),
        "amount": str(payment.amount),
        "currency": payment.currency,
        "transfer_reference": payment.reference,
        "expires_at": flutterwave_data.get(
            "expiry_date"
        ),
    }