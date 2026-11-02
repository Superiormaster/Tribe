# wallets/services/exchange_rates.py

from decimal import Decimal
from datetime import timedelta
from django.utils.dateparse import parse_datetime

import requests
from django.core.cache import cache
from django.utils import timezone

from wallets.utils.currency import (
    quantize_money,
    validate_currency,
)


FRANKFURTER_URL = "https://api.frankfurter.dev/v2/rate"

EXCHANGE_RATE_CACHE_TIMEOUT = 60 * 60

BASE_CURRENCY = "NGN"

SUPPORTED_DISPLAY_CURRENCIES = (
    "NGN",
    "USD",
    "EUR",
    "GBP",
)

RATE_CACHE_KEY = "currency_rates:ngn"

RATE_CURRENCIES = (
    "USD",
    "EUR",
    "GBP",
)

def _get_cached_rates():
    return cache.get(RATE_CACHE_KEY)


def _cache_expiry():
    return timezone.now() + timedelta(
        seconds=EXCHANGE_RATE_CACHE_TIMEOUT
    )


# ============================================================
# PROVIDER
# ============================================================

def _fetch_ngn_rates():
    """
    Fetch NGN -> USD/EUR/GBP rates from Frankfurter.

    The returned values represent:

        1 NGN = X USD
        1 NGN = X EUR
        1 NGN = X GBP
    """

    rates = {
        "NGN": Decimal("1"),
    }

    for currency in RATE_CURRENCIES:
        response = requests.get(
            f"{FRANKFURTER_URL}/"
            f"{BASE_CURRENCY.lower()}/"
            f"{currency.lower()}",
            timeout=5,
        )

        response.raise_for_status()

        data = response.json()

        rates[currency] = Decimal(
            str(data["rate"])
        )

    return rates

def refresh_currency_rates():
    """
    Fetch fresh NGN-based exchange rates and cache them.

    Returns the complete rate snapshot.
    """

    rates = _fetch_ngn_rates()

    now = timezone.now()
    expires_at = now + timedelta(
        seconds=EXCHANGE_RATE_CACHE_TIMEOUT
    )

    payload = {
        "base_currency": BASE_CURRENCY,
        "rates": {
            currency: str(rate)
            for currency, rate in rates.items()
        },
        "cached_at": now.isoformat(),
        "expires_at": expires_at.isoformat(),
    }

    cache.set(
        RATE_CACHE_KEY,
        payload,
        timeout=EXCHANGE_RATE_CACHE_TIMEOUT,
    )

    return payload

def get_currency_rates(
    force_refresh=False,
):
    """
    Return the cached NGN currency snapshot.

    If the cache is missing or force_refresh=True,
    fetch fresh rates from the provider.
    """

    if not force_refresh:
        cached = _get_cached_rates()

        if cached is not None:
            return cached

    return refresh_currency_rates()

def get_currency_rates_status():
    """
    Return the current currency-rate cache status.

    This is intended for the frontend.
    """

    cached = _get_cached_rates()

    if cached is None:
        return {
            "available": False,
            "expired": True,
            "needs_refresh": True,
            "base_currency": BASE_CURRENCY,
            "rates": {},
            "cached_at": None,
            "expires_at": None,
        }

    expires_at = cached.get("expires_at")

    expired = False

    if expires_at:
        try:
            expires_at = parse_datetime(expires_at)

            expired = (
                expires_at is None
                or timezone.now() >= expires_at
            )

        except (ValueError, TypeError):
            expired = True
    else:
        expired = True

    return {
        "available": True,
        "expired": expired,
        "needs_refresh": expired,
        "base_currency": cached.get(
            "base_currency",
            BASE_CURRENCY,
        ),
        "rates": cached.get(
            "rates",
            {},
        ),
        "cached_at": cached.get("cached_at"),
        "expires_at": cached.get("expires_at"),
    }

def get_exchange_rate(
    base_currency: str,
    target_currency: str,
) -> Decimal:
    """
    Get the exchange rate between supported fiat currencies.

    Rates are maintained internally from NGN.

    Example:

        NGN -> USD
        USD -> NGN
        USD -> EUR
        EUR -> GBP

    are calculated from the cached NGN snapshot.
    """

    base = validate_currency(
        base_currency
    )

    target = validate_currency(
        target_currency
    )

    if base == target:
        return Decimal("1")

    if base == "TRBC" or target == "TRBC":
        raise ValueError(
            "TRBC conversion is not supported by the "
            "fiat exchange-rate service."
        )

    snapshot = get_currency_rates()

    rates = snapshot["rates"]

    base_rate = Decimal(
        str(rates[base])
    )

    target_rate = Decimal(
        str(rates[target])
    )

    # rates are expressed as:
    #
    # 1 NGN = X target currency
    #
    # Therefore:
    #
    # base -> target
    #
    # target_rate / base_rate

    return target_rate / base_rate


# ============================================================
# AMOUNT CONVERSION
# ============================================================

def convert_amount(
    amount,
    base_currency: str,
    target_currency: str,
) -> Decimal:
    """
    Convert an amount between supported fiat currencies.

    Existing callers can continue importing this function.
    """

    base = validate_currency(
        base_currency
    )

    target = validate_currency(
        target_currency
    )

    amount = Decimal(
        str(amount)
    )

    if base == target:
        return quantize_money(
            amount,
            target,
        )

    if base == "TRBC" or target == "TRBC":
        raise ValueError(
            "TRBC conversion is not supported by the "
            "fiat currency conversion service."
        )

    rate = get_exchange_rate(
        base,
        target,
    )

    converted = amount * rate

    return quantize_money(
        converted,
        target,
    )