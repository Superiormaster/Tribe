from uuid import uuid4

import requests
from django.conf import settings
from decimal import Decimal


FLUTTERWAVE_BASE_URL = "https://api.flutterwave.com/v3"


def flutterwave_headers():
    return {
        "Authorization": f"Bearer {settings.FLW_SECRET_KEY}",
        "Content-Type": "application/json",
        "Accept": "application/json",
    }


def get_flutterwave_banks(country="NG"):
    try:
        response = requests.get(
            f"{FLUTTERWAVE_BASE_URL}/banks/{country}",
            headers=flutterwave_headers(),
            params={
                "include_provider_type": 1,
            },
            timeout=15,
        )
    except requests.exceptions.Timeout as exc:
        raise RuntimeError(
            "Flutterwave took too long to retrieve banks."
        ) from exc

    except requests.exceptions.RequestException as exc:
        raise RuntimeError(
            "Unable to connect to Flutterwave."
        ) from exc

    try:
        data = response.json()
    except ValueError as exc:
        raise RuntimeError(
            f"Flutterwave returned an invalid response "
            f"(HTTP {response.status_code})."
        ) from exc

    if response.status_code >= 400:
        raise ValueError(
            data.get(
                "message",
                f"Flutterwave rejected the request "
                f"(HTTP {response.status_code}).",
            )
        )

    if data.get("status") != "success":
        raise ValueError(
            data.get(
                "message",
                "Unable to retrieve banks.",
            )
        )

    return data.get("data", [])


def resolve_flutterwave_account(
    account_number,
    bank_code,
    country="NG",
):
    payload = {
        "account_number": account_number,
        "account_bank": bank_code,
        "country": country,
    }

    try:
        response = requests.post(
            f"{FLUTTERWAVE_BASE_URL}/accounts/resolve",
            headers=flutterwave_headers(),
            json=payload,
            timeout=15,
        )

    except requests.exceptions.Timeout as exc:
        raise RuntimeError(
            "Flutterwave took too long to verify the bank account. "
            "Please try again."
        ) from exc

    except requests.exceptions.RequestException as exc:
        raise RuntimeError(
            "Unable to connect to Flutterwave. "
            "Please try again shortly."
        ) from exc

    try:
        data = response.json()
    except ValueError as exc:
        raise RuntimeError(
            f"Flutterwave returned an invalid response "
            f"(HTTP {response.status_code})."
        ) from exc

    if response.status_code >= 400:
        raise ValueError(
            data.get(
                "message",
                f"Flutterwave rejected the request "
                f"(HTTP {response.status_code}).",
            )
        )

    if data.get("status") != "success":
        raise ValueError(
            data.get(
                "message",
                "Unable to verify bank account.",
            )
        )

    account = data.get("data")

    if not account:
        raise ValueError(
            "Flutterwave did not return account details."
        )

    return account

def validate_international_bank_account(
    *,
    currency,
    country,
    account_number,
    beneficiary_name,
    bank_name,
    routing_number="",
    swift_code="",
    account_type="",
    beneficiary_address="",
    postal_code="",
    street_number="",
    street_name="",
    city="",
    email="",
    first_name="",
    last_name="",
    beneficiary_merchant_name="",
):
    currency = currency.upper()
    country = country.upper()

    errors = {}

    if currency == "USD":
        if country != "US":
            errors["country"] = "USD international accounts must currently use the US."

        if not routing_number:
            errors["routing_number"] = "Routing number is required."

        if not swift_code:
            errors["swift_code"] = "SWIFT code is required."

        if account_type not in {"checking", "depository"}:
            errors["account_type"] = (
                "USD account type must be checking or depository."
            )

        if not beneficiary_address:
            errors["beneficiary_address"] = "Beneficiary address is required."

        if not postal_code:
            errors["postal_code"] = "Postal code is required."

        if not street_number:
            errors["street_number"] = "Street number is required."

        if not street_name:
            errors["street_name"] = "Street name is required."

    elif currency == "GBP":
        if country != "GB":
            errors["country"] = "GBP international accounts must currently use the UK."

        if not routing_number:
            errors["routing_number"] = "Routing number is required."

        if account_type not in {"personal", "corporate"}:
            errors["account_type"] = (
                "GBP account type must be personal or corporate."
            )

        if account_type == "personal":
            if not first_name:
                errors["first_name"] = "First name is required."

            if not last_name:
                errors["last_name"] = "Last name is required."

        if account_type == "corporate":
            if not beneficiary_merchant_name:
                errors["beneficiary_merchant_name"] = (
                    "Business name is required."
                )

    elif currency == "EUR":
        if country not in {
            "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE",
            "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV",
            "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK",
            "SI", "ES",
        }:
            errors["country"] = (
                "EUR accounts must currently be in a supported SEPA country."
            )

        if not routing_number:
            errors["routing_number"] = "Routing number is required."

        if not swift_code:
            errors["swift_code"] = "SWIFT code is required."

        if not postal_code:
            errors["postal_code"] = "Postal code is required."

        if not street_number:
            errors["street_number"] = "Street number is required."

        if not street_name:
            errors["street_name"] = "Street name is required."

        if not city:
            errors["city"] = "City is required."

    else:
        errors["currency"] = "Unsupported international currency."

    if not account_number:
        errors["account_number"] = "Account number is required."

    if not beneficiary_name:
        errors["beneficiary_name"] = "Beneficiary name is required."

    if not bank_name:
        errors["bank_name"] = "Bank name is required."

    if errors:
        raise ValueError(errors)

    return {
        "currency": currency,
        "country": country,
        "account_number": account_number,
        "beneficiary_name": beneficiary_name,
        "bank_name": bank_name,
        "routing_number": routing_number,
        "swift_code": swift_code,
        "account_type": account_type,
        "beneficiary_address": beneficiary_address,
        "postal_code": postal_code,
        "street_number": street_number,
        "street_name": street_name,
        "city": city,
        "email": email,
        "first_name": first_name,
        "last_name": last_name,
        "beneficiary_merchant_name": beneficiary_merchant_name,
    }

def initialize_flutterwave_payment(
    *,
    amount,
    currency,
    tx_ref,
    redirect_url,
    customer_email,
    customer_name="",
    customer_phone="",
    title="Tribe Payment",
):
    payload = {
        "amount": str(amount),
        "currency": currency,
        "tx_ref": tx_ref,
        "redirect_url": redirect_url,
        "payment_options": "card",
        "customer": {
            "email": customer_email,
            "name": customer_name,
            "phonenumber": customer_phone,
        },
        "customizations": {
            "title": title,
            "description": "Payment on Tribe",
        },
    }

    response = requests.post(
        f"{FLUTTERWAVE_BASE_URL}/payments",
        headers=flutterwave_headers(),
        json=payload,
        timeout=20,
    )

    response.raise_for_status()

    data = response.json()

    if data.get("status") != "success":
        raise ValueError(
            data.get(
                "message",
                "Unable to initialize payment.",
            )
        )

    link = data.get("data", {}).get("link")

    if not link:
        raise ValueError(
            "Flutterwave did not return a checkout link."
        )

    return link


def create_flutterwave_virtual_account(
    *,
    amount,
    email,
    tx_ref,
    firstname="",
    lastname="",
    phonenumber="",
    currency="NGN",
    expires=3600,
    narration="Tribe Payment",
):
    """
    Create a temporary Flutterwave virtual account
    for a one-time bank-transfer payment.

    Flutterwave v3:
    POST /virtual-account-numbers
    """

    if currency != "NGN":
        raise ValueError(
            "Flutterwave virtual bank accounts currently "
            "support NGN for this Tribe payment flow."
        )

    if not email:
        raise ValueError(
            "Customer email is required to create "
            "a Flutterwave virtual account."
        )

    if not tx_ref:
        raise ValueError(
            "A unique transaction reference is required."
        )

    amount = Decimal(str(amount))

    if amount is None or float(amount) <= 0:
        raise ValueError(
            "Virtual account amount must be greater than zero."
        )

    payload = {
        "email": email,
        "amount": int(amount),
        "currency": currency,
        "tx_ref": tx_ref,
        "firstname": firstname,
        "lastname": lastname,
        "phonenumber": phonenumber,
        "is_permanent": False,
        "expires": expires,
        "narration": narration,
    }

    try:
        response = requests.post(
            f"{FLUTTERWAVE_BASE_URL}/virtual-account-numbers",
            headers=flutterwave_headers(),
            json=payload,
            timeout=20,
        )

    except requests.exceptions.Timeout as exc:
        raise RuntimeError(
            "Flutterwave took too long to generate the "
            "transfer account. Please try again."
        ) from exc

    except requests.exceptions.RequestException as exc:
        raise RuntimeError(
            "Unable to connect to Flutterwave while generating "
            "the transfer account."
        ) from exc

    try:
        data = response.json()
    except ValueError as exc:
        raise RuntimeError(
            f"Flutterwave returned an invalid response "
            f"(HTTP {response.status_code})."
        ) from exc

    if response.status_code >= 400:
        raise ValueError(
            data.get(
                "message",
                f"Flutterwave rejected the request "
                f"(HTTP {response.status_code}).",
            )
        )

    if data.get("status") != "success":
        raise ValueError(
            data.get(
                "message",
                "Unable to create Flutterwave virtual account.",
            )
        )

    account = data.get("data")

    if not account:
        raise ValueError(
            "Flutterwave did not return virtual account details."
        )

    account_number = account.get("account_number")

    if not account_number:
        raise ValueError(
            "Flutterwave did not return an account number."
        )

    return account


def get_flutterwave_virtual_account(order_ref):
    """
    Retrieve an existing virtual account using
    Flutterwave's order reference.
    """

    if not order_ref:
        raise ValueError(
            "Flutterwave order reference is required."
        )

    response = requests.get(
        f"{FLUTTERWAVE_BASE_URL}/virtual-account-numbers/{order_ref}",
        headers=flutterwave_headers(),
        timeout=20,
    )

    response.raise_for_status()

    data = response.json()

    if data.get("status") != "success":
        raise ValueError(
            data.get(
                "message",
                "Unable to retrieve virtual account.",
            )
        )

    return data.get("data")


def verify_flutterwave_transaction(transaction_id):
    response = requests.get(
        f"{FLUTTERWAVE_BASE_URL}/transactions/{transaction_id}/verify",
        headers=flutterwave_headers(),
        timeout=20,
    )

    response.raise_for_status()

    data = response.json()

    if data.get("status") != "success" or not data.get("data"):
        raise ValueError(
            data.get(
                "message",
                "Unable to verify payment.",
            )
        )

    return data["data"]


def verify_flutterwave_transaction_by_reference(tx_ref):
    """
    Verify a Flutterwave transaction using its reference.
    """

    tx_ref = str(tx_ref or "").strip()

    if not tx_ref:
        raise ValueError(
            "Transaction reference is required."
        )

    try:
        response = requests.get(
            f"{FLUTTERWAVE_BASE_URL}/transactions/verify_by_reference",
            headers=flutterwave_headers(),
            params={"tx_ref": tx_ref},
            timeout=30,
        )

    except requests.exceptions.Timeout as exc:
        raise RuntimeError(
            "Flutterwave verification timed out."
        ) from exc

    except requests.exceptions.RequestException as exc:
        raise RuntimeError(
            "Unable to connect to Flutterwave."
        ) from exc

    try:
        result = response.json()
    except ValueError as exc:
        raise RuntimeError(
            "Flutterwave returned an invalid response."
        ) from exc

    if response.status_code >= 500:
        raise RuntimeError(
            "Flutterwave is temporarily unavailable."
        )

    if response.status_code >= 400:
        raise ValueError(
            result.get(
                "message",
                "Unable to verify this payment.",
            )
        )

    if (
        result.get("status") != "success"
        or not isinstance(result.get("data"), dict)
    ):
        raise ValueError(
            "Flutterwave has not confirmed this transaction."
        )

    return result["data"]


def generate_payment_reference(prefix="TRIBE"):
    return f"{prefix}-{uuid4().hex}"