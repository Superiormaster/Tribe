# wallets/services/flutterwave_payouts.py

from decimal import Decimal, InvalidOperation

import requests
from django.conf import settings


FLUTTERWAVE_BASE_URL = "https://api.flutterwave.com/v3"

SUPPORTED_CURRENCIES = {"NGN", "USD", "GBP", "EUR"}

REQUEST_TIMEOUT = (15, 30)


class FlutterwavePayoutError(Exception):
    """Base exception for Flutterwave payout errors."""


class FlutterwaveConfigurationError(FlutterwavePayoutError):
    """Flutterwave is not configured for transfers."""


class FlutterwaveRequestError(FlutterwavePayoutError):
    """Flutterwave rejected a request or returned an invalid response."""


class FlutterwaveUncertainResult(FlutterwavePayoutError):
    """
    Transfer outcome is uncertain.

    Preserve the HTTP status and provider response for
    reconciliation and diagnosis.
    """

    def __init__(
        self,
        message,
        *,
        http_status=None,
        provider_response=None,
    ):
        super().__init__(message)
        self.http_status = http_status
        self.provider_response = provider_response or {}


def _headers():
    secret_key = getattr(settings, "FLW_SECRET_KEY", "")

    if not secret_key:
        raise FlutterwaveConfigurationError(
            "FLW_SECRET_KEY is not configured."
        )

    return {
        "Authorization": f"Bearer {secret_key}",
        "Content-Type": "application/json",
        "Accept": "application/json",
    }


def _request(method, path, *, params=None, payload=None):
    url = f"{FLUTTERWAVE_BASE_URL}{path}"

    is_transfer_submission = (
        method.upper() == "POST"
        and path == "/transfers"
    )

    try:
        response = requests.request(
            method=method,
            url=url,
            headers=_headers(),
            params=params,
            json=payload,
            timeout=REQUEST_TIMEOUT,
        )

    except requests.exceptions.Timeout as exc:
        if is_transfer_submission:
            raise FlutterwaveUncertainResult(
                "Flutterwave timed out during transfer submission. "
                "The transfer may have been accepted.",
            ) from exc

        raise FlutterwaveRequestError(
            "Flutterwave request timed out."
        ) from exc

    except requests.exceptions.RequestException as exc:
        if is_transfer_submission:
            raise FlutterwaveUncertainResult(
                "The connection failed during transfer submission. "
                "The transfer outcome is unknown.",
            ) from exc

        raise FlutterwaveRequestError(
            "The connection to Flutterwave failed."
        ) from exc

    try:
        data = response.json()

    except ValueError as exc:
        if is_transfer_submission:
            raise FlutterwaveUncertainResult(
                "Flutterwave returned an unreadable transfer response.",
                http_status=response.status_code,
                provider_response={
                    "http_status": response.status_code,
                    "response_text": response.text[:4000],
                },
            ) from exc

        raise FlutterwaveRequestError(
            "Flutterwave returned an invalid response."
        ) from exc

    if not isinstance(data, dict):
        data = {
            "unexpected_response": str(data)[:4000],
        }

    if response.status_code >= 400:
        if is_transfer_submission:
            raise FlutterwaveUncertainResult(
                (
                    "Flutterwave returned HTTP "
                    f"{response.status_code} during transfer submission. "
                    "Reconcile the reference before any retry."
                ),
                http_status=response.status_code,
                provider_response=data,
            )

        raise FlutterwaveRequestError(
            (
                f"Flutterwave HTTP {response.status_code}: "
                f"{data.get('message', 'Request failed.')}"
            )
        )

    if data.get("status") != "success":
        if is_transfer_submission:
            raise FlutterwaveUncertainResult(
                "Flutterwave did not confirm transfer submission.",
                http_status=response.status_code,
                provider_response=data,
            )

        raise FlutterwaveRequestError(
            data.get("message", "Flutterwave request failed.")
        )

    return data.get("data")


def _required(value, field_name):
    value = str(value or "").strip()

    if not value:
        raise FlutterwavePayoutError(
            f"Missing beneficiary field: {field_name}."
        )

    return value


def _money(value):
    try:
        amount = Decimal(str(value))
    except (InvalidOperation, TypeError, ValueError) as exc:
        raise FlutterwavePayoutError(
            "The transfer amount is invalid."
        ) from exc

    if not amount.is_finite() or amount <= 0:
        raise FlutterwavePayoutError(
            "The transfer amount must be greater than zero."
        )

    return amount


def get_flutterwave_transfer_fee(amount, currency):
    """
    Retrieve the current account-transfer fee quote.

    The returned fee must be interpreted using the currency
    and structure returned by Flutterwave. Do not assume
    the fee is denominated in NGN.
    """
    currency = str(currency or "").upper()

    if currency not in SUPPORTED_CURRENCIES:
        raise FlutterwavePayoutError(
            "Unsupported payout currency."
        )

    amount = _money(amount)

    data = _request(
        "GET",
        "/transfers/fee",
        params={
            "amount": str(amount),
            "currency": currency,
            "type": "account",
        },
    )

    if isinstance(data, list):
        matching = [
            item for item in data
            if str(item.get("currency", "")).upper() == currency
        ]

        if not matching:
            raise FlutterwavePayoutError(
                "Flutterwave did not return a fee for the payout currency."
            )

        data = matching[0]

    if not isinstance(data, dict):
        raise FlutterwavePayoutError(
            "Flutterwave returned an unsupported fee response."
        )

    fee = data.get("fee")

    if fee is None:
        raise FlutterwavePayoutError(
            "Flutterwave did not return a transfer fee."
        )

    fee = Decimal(str(fee))

    if not fee.is_finite() or fee < 0:
        raise FlutterwavePayoutError(
            "Flutterwave returned an invalid transfer fee."
        )

    return {
        "fee": fee,
        "currency": str(data.get("currency") or currency).upper(),
        "raw": data,
    }


def get_flutterwave_transfer_rate(
    *,
    amount,
    source_currency="NGN",
    destination_currency,
):
    """
    Retrieve Flutterwave's cross-border transfer rate.

    Flutterwave's rate endpoint takes the destination amount.
    Its response includes the corresponding source amount.
    """
    source_currency = str(source_currency).upper()
    destination_currency = str(destination_currency).upper()

    if source_currency not in SUPPORTED_CURRENCIES:
        raise FlutterwavePayoutError(
            "Unsupported source currency."
        )

    if destination_currency not in SUPPORTED_CURRENCIES:
        raise FlutterwavePayoutError(
            "Unsupported destination currency."
        )

    data = _request(
        "GET",
        "/transfers/rates",
        params={
            "amount": str(_money(amount)),
            "source_currency": source_currency,
            "destination_currency": destination_currency,
        },
    )

    if not isinstance(data, dict):
        raise FlutterwavePayoutError(
            "Flutterwave returned an invalid transfer-rate response."
        )

    rate = data.get("rate")
    source = data.get("source") or {}
    destination = data.get("destination") or {}

    if rate is None:
        raise FlutterwavePayoutError(
            "Flutterwave did not return an exchange rate."
        )

    rate = Decimal(str(rate))

    if not rate.is_finite() or rate <= 0:
        raise FlutterwavePayoutError(
            "Flutterwave returned an invalid exchange rate."
        )

    return {
        "rate": rate,
        "source": source,
        "destination": destination,
        "raw": data,
    }


def build_flutterwave_transfer_payload(
    *,
    bank_account,
    amount,
    reference,
):
    """
    Build the transfer payload using the stored BankAccount.

    No transfer is sent by this function.
    """
    currency = str(bank_account.currency or "").upper()
    country = str(bank_account.country or "").upper()
    amount = _money(amount)

    if currency not in SUPPORTED_CURRENCIES:
        raise FlutterwavePayoutError(
            "The beneficiary currency is unsupported."
        )

    account_number = _required(
        bank_account.account_number,
        "account_number",
    )

    beneficiary_name = _required(
        bank_account.account_name,
        "account_name",
    )

    reference = _required(reference, "reference")

    if currency == "NGN":
        if country != "NG":
            raise FlutterwavePayoutError(
                "NGN transfers require a Nigerian beneficiary account."
            )

        # Flutterwave's transfer API expects amount as a JSON number.
        # NGN transfers should use a whole-number amount.
        if amount != amount.to_integral_value():
            raise FlutterwavePayoutError(
                "NGN transfer amounts must be whole numbers."
            )

        payload = {
            "account_bank": _required(
                bank_account.bank_code,
                "bank_code",
            ),
            "account_number": account_number,
            "amount": int(amount),
            "currency": "NGN",
            "debit_currency": "NGN",
            "beneficiary_name": beneficiary_name,
            "reference": reference,
            "narration": "Tribe creator withdrawal",
        }

        return payload

    # International transfers: USD, GBP and EUR.
    #
    # Flutterwave's international transfer API expects an integer
    # amount and currency-specific beneficiary metadata.

    expected_country = {
        "USD": "US",
        "GBP": "GB",
    }

    if currency in expected_country:
        required_country = expected_country[currency]

        if country != required_country:
            raise FlutterwavePayoutError(
                f"{currency} transfers require a beneficiary "
                f"account registered in {required_country}."
            )

    if currency == "EUR" and country not in {
        "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE",
        "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV",
        "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK",
        "SI", "ES",
    }:
        raise FlutterwavePayoutError(
            "The beneficiary country is not supported by "
            "this EUR payout configuration."
        )

    # The documented transfer endpoint specifies an integer amount.
    if amount != amount.to_integral_value():
        raise FlutterwavePayoutError(
            f"{currency} transfer amounts must be whole numbers."
        )

    meta = {
        "routing_number": _required(
            bank_account.routing_number,
            "routing_number",
        ),
        "bank_name": _required(
            bank_account.bank_name,
            "bank_name",
        ),
    }

    if bank_account.beneficiary_email:
        meta["email"] = _required(
            bank_account.beneficiary_email,
            "beneficiary_email",
        )

    if currency == "USD":
        meta.update({
            "swift_code": _required(
                bank_account.swift_code,
                "swift_code",
            ),
            "account_type": _required(
                bank_account.account_type,
                "account_type",
            ),
            "beneficiary_address": _required(
                bank_account.beneficiary_address,
                "beneficiary_address",
            ),
            "postal_code": _required(
                bank_account.postal_code,
                "postal_code",
            ),
            "street_number": _required(
                bank_account.street_number,
                "street_number",
            ),
            "street_name": _required(
                bank_account.street_name,
                "street_name",
            ),
        })

        if meta["account_type"] not in {
            "checking",
            "depository",
        }:
            raise FlutterwavePayoutError(
                "USD account_type must be checking or depository."
            )

    elif currency == "GBP":
        account_type = _required(
            bank_account.account_type,
            "account_type",
        )

        if account_type not in {"personal", "corporate"}:
            raise FlutterwavePayoutError(
                "GBP account_type must be personal or corporate."
            )

        meta["account_type"] = account_type

        if account_type == "personal":
            meta["first_name"] = _required(
                bank_account.first_name,
                "first_name",
            )
            meta["last_name"] = _required(
                bank_account.last_name,
                "last_name",
            )

        elif account_type == "corporate":
            meta["beneficiary_merchant_name"] = _required(
                bank_account.beneficiary_merchant_name,
                "beneficiary_merchant_name",
            )

        # These fields are optional for GBP in Flutterwave's
        # international transfer documentation.
        optional_gbp_fields = {
            "swift_code": bank_account.swift_code,
            "email": bank_account.beneficiary_email,
            "beneficiary_address": bank_account.beneficiary_address,
            "postal_code": bank_account.postal_code,
            "street_number": bank_account.street_number,
            "street_name": bank_account.street_name,
            "city": bank_account.city,
        }

        for field, value in optional_gbp_fields.items():
            if value:
                meta[field] = str(value).strip()

    elif currency == "EUR":
        meta.update({
            "swift_code": _required(
                bank_account.swift_code,
                "swift_code",
            ),
            "postal_code": _required(
                bank_account.postal_code,
                "postal_code",
            ),
            "street_number": _required(
                bank_account.street_number,
                "street_number",
            ),
            "street_name": _required(
                bank_account.street_name,
                "street_name",
            ),
            "city": _required(
                bank_account.city,
                "city",
            ),
        })

    return {
        "account_number": account_number,
        "amount": int(amount),
        "currency": currency,
        "debit_currency": "NGN",
        "beneficiary_name": beneficiary_name,
        "reference": reference,
        "narration": "Tribe creator withdrawal",
        "meta": [meta],
    }


def submit_flutterwave_transfer(payload):
    """
    Submit one transfer.

    IMPORTANT:
    If the result is uncertain, do not call this again
    until the original reference has been reconciled.
    """
    return _request(
        "POST",
        "/transfers",
        payload=payload,
    )


def get_flutterwave_transfer(transfer_id):
    """
    Retrieve transfer status using Flutterwave's transfer ID.
    """
    transfer_id = str(transfer_id or "").strip()

    if not transfer_id:
        raise FlutterwavePayoutError(
            "A Flutterwave transfer ID is required."
        )

    return _request(
        "GET",
        f"/transfers/{transfer_id}",
    )


def find_flutterwave_transfer_by_reference(reference):
    """
    Look up a transfer by its exact merchant reference.

    Returns:
        dict: A matching transfer.
        None: The lookup succeeded, but no matching transfer
              was found.

    Raises:
        FlutterwavePayoutError: The lookup could not be completed.
    """
    reference = _required(reference, "reference")

    data = _request(
        "GET",
        "/transfers",
        params={
            "reference": reference,
            "page": 1,
        },
    )

    if isinstance(data, dict):
        items = data.get("data") or []
    elif isinstance(data, list):
        items = data
    else:
        raise FlutterwavePayoutError(
            "Flutterwave returned an unexpected transfer-list response."
        )

    for item in items:
        if (
            isinstance(item, dict)
            and str(item.get("reference") or "").strip() == reference
        ):
            return item

    return None