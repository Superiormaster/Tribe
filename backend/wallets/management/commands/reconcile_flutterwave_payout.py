import logging
from decimal import Decimal, InvalidOperation

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from wallets.models import Payout, PayoutAttempt
from wallets.services.flutterwave_payouts import (
    FlutterwavePayoutError,
    find_flutterwave_transfer_by_reference,
    get_flutterwave_transfer,
)
from wallets.services.payouts import (
    complete_payout,
    mark_payout_processing,
)

logger = logging.getLogger(__name__)


def valid_reference(provider_reference, original_reference):
    provider_reference = str(provider_reference or "").strip()
    original_reference = str(original_reference or "").strip()

    return (
        provider_reference == original_reference
        or provider_reference.startswith(
            original_reference + "_RETRY_"
        )
    )


def decimal_value(value):
    try:
        result = Decimal(str(value))
    except (InvalidOperation, TypeError, ValueError):
        raise CommandError(
            "Flutterwave returned an invalid amount."
        )

    if not result.is_finite():
        raise CommandError(
            "Flutterwave returned an invalid amount."
        )

    return result


class Command(BaseCommand):
    help = (
        "Automatically reconcile unresolved Flutterwave payouts. "
        "Only verified SUCCESSFUL transfers can settle wallets."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--limit",
            type=int,
            default=20,
            help="Maximum number of payout attempts to inspect.",
        )

    def handle(self, *args, **options):
        limit = options["limit"]

        if limit < 1:
            raise CommandError(
                "--limit must be greater than zero."
            )

        attempt_ids = list(
            PayoutAttempt.objects.filter(
                status__in=[
                    "unknown",
                    "submitting",
                    "submitted",
                    "failed",
                ],
                payout__status__in=[
                    "pending",
                    "processing",
                ],
            )
            .order_by("created_at", "id")
            .values_list("id", flat=True)[:limit]
        )

        if not attempt_ids:
            self.stdout.write(
                self.style.SUCCESS(
                    "No unresolved Flutterwave payouts found."
                )
            )
            return

        self.stdout.write(
            f"Found {len(attempt_ids)} payout attempts to reconcile."
        )

        checked = 0
        errors = 0

        for attempt_id in attempt_ids:
            try:
                self.reconcile_one(attempt_id)
                checked += 1

            except CommandError as exc:
                errors += 1

                self.stderr.write(
                    self.style.ERROR(
                        f"Attempt {attempt_id}: {exc}"
                    )
                )

            except Exception:
                errors += 1

                logger.exception(
                    "Unexpected reconciliation error for attempt %s.",
                    attempt_id,
                )

                self.stderr.write(
                    self.style.ERROR(
                        f"Attempt {attempt_id}: unexpected error. "
                        "Check application logs."
                    )
                )

        self.stdout.write(
            self.style.SUCCESS(
                "Reconciliation finished. "
                f"Checked={checked}, Errors={errors}."
            )
        )

    def reconcile_one(self, attempt_id):
        try:
            attempt = (
                PayoutAttempt.objects
                .select_related(
                    "payout",
                    "payout__withdrawal",
                )
                .get(pk=attempt_id)
            )
        except PayoutAttempt.DoesNotExist:
            raise CommandError(
                "Payout attempt no longer exists."
            )

        payout = attempt.payout

        self.stdout.write("")
        self.stdout.write(f"Payout: {payout.pk}")
        self.stdout.write(f"Payout status: {payout.status}")
        self.stdout.write(f"Attempt status: {attempt.status}")
        self.stdout.write(f"Reference: {attempt.reference}")

        if payout.status in {"failed", "reversed"}:
            raise CommandError(
                "Payout is already failed or reversed. "
                "Automatic reconciliation will not change it."
            )

        # Retrieve the existing provider transfer.
        try:
            transfer = None

            if attempt.provider_transfer_id:
                transfer = get_flutterwave_transfer(
                    attempt.provider_transfer_id
                )

            if transfer is None:
                transfer = find_flutterwave_transfer_by_reference(
                    attempt.reference
                )

        except FlutterwavePayoutError as exc:
            logger.warning(
                "Flutterwave lookup failed for payout %s.",
                payout.pk,
                exc_info=True,
            )

            raise CommandError(
                "Flutterwave could not establish the transfer status. "
                "Payout remains unchanged."
            ) from exc

        if not isinstance(transfer, dict):
            self.stdout.write(
                self.style.WARNING(
                    f"Payout {payout.pk}: no matching transfer found. "
                    "Attempt remains unresolved. No refund or resubmission."
                )
            )
            return

        provider_reference = str(
            transfer.get("reference") or ""
        ).strip()

        if not valid_reference(
            provider_reference,
            attempt.reference,
        ):
            raise CommandError(
                "Provider reference does not match the original payout."
            )

        transfer_id = str(
            transfer.get("id")
            or transfer.get("transfer_id")
            or ""
        ).strip()

        if not transfer_id:
            raise CommandError(
                "Flutterwave response contains no transfer ID."
            )

        provider_status = str(
            transfer.get("status") or ""
        ).strip().upper()

        self.stdout.write(
            f"Provider transfer ID: {transfer_id}"
        )
        self.stdout.write(
            f"Provider status: {provider_status}"
        )

        allowed_statuses = {
            "SUCCESSFUL",
            "FAILED",
            "NEW",
            "PENDING",
            "PROCESSING",
        }

        if provider_status not in allowed_statuses:
            raise CommandError(
                f"Unrecognized provider status: {provider_status!r}. "
                "No payout state was changed."
            )

        with transaction.atomic():
            locked_attempt = (
                PayoutAttempt.objects
                .select_for_update()
                .get(pk=attempt.pk)
            )

            locked_payout = (
                Payout.objects
                .select_for_update()
                .select_related("withdrawal")
                .get(pk=payout.pk)
            )

            if locked_payout.status == "completed":
                self.stdout.write(
                    self.style.SUCCESS(
                        f"Payout {payout.pk} is already completed."
                    )
                )
                return

            if locked_payout.status not in {
                "pending",
                "processing",
            }:
                raise CommandError(
                    "Payout state changed. Reconciliation stopped."
                )

            locked_attempt.provider_transfer_id = transfer_id
            locked_attempt.provider_response = transfer
            locked_attempt.reconciled_at = timezone.now()

            if provider_status == "SUCCESSFUL":
                expected_amount = decimal_value(
                    locked_payout.quoted_amount
                )

                actual_amount = decimal_value(
                    transfer.get("amount")
                )

                expected_currency = str(
                    locked_payout.withdrawal.payout_currency or ""
                ).upper()

                actual_currency = str(
                    transfer.get("currency") or ""
                ).upper()

                if actual_amount != expected_amount:
                    raise CommandError(
                        "Provider amount does not match the saved payout "
                        "quote. Manual investigation required."
                    )

                if actual_currency != expected_currency:
                    raise CommandError(
                        "Provider currency does not match the requested "
                        "payout currency."
                    )

                if locked_payout.status == "pending":
                    mark_payout_processing(locked_payout.pk)
                    locked_payout.refresh_from_db()

                locked_attempt.status = "succeeded"
                locked_attempt.failure_reason = ""

                locked_attempt.save(
                    update_fields=[
                        "provider_transfer_id",
                        "provider_response",
                        "reconciled_at",
                        "status",
                        "failure_reason",
                        "updated_at",
                    ]
                )

                fee = transfer.get("fee")

                fee_amount = (
                    None if fee is None
                    else decimal_value(fee)
                )

                complete_payout(
                    locked_payout.pk,
                    provider_reference,
                    actual_amount=actual_amount,
                    actual_currency=actual_currency,
                    fee_amount=fee_amount,
                    fee_currency=(
                        actual_currency
                        if fee_amount is not None
                        else ""
                    ),
                    provider_response=transfer,
                )

                self.stdout.write(
                    self.style.SUCCESS(
                        f"Payout {payout.pk}: Flutterwave confirmed "
                        "SUCCESSFUL. Wallet settlement completed."
                    )
                )
                return

            if provider_status == "FAILED":
                locked_attempt.status = "failed"
                locked_attempt.failure_reason = (
                    "Flutterwave confirmed that the transfer failed."
                )

            elif provider_status in {
                "NEW",
                "PENDING",
                "PROCESSING",
            }:
                if locked_attempt.status in {
                    "unknown",
                    "submitting",
                }:
                    locked_attempt.status = "submitted"

                locked_attempt.failure_reason = (
                    "Flutterwave has not confirmed final settlement."
                )

            locked_attempt.save(
                update_fields=[
                    "provider_transfer_id",
                    "provider_response",
                    "reconciled_at",
                    "status",
                    "failure_reason",
                    "updated_at",
                ]
            )

            locked_payout.provider = "flutterwave"
            locked_payout.provider_response = transfer

            locked_payout.save(
                update_fields=[
                    "provider",
                    "provider_response",
                    "updated_at",
                ]
            )

        if provider_status == "FAILED":
            self.stdout.write(
                self.style.WARNING(
                    f"Payout {payout.pk}: Flutterwave confirmed FAILED. "
                    "Failure recorded. Wallet reservation NOT refunded. "
                    "Use the failed-transfer recovery procedure."
                )
            )

        else:
            self.stdout.write(
                self.style.WARNING(
                    f"Payout {payout.pk}: transfer is not yet successful. "
                    "Wallet settlement was not performed."
                )
            )