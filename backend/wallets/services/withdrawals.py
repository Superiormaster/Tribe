from datetime import timedelta

from django.db import transaction
from django.utils import timezone

from wallets.models import (
    Wallet,
    Withdrawal,
    WalletTransaction,
    BankAccount,
    WithdrawalAudit,
)

from wallets.services.transactions import (
    create_transaction,
)

from wallets.utils.currency import (
    validate_positive_amount,
    quantize_money,
)

from wallets.services.exchange_rates import (
    convert_amount,
    get_exchange_rate,
)

from wallets.utils.reference import (
    generate_withdrawal_reference,
)


class WithdrawalError(Exception):
    """Base withdrawal service error."""


class InsufficientBalanceError(WithdrawalError):
    """The wallet does not have enough available funds."""


class InvalidBankAccountError(WithdrawalError):
    """The selected payout account is invalid."""


class WithdrawalAlreadyExistsError(WithdrawalError):
    """A duplicate withdrawal was detected."""

def record_withdrawal_refund(withdrawal, reason, event):
    """
    Record one completed refund credit.

    Must be called inside the same atomic transaction
    that releases the wallet reservation.
    """

    existing = WalletTransaction.objects.filter(
        withdrawal=withdrawal,
        transaction_type="refund",
        direction="credit",
    ).first()

    if existing:
        raise WithdrawalError(
            "A refund already exists for this withdrawal. "
            "Reconciliation is required."
        )

    refund = create_transaction(
        wallet=withdrawal.wallet,
        transaction_type="refund",
        direction="credit",
        amount=withdrawal.amount,
        description=f"Refund for withdrawal {withdrawal.reference}",
        status="completed",
        currency=withdrawal.currency,
        withdrawal=withdrawal,
        metadata={
            "withdrawal_reference": withdrawal.reference,
            "reason": reason or "Withdrawal funds released.",
            "event": event,
            "automatic": event == "automatic_expiry",
        },
    )

    refund.completed_at = timezone.now()

    refund.save(
        update_fields=[
            "completed_at",
            "updated_at",
        ]
    )

    return refund


@transaction.atomic
def create_withdrawal(
    user,
    amount,
    currency,
    bank_account_id,
    *,
    metadata=None,
):
    """
    Create a withdrawal request.

    The requested amount is reserved immediately.
    No external payout is initiated here.

    The response deadline is seven days after creation.
    """

    amount = quantize_money(
        validate_positive_amount(amount)
    )

    metadata = dict(metadata or {})

    try:
        bank_account = (
            BankAccount.objects
            .select_for_update()
            .get(
                id=bank_account_id,
                user=user,
            )
        )
    except BankAccount.DoesNotExist:
        raise InvalidBankAccountError(
            "The selected bank account does not exist."
        )

    if not bank_account.is_active:
        raise InvalidBankAccountError(
            "This bank account is inactive."
        )

    if (
        bank_account.verification_status != "verified"
        or not bank_account.is_verified
    ):
        raise InvalidBankAccountError(
            "The selected bank account has not been verified."
        )

    try:
        wallet = (
            Wallet.objects
            .select_for_update()
            .get(user=user)
        )
    except Wallet.DoesNotExist:
        raise WithdrawalError(
            "Your wallet could not be found."
        )

    requested_currency = (
        currency or ""
    ).upper()

    wallet_currency = (
        wallet.currency or ""
    ).upper()

    if wallet_currency != "NGN":
        raise WithdrawalError(
            "Withdrawals currently require an NGN wallet."
        )

    if requested_currency not in {
        "NGN",
        "USD",
        "EUR",
        "GBP",
    }:
        raise WithdrawalError(
            "The selected payout currency is not supported."
        )

    # The submitted amount is denominated in the
    # currency selected by the user.
    requested_amount = quantize_money(
        amount,
        requested_currency,
    )

    if requested_amount <= 0:
        raise WithdrawalError(
            "The withdrawal amount must be greater than zero."
        )

    exchange_rate = get_exchange_rate(
        requested_currency,
        wallet_currency,
    )

    exchange_rate_at = timezone.now()

    wallet_amount = quantize_money(
        requested_amount * exchange_rate,
        wallet_currency,
    )

    if wallet_amount <= 0:
        raise WithdrawalError(
            "The converted withdrawal amount must be greater than zero."
        )

    # Validate the beneficiary's currency against the
    # requested payout currency, not the wallet currency.
    bank_currency = (
        bank_account.currency or ""
    ).upper()

    if bank_currency != requested_currency:
        raise InvalidBankAccountError(
            "The selected bank account currency must match "
            "your selected payout currency."
        )

    if wallet.available_balance < wallet_amount:
        raise InsufficientBalanceError(
            "Insufficient available balance for this withdrawal."
        )

    now = timezone.now()

    withdrawal = Withdrawal.objects.create(
        wallet=wallet,
        bank_account=bank_account,
        amount=wallet_amount,
        currency=wallet_currency,
        payout_currency=requested_currency,
        requested_amount=requested_amount,
        exchange_rate=exchange_rate,
        exchange_rate_at=exchange_rate_at,
        status="pending",
        reference=generate_withdrawal_reference(),
        response_deadline=now + timedelta(days=7),
    )

    WithdrawalAudit.objects.create(
        withdrawal=withdrawal,
        actor=user,
        action="requested",
        previous_status="",
        new_status="pending",
        reason="Withdrawal request submitted.",
    )

    # Reserve the amount so it cannot be spent again.
    wallet.available_balance = quantize_money(
        wallet.available_balance - wallet_amount
    )

    wallet.pending_balance = quantize_money(
        wallet.pending_balance + wallet_amount
    )

    wallet.save(
        update_fields=[
            "available_balance",
            "pending_balance",
            "updated_at",
        ]
    )

    # Create the corresponding debit ledger entry.
    wallet_transaction = create_transaction(
        wallet=wallet,
        transaction_type="withdrawal",
        direction="debit",
        amount=wallet_amount,
        description="Withdrawal request",
        status="pending",
        currency=wallet_currency,
        withdrawal=withdrawal,
        metadata=metadata,
    )

    return {
        "withdrawal": withdrawal,
        "transaction": wallet_transaction,
        "wallet": wallet,
    }


@transaction.atomic
def cancel_withdrawal(
    withdrawal_id,
    user,
    reason=None,
):
    """
    Cancel a pending request and release its reserved funds.
    """

    try:
        withdrawal = (
            Withdrawal.objects
            .select_for_update()
            .get(
                id=withdrawal_id,
                wallet__user=user,
            )
        )
    except Withdrawal.DoesNotExist:
        raise WithdrawalError(
            "Withdrawal request not found."
        )

    if withdrawal.status != "pending":
        raise WithdrawalError(
            "Only pending withdrawals can be cancelled."
        )

    debit_entries = list(
        WalletTransaction.objects
        .select_for_update()
        .filter(
            withdrawal=withdrawal,
            transaction_type="withdrawal",
            direction="debit",
            status="pending",
        )
    )
    
    if len(debit_entries) != 1:
        raise WithdrawalError(
            "Original withdrawal debit is missing or duplicated. "
            "Reconciliation is required."
        )
    
    if WalletTransaction.objects.filter(
        withdrawal=withdrawal,
        transaction_type="refund",
        direction="credit",
    ).exists():
        raise WithdrawalError(
            "A refund already exists. Reconciliation is required."
        )

    wallet = (
        Wallet.objects
        .select_for_update()
        .get(id=withdrawal.wallet_id)
    )

    # Release the reserved amount.
    wallet.pending_balance = quantize_money(
        wallet.pending_balance - withdrawal.amount
    )

    wallet.available_balance = quantize_money(
        wallet.available_balance + withdrawal.amount
    )

    if wallet.pending_balance < 0:
        raise WithdrawalError(
            "Wallet reservation is inconsistent. "
            "Please contact support."
        )

    wallet.save(
        update_fields=[
            "available_balance",
            "pending_balance",
            "updated_at",
        ]
    )

    withdrawal.status = "cancelled"

    if reason:
        withdrawal.failure_reason = reason

    withdrawal.save(
        update_fields=[
            "status",
            "failure_reason",
            "updated_at",
        ]
    )
  
    record_withdrawal_refund(
        withdrawal,
        reason,
        event="withdrawal_cancellation",
    )

    ledger_entries = (
        WalletTransaction.objects
        .select_for_update()
        .filter(
            withdrawal=withdrawal,
            transaction_type="withdrawal",
            direction="debit",
            status="pending",
        )
    )

    for entry in ledger_entries:
        entry.status = "cancelled"

        entry_metadata = dict(
            entry.metadata or {}
        )

        if reason:
            entry_metadata["cancellation_reason"] = reason

        entry.metadata = entry_metadata

        entry.save(
            update_fields=[
                "status",
                "metadata",
                "updated_at",
            ]
        )

    return withdrawal


@transaction.atomic
def mark_withdrawal_under_review(
    withdrawal_id,
    *,
    actor,
    reason="",
):
    """
    Move a pending request into manual review.

    The reserved funds remain in pending_balance.
    """

    try:
        withdrawal = (
            Withdrawal.objects
            .select_for_update()
            .get(id=withdrawal_id)
        )
    except Withdrawal.DoesNotExist:
        raise WithdrawalError(
            "Withdrawal request not found."
        )

    if withdrawal.status != "pending":
        raise WithdrawalError(
            "Only pending withdrawals can enter review."
        )

    previous_status = withdrawal.status

    withdrawal.status = "under_review"

    withdrawal.save(
        update_fields=[
            "status",
            "updated_at",
        ]
    )

    WithdrawalAudit.objects.create(
        withdrawal=withdrawal,
        actor=actor,
        action="review_started",
        previous_status=previous_status,
        new_status=withdrawal.status,
        reason=reason,
    )

    return withdrawal


@transaction.atomic
def approve_withdrawal(
    withdrawal_id,
    *,
    actor,
    reason="",
):
    """
    Authorize a withdrawal for future payout.

    This function does NOT send money.
    """

    try:
        withdrawal = (
            Withdrawal.objects
            .select_for_update()
            .get(id=withdrawal_id)
        )
    except Withdrawal.DoesNotExist:
        raise WithdrawalError(
            "Withdrawal request not found."
        )

    if withdrawal.status not in (
        "pending",
        "under_review",
    ):
        raise WithdrawalError(
            "Only pending or reviewed withdrawals "
            "can be approved."
        )

    if not withdrawal.bank_account.is_active:
        raise InvalidBankAccountError(
            "The beneficiary bank account is inactive."
        )

    if (
        withdrawal.bank_account.verification_status
        != "verified"
        or not withdrawal.bank_account.is_verified
    ):
        raise InvalidBankAccountError(
            "The beneficiary bank account is no longer verified."
        )

    previous_status = withdrawal.status
    now = timezone.now()

    withdrawal.status = "approved"
    withdrawal.approved_at = now

    withdrawal.save(
        update_fields=[
            "status",
            "approved_at",
            "updated_at",
        ]
    )

    WithdrawalAudit.objects.create(
        withdrawal=withdrawal,
        actor=actor,
        action="approved",
        previous_status=previous_status,
        new_status=withdrawal.status,
        reason=reason,
    )

    return withdrawal


@transaction.atomic
def reject_withdrawal(
    withdrawal_id,
    *,
    actor,
    reason,
):
    """
    Reject a withdrawal request and release reserved funds.

    Only pending or under-review requests can be rejected.
    The transaction prevents a repeated rejection from
    returning the same funds twice.
    """

    reason = (reason or "").strip()

    if not reason:
        raise WithdrawalError(
            "A rejection reason is required."
        )

    try:
        withdrawal = (
            Withdrawal.objects
            .select_for_update()
            .get(id=withdrawal_id)
        )
    except Withdrawal.DoesNotExist:
        raise WithdrawalError(
            "Withdrawal request not found."
        )

    if withdrawal.status not in (
        "pending",
        "under_review",
    ):
        raise WithdrawalError(
            "Only pending or reviewed withdrawals "
            "can be rejected."
        )

    debit_entries = list(
        WalletTransaction.objects
        .select_for_update()
        .filter(
            withdrawal=withdrawal,
            transaction_type="withdrawal",
            direction="debit",
            status="pending",
        )
    )
    
    if len(debit_entries) != 1:
        raise WithdrawalError(
            "Original withdrawal debit is missing or duplicated. "
            "Reconciliation is required."
        )
    
    if WalletTransaction.objects.filter(
        withdrawal=withdrawal,
        transaction_type="refund",
        direction="credit",
    ).exists():
        raise WithdrawalError(
            "A refund already exists. Reconciliation is required."
        )

    wallet = (
        Wallet.objects
        .select_for_update()
        .get(id=withdrawal.wallet_id)
    )

    if wallet.pending_balance < withdrawal.amount:
        raise WithdrawalError(
            "The reserved balance is inconsistent. "
            "Reconcile this wallet before rejecting "
            "the request."
        )

    previous_status = withdrawal.status

    # Release the reserved funds.
    wallet.pending_balance = quantize_money(
        wallet.pending_balance - withdrawal.amount
    )

    wallet.available_balance = quantize_money(
        wallet.available_balance + withdrawal.amount
    )

    wallet.save(
        update_fields=[
            "available_balance",
            "pending_balance",
            "updated_at",
        ]
    )

    now = timezone.now()

    withdrawal.status = "rejected"
    withdrawal.failure_reason = reason
    withdrawal.rejected_at = now

    withdrawal.save(
        update_fields=[
            "status",
            "failure_reason",
            "rejected_at",
            "updated_at",
        ]
    )

    record_withdrawal_refund(
        withdrawal,
        reason,
        event="withdrawal_rejection",
    )

    ledger_entries = (
        WalletTransaction.objects
        .select_for_update()
        .filter(
            withdrawal=withdrawal,
            transaction_type="withdrawal",
            direction="debit",
            status="pending",
        )
    )

    for entry in ledger_entries:
        entry.status = "cancelled"

        entry_metadata = dict(
            entry.metadata or {}
        )

        entry_metadata["rejection_reason"] = reason

        entry.metadata = entry_metadata

        entry.save(
            update_fields=[
                "status",
                "metadata",
                "updated_at",
            ]
        )

    WithdrawalAudit.objects.create(
        withdrawal=withdrawal,
        actor=actor,
        action="rejected",
        previous_status=previous_status,
        new_status=withdrawal.status,
        reason=reason,
    )

    return withdrawal


@transaction.atomic
def mark_withdrawal_processing(
    withdrawal_id,
):
    """
    Move a pending request into processing.

    This function does not itself send money.
    """

    try:
        withdrawal = (
            Withdrawal.objects
            .select_for_update()
            .get(id=withdrawal_id)
        )
    except Withdrawal.DoesNotExist:
        raise WithdrawalError(
            "Withdrawal request not found."
        )

    if withdrawal.status != "pending":
        raise WithdrawalError(
            "Only pending withdrawals can be processed."
        )

    withdrawal.status = "processing"

    if not withdrawal.processed_at:
        withdrawal.processed_at = timezone.now()

    withdrawal.save(
        update_fields=[
            "status",
            "processed_at",
            "updated_at",
        ]
    )

    return withdrawal


@transaction.atomic
def mark_withdrawal_completed(
    withdrawal_id,
):
    """
    Record a confirmed successful payout.

    Call this only after the payout provider's result
    has been verified.
    """

    try:
        withdrawal = (
            Withdrawal.objects
            .select_for_update()
            .get(id=withdrawal_id)
        )
    except Withdrawal.DoesNotExist:
        raise WithdrawalError(
            "Withdrawal request not found."
        )

    if withdrawal.status == "completed":
        return withdrawal

    if withdrawal.status != "processing":
        raise WithdrawalError(
            "Only processing withdrawals can be completed."
        )

    wallet = (
        Wallet.objects
        .select_for_update()
        .get(id=withdrawal.wallet_id)
    )

    if wallet.pending_balance < withdrawal.amount:
        raise WithdrawalError(
            "Wallet reservation is inconsistent. "
            "Please reconcile the wallet before completing "
            "this withdrawal."
        )

    now = timezone.now()

    wallet.pending_balance = quantize_money(
        wallet.pending_balance - withdrawal.amount
    )

    wallet.lifetime_withdrawn = quantize_money(
        wallet.lifetime_withdrawn + withdrawal.amount
    )

    wallet.save(
        update_fields=[
            "pending_balance",
            "lifetime_withdrawn",
            "updated_at",
        ]
    )

    withdrawal.status = "completed"
    withdrawal.completed_at = now

    withdrawal.save(
        update_fields=[
            "status",
            "completed_at",
            "updated_at",
        ]
    )

    ledger_entries = (
        WalletTransaction.objects
        .select_for_update()
        .filter(
            withdrawal=withdrawal,
            transaction_type="withdrawal",
            direction="debit",
        )
    )
    
    if ledger_entries.count() != 1:
        raise WithdrawalError(
            "Expected exactly one original withdrawal debit. "
            "Reconciliation is required."
        )

    for entry in ledger_entries:
        if entry.status == "completed":
            continue

        if entry.status != "pending":
            raise WithdrawalError(
                "The withdrawal ledger status is inconsistent."
            )

        entry.status = "completed"
        entry.completed_at = now

        entry.save(
            update_fields=[
                "status",
                "completed_at",
                "updated_at",
            ]
        )

    return withdrawal

@transaction.atomic
def mark_approved_withdrawal_processing(
    withdrawal_id,
):
    """
    Move an approved withdrawal into processing.

    Reserved wallet funds remain in pending_balance.
    No wallet balance is released or deducted a second time.
    """

    try:
        withdrawal = (
            Withdrawal.objects
            .select_for_update()
            .get(id=withdrawal_id)
        )
    except Withdrawal.DoesNotExist:
        raise WithdrawalError(
            "Withdrawal request not found."
        )

    if withdrawal.status == "processing":
        return withdrawal

    if withdrawal.status != "approved":
        raise WithdrawalError(
            "Only approved withdrawals can enter processing."
        )

    previous_status = withdrawal.status
    now = timezone.now()

    withdrawal.status = "processing"

    if not withdrawal.processed_at:
        withdrawal.processed_at = now

    withdrawal.save(
        update_fields=[
            "status",
            "processed_at",
            "updated_at",
        ]
    )

    WithdrawalAudit.objects.create(
        withdrawal=withdrawal,
        actor=None,
        action="processing",
        previous_status=previous_status,
        new_status="processing",
        reason="Approved withdrawal entered payout processing.",
    )

    return withdrawal

@transaction.atomic
def mark_withdrawal_failed(withdrawal_id, reason):
    """
    Mark a failed withdrawal and release its reservation.

    Only the original withdrawal debit is marked failed.
    The refund credit remains completed.
    """

    try:
        withdrawal = (
            Withdrawal.objects
            .select_for_update()
            .get(id=withdrawal_id)
        )
    except Withdrawal.DoesNotExist:
        raise WithdrawalError(
            "Withdrawal request not found."
        )

    if withdrawal.status == "failed":
      refund_exists = WalletTransaction.objects.filter(
          withdrawal=withdrawal,
          transaction_type="refund",
          direction="credit",
      ).exists()
  
      if not refund_exists:
          raise WithdrawalError(
              "Withdrawal is marked failed but has no refund record. "
              "Reconciliation is required."
          )
  
      return withdrawal

    if withdrawal.status in (
        "completed",
        "cancelled",
        "rejected",
    ):
        raise WithdrawalError(
            "This withdrawal can no longer be failed."
        )

    wallet = (
        Wallet.objects
        .select_for_update()
        .get(id=withdrawal.wallet_id)
    )

    # Find and lock the original debit.
    debit_entries = list(
        WalletTransaction.objects
        .select_for_update()
        .filter(
            withdrawal=withdrawal,
            transaction_type="withdrawal",
            direction="debit",
        )
    )

    if len(debit_entries) != 1:
        raise WithdrawalError(
            "Expected exactly one original withdrawal debit. "
            "Reconciliation is required."
        )

    debit = debit_entries[0]

    if debit.status != "pending":
        raise WithdrawalError(
            "Original withdrawal debit is not pending. "
            "Reconciliation is required."
        )

    # Prevent duplicate refunds.
    if WalletTransaction.objects.filter(
        withdrawal=withdrawal,
        transaction_type="refund",
        direction="credit",
    ).exists():
        raise WithdrawalError(
            "A refund already exists. Reconciliation is required."
        )

    if wallet.pending_balance < withdrawal.amount:
        raise WithdrawalError(
            "Wallet reservation is inconsistent. "
            "Please reconcile the wallet before releasing funds."
        )

    now = timezone.now()

    # Release the reserved amount.
    wallet.pending_balance = quantize_money(
        wallet.pending_balance - withdrawal.amount
    )

    wallet.available_balance = quantize_money(
        wallet.available_balance + withdrawal.amount
    )

    wallet.save(
        update_fields=[
            "available_balance",
            "pending_balance",
            "updated_at",
        ]
    )

    # Update withdrawal.
    withdrawal.status = "failed"
    withdrawal.failure_reason = reason or "Payout failed."

    withdrawal.save(
        update_fields=[
            "status",
            "failure_reason",
            "updated_at",
        ]
    )

    # Update ONLY the original debit.
    debit.status = "failed"

    metadata = dict(debit.metadata or {})
    metadata["failure_reason"] = reason or "Payout failed."

    debit.metadata = metadata

    debit.save(
        update_fields=[
            "status",
            "metadata",
            "updated_at",
        ]
    )

    # Create completed refund credit.
    record_withdrawal_refund(
        withdrawal,
        reason,
        event="payout_failure",
    )

    return withdrawal