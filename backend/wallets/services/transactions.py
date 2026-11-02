from django.db import transaction as db_transaction
from django.utils import timezone

from wallets.models import Wallet, WalletTransaction
from wallets.utils.currency import (
    quantize_money,
    validate_positive_amount,
)
from wallets.utils.reference import generate_transaction_reference


def create_transaction(
    wallet: Wallet,
    transaction_type: str,
    amount,
    description: str,
    status="pending",
    currency: str | None = None,
    metadata: dict | None = None,
    reference: str | None = None,
    direction="credit",
    withdrawal=None,
):
    """
    Create a wallet transaction.

    Withdrawal transactions use direction='debit'
    and are linked to their Withdrawal record.
    """

    amount = quantize_money(
        validate_positive_amount(amount)
    )

    currency = (
        currency or wallet.currency
    ).upper()

    if direction not in ("credit", "debit"):
        raise ValueError(
            "Transaction direction must be credit or debit."
        )

    if metadata is None:
        metadata = {}

    if reference is None:
        reference = generate_transaction_reference()

    return WalletTransaction.objects.create(
        wallet=wallet,
        transaction_type=transaction_type,
        direction=direction,
        status=status,
        amount=amount,
        currency=currency,
        description=description,
        reference=reference,
        withdrawal=withdrawal,
        metadata=metadata,
    )


@db_transaction.atomic
def complete_transaction(transaction_id):
    wallet_transaction = (
        WalletTransaction.objects
        .select_for_update()
        .get(id=transaction_id)
    )

    if wallet_transaction.status == "completed":
        return wallet_transaction

    if wallet_transaction.status in (
        "failed",
        "cancelled",
        "reversed",
    ):
        raise ValueError(
            "This transaction cannot be completed."
        )

    wallet_transaction.status = "completed"
    wallet_transaction.completed_at = timezone.now()

    wallet_transaction.save(
        update_fields=[
            "status",
            "completed_at",
            "updated_at",
        ]
    )

    return wallet_transaction


@db_transaction.atomic
def fail_transaction(transaction_id, reason=None):
    wallet_transaction = (
        WalletTransaction.objects
        .select_for_update()
        .get(id=transaction_id)
    )

    if wallet_transaction.status == "failed":
        return wallet_transaction

    if wallet_transaction.status in (
        "completed",
        "cancelled",
        "reversed",
    ):
        raise ValueError(
            "This transaction can no longer be failed."
        )

    wallet_transaction.status = "failed"

    metadata = dict(
        wallet_transaction.metadata or {}
    )

    if reason:
        metadata["failure_reason"] = reason

    wallet_transaction.metadata = metadata

    wallet_transaction.save(
        update_fields=[
            "status",
            "metadata",
            "updated_at",
        ]
    )

    return wallet_transaction


@db_transaction.atomic
def cancel_transaction(transaction_id, reason=None):
    wallet_transaction = (
        WalletTransaction.objects
        .select_for_update()
        .get(id=transaction_id)
    )

    if wallet_transaction.status == "cancelled":
        return wallet_transaction

    if wallet_transaction.status != "pending":
        raise ValueError(
            "Only pending transactions can be cancelled."
        )

    wallet_transaction.status = "cancelled"

    metadata = dict(
        wallet_transaction.metadata or {}
    )

    if reason:
        metadata["cancellation_reason"] = reason

    wallet_transaction.metadata = metadata

    wallet_transaction.save(
        update_fields=[
            "status",
            "metadata",
            "updated_at",
        ]
    )

    return wallet_transaction