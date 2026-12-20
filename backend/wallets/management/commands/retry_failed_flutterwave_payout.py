import logging

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from wallets.models import Payout, PayoutAttempt
from wallets.services.flutterwave_payouts import (
    FlutterwavePayoutError,
    get_flutterwave_transfer,
    retry_flutterwave_transfer,
)

logger = logging.getLogger(__name__)


def normalize_status(value):
    return str(value or "").strip().upper()


def valid_reference(provider_reference, original_reference):
    provider_reference = str(provider_reference or "").strip()
    original_reference = str(original_reference or "").strip()

    return (
        provider_reference == original_reference
        or provider_reference.startswith(
            original_reference + "_RETRY_"
        )
    )


class Command(BaseCommand):
    help = (
        "Retry an existing Flutterwave transfer only when its "
        "verified provider status is exactly FAILED. "
        "Restricted transfers are never retried."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "payout_id",
            type=int,
        )

        parser.add_argument(
            "--confirm-failed",
            action="store_true",
            help=(
                "Confirm that the existing Flutterwave transfer "
                "has been verified as FAILED."
            ),
        )

    def handle(self, *args, **options):
        payout_id = options["payout_id"]

        if not options["confirm_failed"]:
            raise CommandError(
                "Explicit confirmation required. "
                "Use --confirm-failed after reviewing Flutterwave."
            )

        if not getattr(settings, "FLW_PAYOUTS_ENABLED", False):
            raise CommandError(
                "Flutterwave payouts are disabled."
            )

        # --------------------------------------------------
        # 1. Retrieve payout and attempt
        # --------------------------------------------------

        try:
            payout = (
                Payout.objects
                .select_related("withdrawal")
                .get(pk=payout_id)
            )

        except Payout.DoesNotExist as exc:
            raise CommandError(
                "Payout does not exist."
            ) from exc

        try:
            attempt = PayoutAttempt.objects.get(
                payout_id=payout.pk
            )

        except PayoutAttempt.DoesNotExist as exc:
            raise CommandError(
                "Payout attempt does not exist."
            ) from exc

        # --------------------------------------------------
        # 2. Validate local payout state
        # --------------------------------------------------

        if payout.status not in {"pending", "processing"}:
            raise CommandError(
                f"Payout status {payout.status!r} cannot be retried."
            )

        if attempt.status != "failed":
            raise CommandError(
                f"Attempt status is {attempt.status!r}. "
                "Only locally failed attempts can use this command."
            )

        transfer_id = str(
            attempt.provider_transfer_id or ""
        ).strip()

        if not transfer_id:
            raise CommandError(
                "No Flutterwave transfer ID exists. "
                "This command cannot retry an unknown submission."
            )

        original_reference = str(
            attempt.reference or ""
        ).strip()

        if not original_reference:
            raise CommandError(
                "Original merchant reference is missing."
            )

        # --------------------------------------------------
        # 3. Verify existing transfer with Flutterwave
        # --------------------------------------------------

        try:
            transfer = get_flutterwave_transfer(
                transfer_id
            )

        except FlutterwavePayoutError as exc:
            raise CommandError(
                "Could not verify the existing Flutterwave transfer. "
                "No retry was submitted."
            ) from exc

        if not isinstance(transfer, dict):
            raise CommandError(
                "Flutterwave returned an invalid transfer response."
            )

        provider_status = normalize_status(
            transfer.get("status")
        )

        if provider_status == "RESTRICTED":
            raise CommandError(
                "Flutterwave reports this transfer as RESTRICTED. "
                "Restricted transfers cannot be retried by this command. "
                "Resolve the restriction with Flutterwave first."
            )

        if provider_status != "FAILED":
            raise CommandError(
                f"Flutterwave reports status {provider_status!r}. "
                "Only an exact FAILED status is eligible. "
                "No retry was submitted."
            )

        provider_transfer_id = str(
            transfer.get("id") or ""
        ).strip()

        if (
            provider_transfer_id
            and provider_transfer_id != transfer_id
        ):
            raise CommandError(
                "Flutterwave returned a different transfer ID. "
                "Retry stopped."
            )

        provider_reference = str(
            transfer.get("reference") or ""
        ).strip()

        if not valid_reference(
            provider_reference,
            original_reference,
        ):
            raise CommandError(
                "Flutterwave transfer reference does not match "
                "the original payout."
            )

        self.stdout.write(
            self.style.SUCCESS(
                f"Verified Flutterwave FAILED transfer: {transfer_id}"
            )
        )

        # --------------------------------------------------
        # 4. Atomically reserve the retry
        # --------------------------------------------------

        # This is the important concurrency protection.
        #
        # Only one request can change the attempt from failed
        # to submitting. Any concurrent request will see
        # submitting and stop.

        with transaction.atomic():

            locked_attempt = (
                PayoutAttempt.objects
                .select_for_update()
                .get(pk=attempt.pk)
            )

            locked_payout = (
                Payout.objects
                .select_for_update()
                .get(pk=payout.pk)
            )

            if locked_attempt.status != "failed":
                raise CommandError(
                    "Attempt is no longer failed. "
                    "Another retry or recovery operation may already "
                    "be processing this payout."
                )

            if (
                str(
                    locked_attempt.provider_transfer_id or ""
                ).strip()
                != transfer_id
            ):
                raise CommandError(
                    "Provider transfer ID changed. Retry stopped."
                )

            if locked_payout.status not in {
                "pending",
                "processing",
            }:
                raise CommandError(
                    "Payout state changed. Retry stopped."
                )

            if (
                str(locked_attempt.reference or "").strip()
                != original_reference
            ):
                raise CommandError(
                    "Merchant reference changed. Retry stopped."
                )

            audit = dict(
                locked_attempt.provider_response or {}
            )

            retry_history = audit.get(
                "retry_history",
                [],
            )

            if not isinstance(retry_history, list):
                retry_history = []

            retry_history.append({
                "authorized_at": timezone.now().isoformat(),
                "transfer_id": transfer_id,
                "provider_status": provider_status,
                "provider_reference": provider_reference,
                "action": "retry_reserved",
                "previous_transfer": transfer,
            })

            audit["retry_history"] = retry_history

            locked_attempt.provider_response = audit
            locked_attempt.status = "submitting"
            locked_attempt.submitted_at = timezone.now()
            locked_attempt.failure_reason = (
                "Flutterwave retry reserved and submission in progress."
            )

            locked_attempt.save(
                update_fields=[
                    "provider_response",
                    "status",
                    "submitted_at",
                    "failure_reason",
                    "updated_at",
                ]
            )

        self.stdout.write(
            self.style.WARNING(
                "Retry reserved. Submitting to Flutterwave..."
            )
        )

        # --------------------------------------------------
        # 5. Submit retry outside the database transaction
        # --------------------------------------------------

        try:
            response = retry_flutterwave_transfer(
                transfer_id
            )

            if not isinstance(response, dict):
                raise RuntimeError(
                    "Flutterwave returned an invalid retry response."
                )

            new_transfer_id = str(
                response.get("id")
                or response.get("transfer_id")
                or transfer_id
            ).strip()

            if not new_transfer_id:
                raise RuntimeError(
                    "Retry response did not contain a valid transfer ID."
                )

        except Exception as exc:

            logger.exception(
                "Flutterwave retry failed or became uncertain "
                "for payout %s.",
                payout.pk,
            )

            # Once the external retry has started, an exception
            # must not make the payout eligible for another retry.
            #
            # The outcome must be reconciled first.

            failure_message = (
                "Flutterwave retry submission encountered an error. "
                "The outcome must be reconciled before another retry."
            )

            if isinstance(exc, FlutterwavePayoutError):
                failure_message = str(exc)

            try:
                PayoutAttempt.objects.filter(
                    pk=attempt.pk,
                    status="submitting",
                ).update(
                    status="unknown",
                    failure_reason=failure_message,
                    updated_at=timezone.now(),
                )

            except Exception:
                logger.exception(
                    "Could not update uncertain retry state "
                    "for payout %s.",
                    payout.pk,
                )

            raise CommandError(
                "Retry outcome is uncertain or could not be confirmed. "
                "Attempt moved to unknown where possible. "
                "Reconcile before attempting another submission."
            ) from exc

        # --------------------------------------------------
        # 6. Save successful retry response
        # --------------------------------------------------

        with transaction.atomic():

            locked_attempt = (
                PayoutAttempt.objects
                .select_for_update()
                .get(pk=attempt.pk)
            )

            locked_payout = (
                Payout.objects
                .select_for_update()
                .get(pk=payout.pk)
            )

            if locked_attempt.status != "submitting":
                logger.error(
                    "Payout %s received a provider retry response, "
                    "but attempt status is %s.",
                    payout.pk,
                    locked_attempt.status,
                )

                raise CommandError(
                    "Flutterwave returned a retry response, but the "
                    "local attempt state changed. Manual reconciliation "
                    "is required."
                )

            if locked_payout.status not in {
                "pending",
                "processing",
            }:
                logger.error(
                    "Payout %s changed state after provider retry.",
                    payout.pk,
                )

                raise CommandError(
                    "Payout state changed after provider retry. "
                    "Manual reconciliation is required."
                )

            audit = dict(
                locked_attempt.provider_response or {}
            )

            retry_history = audit.get(
                "retry_history",
                [],
            )

            if not isinstance(retry_history, list):
                retry_history = []

            retry_history.append({
                "retry_response_at": timezone.now().isoformat(),
                "previous_transfer_id": transfer_id,
                "returned_transfer_id": new_transfer_id,
                "response": response,
            })

            audit["retry_history"] = retry_history

            locked_attempt.provider_transfer_id = new_transfer_id
            locked_attempt.provider_response = audit
            locked_attempt.status = "submitted"
            locked_attempt.failure_reason = (
                "Flutterwave retry request accepted. "
                "Awaiting final transfer status."
            )
            locked_attempt.reconciled_at = timezone.now()

            locked_attempt.save(
                update_fields=[
                    "provider_transfer_id",
                    "provider_response",
                    "status",
                    "failure_reason",
                    "reconciled_at",
                    "updated_at",
                ]
            )

            locked_payout.provider = "flutterwave"
            locked_payout.provider_response = response

            locked_payout.save(
                update_fields=[
                    "provider",
                    "provider_response",
                    "updated_at",
                ]
            )

        # --------------------------------------------------
        # 7. Final output
        # --------------------------------------------------

        self.stdout.write(
            self.style.SUCCESS(
                "Flutterwave retry request submitted successfully."
            )
        )

        self.stdout.write(
            f"Payout ID: {payout.pk}"
        )

        self.stdout.write(
            f"Transfer ID: {new_transfer_id}"
        )

        self.stdout.write(
            self.style.WARNING(
                "Payout is NOT completed. Run reconciliation "
                "to verify its final provider status."
            )
        )