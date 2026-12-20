from decimal import Decimal, ROUND_HALF_UP

from django.db import transaction
from django.utils import timezone

from wallets.services.exchange_rates import get_exchange_rate
from wallets.services.withdrawals import (
  WithdrawalError,
  mark_withdrawal_processing,
  mark_withdrawal_completed,
  mark_withdrawal_failed,
)
from wallets.utils.reference import generate_payout_reference

import logging

from django.conf import settings

from wallets.models import (
    Payout,
    PayoutAttempt,
    Withdrawal,
)

from wallets.services.flutterwave_payouts import (
    FlutterwavePayoutError,
    FlutterwaveUncertainResult,
    build_flutterwave_transfer_payload,
    submit_flutterwave_transfer,
    find_flutterwave_transfer_by_reference,
    get_flutterwave_transfer,
    get_flutterwave_transfer_fee,
)

logger = logging.getLogger(__name__)


class PayoutError(Exception):
  """Base exception for payout processing errors."""

class PayoutStateError(PayoutError):
  """Raised when a payout cannot enter the requested state."""

class PayoutProviderNotConfiguredError(PayoutError):
  """Raised when an external transfer is requested without a provider."""

SUPPORTED_PAYOUT_CURRENCIES = {
  "NGN",
  "USD",
  "EUR",
  "GBP",
}

CENT = Decimal("0.01")

def _money(value):
    """
    Quantize a monetary amount to two decimal places.
    
    This helper is for payout display and provider amount
    preparation. It does not change the NGN wallet ledger.
    """
    return Decimal(value).quantize(
        CENT,
        rounding=ROUND_HALF_UP,
    )

def _rate(value):
    """Normalize an exchange rate without using binary floats."""
    return Decimal(value)

def _calculate_net_payout_quote(source_amount, payout_currency):
    """
    Estimate the gross payout, retrieve the current Flutterwave
    transfer fee, and calculate the beneficiary's net amount.

    The NGN wallet reservation remains unchanged.

    Returns:
        gross_amount
        fee_amount
        fee_currency
        net_amount
        exchange_rate
    """
    payout_currency = str(payout_currency or "").upper()

    if payout_currency not in SUPPORTED_PAYOUT_CURRENCIES:
        raise PayoutError("Unsupported payout currency.")

    # Estimate the gross amount before fees.
    gross_amount, exchange_rate = _calculate_reference_quote(
        source_amount,
        payout_currency,
    )

    # Obtain a fee quote for the intended transfer amount.
    fee_quote = get_flutterwave_transfer_fee(
        amount=gross_amount,
        currency=payout_currency,
    )

    fee_amount = Decimal(str(fee_quote["fee"]))

    fee_currency = str(
        fee_quote["currency"] or ""
    ).upper()

    if fee_currency != payout_currency:
        raise PayoutError(
            "Flutterwave returned a fee in a different currency. "
            "The payout cannot proceed until the fee is reconciled."
        )

    if not fee_amount.is_finite() or fee_amount < 0:
        raise PayoutError(
            "Flutterwave returned an invalid transfer fee."
        )

    # Round monetary values to two decimal places.
    fee_amount = fee_amount.quantize(
        Decimal("0.01"),
        rounding=ROUND_HALF_UP,
    )

    # Tribe's policy: deduct the quoted fee from the beneficiary's
    # gross payout amount.
    net_amount = (
        gross_amount - fee_amount
    ).quantize(
        Decimal("0.01"),
        rounding=ROUND_HALF_UP,
    )

    if net_amount <= 0:
        raise PayoutError(
            "The payout amount is insufficient to cover "
            "the transfer fee."
        )

    return {
        "gross_amount": gross_amount,
        "fee_amount": fee_amount,
        "fee_currency": fee_currency,
        "net_amount": net_amount,
        "exchange_rate": exchange_rate,
        "fee_response": fee_quote.get("raw", {}),
    }

def _build_idempotency_key(withdrawal):
    """
    Return a stable idempotency key for one withdrawal.
    
    A withdrawal has a unique database ID and can have only
    one associated Payout record.
    """
    return f"tribe-withdrawal-{withdrawal.pk}"

def _get_withdrawal_for_update(withdrawal_id):
    """
    Lock a withdrawal and load the related wallet and
    beneficiary account needed for payout validation.
    """
    try:
      return (
        Withdrawal.objects
        .select_for_update()
        .select_related(
          "wallet",
          "bank_account",
        )
        .get(pk=withdrawal_id)
      )
    except Withdrawal.DoesNotExist as exc:
      raise PayoutError(
        "Withdrawal request not found."
      ) from exc

def _validate_approved_withdrawal(withdrawal):
    """
    Validate a withdrawal before creating its payout record.
    """
    if withdrawal.status != "approved":
      raise PayoutStateError(
        "Only approved withdrawals can be prepared for payout."
      )
    
    if withdrawal.currency != "NGN":
        raise PayoutStateError(
            "The reserved wallet amount must be denominated in NGN."
        )
    
    payout_currency = (
        withdrawal.payout_currency or ""
    ).upper()
    
    if payout_currency not in SUPPORTED_PAYOUT_CURRENCIES:
        raise PayoutStateError(
            "The requested payout currency is not supported."
        )
    
    if withdrawal.amount is None or withdrawal.amount <= 0:
        raise PayoutStateError(
            "The reserved withdrawal amount is invalid."
        )
    
    bank_account = withdrawal.bank_account
    
    if not bank_account.is_active:
        raise PayoutStateError(
            "The beneficiary account is inactive."
        )
    
    if (
        bank_account.verification_status != "verified"
        or not bank_account.is_verified
    ):
        raise PayoutStateError(
            "The beneficiary account is no longer verified."
        )
    
    bank_currency = (
        bank_account.currency or ""
    ).upper()
    
    if bank_currency != payout_currency:
        raise PayoutStateError(
            "The beneficiary account currency does not match "
            "the requested payout currency."
        )

def _calculate_reference_quote(source_amount, payout_currency):
    """
    Calculate a reference estimate from the reserved NGN amount.
    
    get_exchange_rate(base, target) is assumed to return the
    number of target-currency units for one base-currency unit.
    
    For example:
        get_exchange_rate("NGN", "USD") -> USD per NGN
    
    Therefore:
        estimated USD = reserved NGN * USD per NGN
    
    This is a reference estimate, not a guaranteed executable
    rate. Provider fees and provider-specific rates are not
    included here.
    """
    if payout_currency == "NGN":
        return _money(source_amount), Decimal("1")
    
    rate = _rate(
        get_exchange_rate(
            "NGN",
            payout_currency,
        )
    )
    
    if rate <= 0:
        raise PayoutError(
            "The exchange-rate service returned an invalid rate."
        )
    
    estimated_amount = _money(
        Decimal(source_amount) * rate
    )
    
    if estimated_amount <= 0:
        raise PayoutError(
            "The estimated payout amount is invalid."
        )
    
    return estimated_amount, rate

@transaction.atomic
def create_payout(withdrawal_id):
    """
    Create or return the payout record for an approved withdrawal.
    
    This function does not send money.
    
    The payout record captures the fixed NGN reservation and
    attempts to save a reference estimate in the requested
    payout currency.
    
    If the exchange-rate service is unavailable, the payout
    record can still be created without a quote. The scheduled
    worker can retry obtaining the quote later.
    
    A unique OneToOne relationship between Payout and Withdrawal
    prevents multiple payout records for the same withdrawal.
    """
    withdrawal = _get_withdrawal_for_update(
        withdrawal_id
    )
    
    existing = (
        Payout.objects
        .select_for_update()
        .filter(withdrawal_id=withdrawal.pk)
        .first()
    )
    
    if existing:
        if existing.wallet_id != withdrawal.wallet_id:
            raise PayoutStateError(
                "The payout wallet does not match the withdrawal wallet."
            )
    
        # Do not recreate or reset an existing payout.
        return existing
    
    _validate_approved_withdrawal(withdrawal)
    
    payout_currency = withdrawal.payout_currency.upper()
    source_amount = _money(withdrawal.amount)
    
    payout = Payout(
        wallet=withdrawal.wallet,
        withdrawal=withdrawal,
        source_amount=source_amount,
        source_currency="NGN",
        quoted_gross_amount=None,
        quoted_fee_amount=None,
        quoted_fee_currency="",
        quoted_amount=None,
        quoted_currency=payout_currency,
        quoted_exchange_rate=None,
        quoted_at=None,
        currency=payout_currency,
        status="pending",
        provider="flutterwave",
        provider_reference=None,
        idempotency_key=_build_idempotency_key(withdrawal),
    )

    payout.save()

    return payout

@transaction.atomic
def refresh_payout_quote(payout_id):
    """
    Refresh the gross estimate, fee estimate, and net payout.

    This function does not initiate a transfer and does not
    change the NGN reservation or withdrawal request-time rate.
    """
    try:
        payout = (
            Payout.objects
            .select_for_update()
            .select_related(
                "withdrawal",
                "wallet",
                "withdrawal__bank_account",
            )
            .get(pk=payout_id)
        )
    except Payout.DoesNotExist as exc:
        raise PayoutError(
            "Payout record not found."
        ) from exc

    if payout.status != "pending":
        raise PayoutStateError(
            "Only pending payouts can refresh their quote."
        )

    withdrawal = payout.withdrawal

    if withdrawal.status != "approved":
        raise PayoutStateError(
            "The associated withdrawal is not approved."
        )

    # Revalidate the beneficiary in case its status or details
    # changed after the withdrawal was approved.
    _validate_approved_withdrawal(withdrawal)

    payout_currency = (
        withdrawal.payout_currency or ""
    ).upper()

    quote = _calculate_net_payout_quote(
        payout.source_amount,
        payout_currency,
    )

    payout.quoted_gross_amount = quote["gross_amount"]
    payout.quoted_fee_amount = quote["fee_amount"]
    payout.quoted_fee_currency = quote["fee_currency"]

    # The beneficiary's estimated amount after fee deduction.
    payout.quoted_amount = quote["net_amount"]

    payout.quoted_currency = payout_currency
    payout.quoted_exchange_rate = quote["exchange_rate"]
    payout.quoted_at = timezone.now()

    # Save only the quote fields. Actual execution fields such
    # as amount, fee_amount and provider_reference stay untouched.
    payout.save(
        update_fields=[
            "quoted_gross_amount",
            "quoted_fee_amount",
            "quoted_fee_currency",
            "quoted_amount",
            "quoted_currency",
            "quoted_exchange_rate",
            "quoted_at",
            "updated_at",
        ]
    )

    return payout

@transaction.atomic
def mark_payout_processing(payout_id):
    """
    Reserve a payout for processing internally.
    
    This is a state transition only. It does not send money.
    
    Call this only when a configured payout worker is ready
    to process the transfer. In provider-independent mode,
    the cron job should prepare pending payouts but must not
    call this function to imply that an external transfer
    has started.
    """
    try:
        payout = (
            Payout.objects
            .select_for_update()
            .select_related("withdrawal")
            .get(pk=payout_id)
        )
    except Payout.DoesNotExist as exc:
        raise PayoutError(
            "Payout record not found."
        ) from exc
    
    if payout.status == "processing":
        return payout
    
    if payout.status != "pending":
        raise PayoutStateError(
            "Only pending payouts can enter processing."
        )
    
    withdrawal = payout.withdrawal
    
    if withdrawal.status != "approved":
        raise PayoutStateError(
            "Only approved withdrawals can enter payout processing."
        )
    
    if not payout.idempotency_key:
        raise PayoutStateError(
            "The payout is missing its idempotency key."
        )
    
    # Do not start processing without an estimate for a
    # foreign-currency payout. The provider quote will still
    # need to be obtained independently before any transfer.
    if (
        withdrawal.payout_currency != "NGN"
        and payout.quoted_amount is None
    ):
        raise PayoutStateError(
            "A reference estimate is required before processing."
        )
    
    mark_withdrawal_processing(
        withdrawal.pk
    )
    
    payout.status = "processing"
    
    if not payout.processed_at:
        payout.processed_at = timezone.now()
    
    payout.save(
        update_fields=[
            "status",
            "processed_at",
            "updated_at",
        ]
    )
    
    return payout

@transaction.atomic
def complete_payout(
    payout_id,
    provider_reference,
    *,
    actual_amount,
    actual_currency,
    actual_exchange_rate=None,
    actual_exchange_rate_at=None,
    fee_amount=None,
    fee_currency="",
    provider_response=None,
):
    """
    Complete a payout after independently verifying that the
    provider confirms successful execution.
    
    This function is not a provider callback verifier.
    The caller must verify the provider's result first.
    
    Wallet accounting is settled in NGN, regardless of the
    currency sent to the beneficiary.
    """
    try:
        payout = (
            Payout.objects
            .select_for_update()
            .select_related("withdrawal")
            .get(pk=payout_id)
        )
    except Payout.DoesNotExist as exc:
        raise PayoutError(
            "Payout record not found."
        ) from exc
    
    if payout.status == "completed":
        return payout
    
    if payout.status != "processing":
        raise PayoutStateError(
            "Only processing payouts can be completed."
        )
    
    provider_reference = (
        provider_reference or ""
    ).strip()
    
    if not provider_reference:
        raise PayoutError(
            "A verified provider reference is required."
        )
    
    if actual_amount is None:
        raise PayoutError(
            "The actual payout amount is required."
        )
    
    actual_amount = _money(actual_amount)
    
    if actual_amount <= 0:
        raise PayoutError(
            "The actual payout amount must be positive."
        )
    
    actual_currency = (
        actual_currency or ""
    ).upper()
    
    if actual_currency != payout.withdrawal.payout_currency:
        raise PayoutError(
            "The actual payout currency does not match "
            "the requested currency."
        )
    
    if actual_exchange_rate is not None:
        actual_exchange_rate = _rate(
            actual_exchange_rate
        )
    
        if actual_exchange_rate <= 0:
            raise PayoutError(
                "The actual exchange rate must be positive."
            )
    
    if fee_amount is not None:
        fee_amount = _money(fee_amount)
    
        if fee_amount < 0:
            raise PayoutError(
                "The payout fee cannot be negative."
            )
    
    withdrawal = payout.withdrawal
    
    # Store verified execution details.
    payout.amount = actual_amount
    payout.currency = actual_currency
    payout.exchange_rate = actual_exchange_rate
    payout.exchange_rate_at = (
        actual_exchange_rate_at or timezone.now()
        if actual_exchange_rate is not None
        else None
    )
    payout.fee_amount = fee_amount
    payout.fee_currency = (
        fee_currency or ""
    ).upper()
    payout.provider_reference = provider_reference
    payout.provider_response = dict(
        provider_response or {}
    )
    payout.status = "completed"
    payout.completed_at = timezone.now()
    
    payout.save(
        update_fields=[
            "amount",
            "currency",
            "exchange_rate",
            "exchange_rate_at",
            "fee_amount",
            "fee_currency",
            "provider_reference",
            "provider_response",
            "status",
            "completed_at",
            "updated_at",
        ]
    )
    
    # This settles the NGN reservation and ledger.
    mark_withdrawal_completed(
        withdrawal.pk
    )
    
    return payout

@transaction.atomic
def fail_payout(
    payout_id,
    reason,
    *,
    provider_response=None,
    confirmed_failure=False,
):
    """
    Record a definitively failed payout and release the NGN
    reservation through the withdrawal service.
    
    confirmed_failure must only be True after a provider
    definitively confirms that the transfer failed, or when
    the payout has not been submitted to any provider.
    
    Do not call this for timeouts, network errors, or unknown
    provider results.
    """
    try:
        payout = (
            Payout.objects
            .select_for_update()
            .select_related("withdrawal")
            .get(pk=payout_id)
        )
    except Payout.DoesNotExist as exc:
        raise PayoutError(
            "Payout record not found."
        ) from exc
    
    if payout.status == "failed":
      raise PayoutStateError(
          "Payout is already marked failed. "
          "Verify the linked withdrawal and refund ledger "
          "before attempting another operation."
      )
    
    if payout.status == "completed":
        raise PayoutStateError(
            "A completed payout cannot be marked failed."
        )
    
    if payout.status == "reversed":
        raise PayoutStateError(
            "A reversed payout requires reconciliation."
        )
    
    if payout.status == "processing" and not confirmed_failure:
        raise PayoutStateError(
            "A processing payout cannot be failed without "
            "confirmation that the transfer failed."
        )
    
    if payout.status not in ("pending", "processing"):
        raise PayoutStateError(
            "This payout cannot be marked failed from its current state."
        )
    
    withdrawal = payout.withdrawal
    
    # Never automatically fail/refund a payout with an existing
    # provider attempt. It must go through explicit reconciliation.
    attempt = (
        PayoutAttempt.objects
        .select_for_update()
        .filter(payout_id=payout.pk)
        .first()
    )

    if attempt is not None:
        raise PayoutStateError(
            f"Payout has an existing provider attempt "
            f"({attempt.status}). Reconciliation is required "
            f"before failure or refund."
        )
    
    if withdrawal.status == "processing" and not confirmed_failure:
        raise PayoutStateError(
            "The transfer result is not confirmed. "
            "Reconcile it before changing the payout."
        )
    
    reason = (
        reason or "Payout failed."
    ).strip()
    
    payout.status = "failed"
    payout.failure_reason = reason
    payout.provider_response = dict(
        provider_response or {}
    )
    
    payout.save(
        update_fields=[
            "status",
            "failure_reason",
            "provider_response",
            "updated_at",
        ]
    )
    
    mark_withdrawal_failed(
        withdrawal.pk,
        reason,
    )
    
    return payout

def initiate_payout_transfer(payout_id):
    """
    Safely initiate one Flutterwave transfer for a payout.

    Safety guarantees:
    - Requires FLW_PAYOUTS_ENABLED=True for a new submission.
    - Persists a durable attempt before contacting Flutterwave.
    - Never creates a second attempt for the same payout.
    - Reconciles an existing attempt instead of resubmitting it.
    - Does not release funds or mark a payout failed when the
      provider outcome is uncertain.

    This function records provider acceptance, not final payment.
    A separate reconciliation workflow must verify final success
    before calling complete_payout().
    """

    # Phase 1: lock and validate database records.
    with transaction.atomic():
        try:
            payout = (
                Payout.objects
                .select_for_update()
                .select_related(
                    "withdrawal",
                    "wallet",
                    "withdrawal__bank_account",
                )
                .get(pk=payout_id)
            )
        except Payout.DoesNotExist:
            raise PayoutStateError("Payout not found.")

        if payout.status == "completed":
            return payout

        if payout.status == "failed":
            raise PayoutStateError(
                "This payout has failed. "
                "An authorized recovery process is required."
            )

        if payout.status != "pending":
            raise PayoutStateError(
                f"Payout cannot be submitted from status "
                f"{payout.status!r}."
            )

        withdrawal = (
            Withdrawal.objects
            .select_for_update()
            .select_related("bank_account")
            .get(pk=payout.withdrawal_id)
        )

        # A previously created attempt must be reconciled.
        # Never submit a second transfer from this function.
        existing_attempt = (
            PayoutAttempt.objects
            .filter(payout_id=payout.pk)
            .first()
        )

        if existing_attempt:
            return {
                "payout": payout,
                "attempt": existing_attempt,
                "action": "reconciliation_required",
            }

        if withdrawal.status != "approved":
            raise PayoutStateError(
                "The withdrawal must remain approved "
                "before payout submission."
            )

        bank_account = withdrawal.bank_account

        if not bank_account.is_active:
            raise PayoutStateError(
                "The beneficiary account is inactive."
            )

        if (
            bank_account.verification_status != "verified"
            or not bank_account.is_verified
        ):
            raise PayoutStateError(
                "The beneficiary account is not verified."
            )

        if (
            (withdrawal.currency or "").upper() != "NGN"
            or (payout.source_currency or "").upper() != "NGN"
        ):
            raise PayoutStateError(
                "The payout source currency must be NGN."
            )

        target_currency = (
            withdrawal.payout_currency or ""
        ).upper()

        if target_currency not in {
            "NGN",
            "USD",
            "GBP",
            "EUR",
        }:
            raise PayoutStateError(
                "Unsupported payout currency."
            )

        if (
            (bank_account.currency or "").upper()
            != target_currency
        ):
            raise PayoutStateError(
                "Beneficiary currency does not match "
                "the requested payout currency."
            )

        if payout.source_amount is None or payout.source_amount <= 0:
            raise PayoutStateError(
                "The payout source amount is invalid."
            )

        if payout.quoted_amount is None or payout.quoted_amount <= 0:
            raise PayoutStateError(
                "The payout has no valid quote. "
                "Refresh the quote before submission."
            )

        if (
            (payout.quoted_currency or "").upper()
            != target_currency
        ):
            raise PayoutStateError(
                "The quoted payout currency does not match "
                "the withdrawal currency."
            )

        if payout.quoted_at is None:
            raise PayoutStateError(
                "The payout quote has no timestamp."
            )

        # Quotes must be refreshed according to your chosen
        # quote-validity policy before live transfers are enabled.
        #
        # This implementation deliberately refuses to decide
        # whether an old quote is still valid without an explicit
        # configured validity period.
        quote_validity_seconds = getattr(
            settings,
            "FLW_PAYOUT_QUOTE_MAX_AGE_SECONDS",
            None,
        )

        if quote_validity_seconds is None:
            raise PayoutStateError(
                "Configure FLW_PAYOUT_QUOTE_MAX_AGE_SECONDS "
                "before enabling transfers."
            )

        quote_age = (
            timezone.now() - payout.quoted_at
        ).total_seconds()

        if (
            quote_age < 0
            or quote_age > quote_validity_seconds
        ):
            raise PayoutStateError(
                "The payout quote has expired. "
                "Refresh it before submission."
            )

        # The feature flag also prevents accidental live transfers
        # during initial deployment and migration testing.
        if not getattr(
            settings,
            "FLW_PAYOUTS_ENABLED",
            False,
        ):
            raise PayoutProviderNotConfiguredError(
                "Flutterwave payouts are disabled."
            )

        # Use a deterministic merchant reference. The same
        # reference is retained for all reconciliation attempts.
        reference = (
            payout.idempotency_key
            or f"tribe-withdrawal-{withdrawal.pk}"
        )

        # Build the request without sending it. This function
        # must not make an HTTP request.
        payload = build_flutterwave_transfer_payload(
            bank_account=bank_account,
            amount=payout.quoted_amount,
            reference=reference,
        )

        # The provider's transfer payload must use the intended
        # beneficiary amount. Tribe pays its fee separately.
        #
        # Persist the attempt before any external HTTP request.
        attempt = PayoutAttempt.objects.create(
            payout=payout,
            reference=reference,
            status="prepared",
            request_payload=payload,
        )

    # Phase 2: mark the attempt as submitting in a committed
    # transaction before making the HTTP request.
    with transaction.atomic():
        attempt = (
            PayoutAttempt.objects
            .select_for_update()
            .get(pk=attempt.pk)
        )

        if attempt.status != "prepared":
            return {
                "payout_id": payout_id,
                "attempt_id": attempt.pk,
                "action": "reconciliation_required",
            }

        attempt.status = "submitting"
        attempt.submitted_at = timezone.now()
        attempt.save(
            update_fields=[
                "status",
                "submitted_at",
                "updated_at",
            ]
        )

    # Phase 3: communicate with Flutterwave outside the transaction.
    #
    # IMPORTANT:
    # If the process crashes or the HTTP request times out after
    # this point, the durable attempt remains. A retry must
    # reconcile it, never submit another transfer.
    try:
        response = submit_flutterwave_transfer(
            attempt.request_payload
        )

    except FlutterwaveUncertainResult as exc:
        provider_response = {
            "error": str(exc),
            "http_status": exc.http_status,
            "provider_response": exc.provider_response,
        }
    
        PayoutAttempt.objects.filter(
            pk=attempt.pk,
        ).update(
            status="unknown",
            failure_reason=str(exc),
            provider_response=provider_response,
            updated_at=timezone.now(),
        )
    
        Payout.objects.filter(
            pk=payout_id,
        ).update(
            provider_response=provider_response,
            updated_at=timezone.now(),
        )
    
        logger.warning(
            "Flutterwave outcome uncertain for payout %s, "
            "reference %s, HTTP status %s. Reconciliation is required.",
            payout_id,
            attempt.reference,
            exc.http_status,
        )
    
        return {
            "payout_id": payout_id,
            "attempt_id": attempt.pk,
            "action": "reconciliation_required",
        }

    except FlutterwavePayoutError as exc:
        # A generic provider exception is not necessarily proof
        # that Flutterwave did not accept the transfer.
        # Reconcile by reference before declaring failure.
        PayoutAttempt.objects.filter(
            pk=attempt.pk,
        ).update(
            status="unknown",
            failure_reason=str(exc),
            updated_at=timezone.now(),
        )

        logger.exception(
            "Flutterwave submission error for payout %s. "
            "The result must be reconciled before retrying.",
            payout_id,
        )

        return {
            "payout_id": payout_id,
            "attempt_id": attempt.pk,
            "action": "reconciliation_required",
        }

    except Exception as exc:
        # Unexpected errors after the submission boundary are
        # treated conservatively because acceptance may be unknown.
        PayoutAttempt.objects.filter(
            pk=attempt.pk,
        ).update(
            status="unknown",
            failure_reason=str(exc),
            updated_at=timezone.now(),
        )

        logger.exception(
            "Unexpected payout submission error for payout %s.",
            payout_id,
        )

        return {
            "payout_id": payout_id,
            "attempt_id": attempt.pk,
            "action": "reconciliation_required",
        }

    # Phase 4: persist the response. Acceptance is not final
    # settlement, so do not call complete_payout() here.
    response = response or {}

    transfer_id = (
        response.get("id")
        or response.get("transfer_id")
        or ""
    )

    with transaction.atomic():
        locked_attempt = (
            PayoutAttempt.objects
            .select_for_update()
            .get(pk=attempt.pk)
        )

        locked_attempt.provider_response = response
        locked_attempt.provider_transfer_id = str(
            transfer_id or ""
        )

        # Even a successful HTTP response may mean the transfer
        # is only queued or pending. Reconcile its final status.
        locked_attempt.status = (
            "submitted" if transfer_id else "unknown"
        )

        locked_attempt.failure_reason = (
            "" if transfer_id
            else "Provider response contained no transfer ID."
        )

        locked_attempt.save(
            update_fields=[
                "provider_response",
                "provider_transfer_id",
                "status",
                "failure_reason",
                "updated_at",
            ]
        )

        locked_payout = (
            Payout.objects
            .select_for_update()
            .get(pk=payout_id)
        )

        # Keep the payout unresolved until the reconciliation
        # task confirms final success or definitive failure.
        if locked_payout.status == "pending":
            locked_payout.provider = "flutterwave"
            locked_payout.provider_reference = reference
            locked_payout.provider_response = response
            locked_payout.save(
                update_fields=[
                    "provider",
                    "provider_reference",
                    "provider_response",
                    "updated_at",
                ]
            )

    return {
        "payout_id": payout_id,
        "attempt_id": attempt.pk,
        "provider_transfer_id": str(transfer_id or ""),
        "action": (
            "reconciliation_required"
            if not transfer_id
            else "submitted_pending_confirmation"
        ),
    }