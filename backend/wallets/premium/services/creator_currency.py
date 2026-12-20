from decimal import Decimal

import requests

from wallets.selectors.settings import (
    get_or_create_monetization_settings,
)

from wallets.utils.currency import quantize_money
from wallets.services.exchange_rates import convert_amount


def convert_to_user_currency(
    amount,
    source_currency,
    user,
):
    """
    Convert an amount into the viewing user's
    configured monetization currency.

    Falls back to the original currency if conversion fails.
    """

    source_currency = (
        source_currency or "NGN"
    ).upper()

    amount = quantize_money(
        Decimal(str(amount))
    )

    if not user or not user.is_authenticated:
        target_currency = "NGN"
    else:
        settings = get_or_create_monetization_settings(
            user
        )

        target_currency = (
            settings.currency or "NGN"
        ).upper()

    if source_currency == target_currency:
        return {
            "amount": str(amount),
            "currency": source_currency,
        }

    try:
        converted_amount = convert_amount(
            amount=amount,
            base_currency=source_currency,
            target_currency=target_currency,
        )

        return {
            "amount": str(
                quantize_money(
                    Decimal(str(converted_amount))
                )
            ),
            "currency": target_currency,
        }

    except (
        ValueError,
        KeyError,
        requests.RequestException,
    ):
        return {
            "amount": str(amount),
            "currency": source_currency,
        }


# Backward compatibility for existing imports.
def convert_to_creator_currency(
    amount,
    source_currency,
    creator,
):
    return convert_to_user_currency(
        amount=amount,
        source_currency=source_currency,
        user=creator,
    )