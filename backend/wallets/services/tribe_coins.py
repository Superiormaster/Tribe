from decimal import Decimal
from uuid import uuid4

from django.db import transaction
from django.utils import timezone

from wallets.tribe_coins.models import (
    TribeCoinAccount,
    TribeCoinTransaction,
)


ZERO = Decimal("0.00000000")


def generate_challenge_reference(prefix="TRBC-CHALLENGE"):
    return f"{prefix}-{uuid4().hex}"


@transaction.atomic
def credit_tribe_coin_earnings(
    *,
    user,
    amount,
    source,
    source_type,
    source_id,
    description="",
    metadata=None,
):
    """
    Credit earned TRBC to reward_balance.

    Challenge winnings must enter the Reward balance,
    not purchased_balance.
    """

    amount = Decimal(str(amount))

    if amount <= ZERO:
        raise ValueError("TRBC reward must be greater than zero.")

    account, _ = (
        TribeCoinAccount.objects
        .select_for_update()
        .get_or_create(user=user)
    )

    account.earnings_balance += amount
    account.lifetime_earned += amount

    account.save(
        update_fields=[
            "earnings_balance",
            "lifetime_earned",
            "updated_at",
        ]
    )

    transaction_record = (
        TribeCoinTransaction.objects.create(
            account=account,
            transaction_type=(
                TribeCoinTransaction.TYPE_EARNINGS
            ),
            source=source,
            balance_type=(
                TribeCoinTransaction.BALANCE_EARNINGS
            ),
            direction=(
                TribeCoinTransaction.DIRECTION_CREDIT
            ),
            amount=amount,
            description=description,
            reference=generate_challenge_reference(
                "TRBC-CHALLENGE-EARNINGS"
            ),
            source_type=source_type,
            source_id=str(source_id),
            metadata=metadata or {},
            completed_at=timezone.now(),
        )
    )

    return {
        "account": account,
        "amount": amount,
        "transaction": transaction_record,
    }