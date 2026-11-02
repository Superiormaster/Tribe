from decimal import Decimal, ROUND_HALF_UP

from wallets.constants import (
    TRBC_REFERENCE_CURRENCY,
    TRBC_WITHDRAWAL_VALUE_USD,
)
from wallets.services.exchange_rates import convert_amount
from wallets.utils.currency import validate_currency


RATE_PLACES = Decimal("0.00000001")


def get_trbc_withdrawal_rate(target_currency: str) -> Decimal:
    """
    Return the reference withdrawal value of 1 TRBC
    in the requested fiat currency.

    TRBC_WITHDRAWAL_VALUE_USD is the configured USD
    reference value for one TRBC.

    This does not guarantee that TRBC can be withdrawn
    at this rate.
    """
    target = validate_currency(target_currency)

    if target == TRBC_REFERENCE_CURRENCY:
        amount = Decimal(str(TRBC_WITHDRAWAL_VALUE_USD))
    else:
        amount = Decimal(
            str(
                convert_amount(
                    TRBC_WITHDRAWAL_VALUE_USD,
                    TRBC_REFERENCE_CURRENCY,
                    target,
                )
            )
        )

    return amount.quantize(
        RATE_PLACES,
        rounding=ROUND_HALF_UP,
    )