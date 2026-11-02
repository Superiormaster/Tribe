import logging

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from wallets.models import Payout, PayoutAttempt
from wallets.services.payouts import (
    PayoutError,
    PayoutStateError,
    refresh_payout_quote,
)
from wallets.services.flutterwave_payouts import (
    FlutterwavePayoutError,
    FlutterwaveUncertainResult,
    build_flutterwave_transfer_payload,
    find_flutterwave_transfer_by_reference,
    submit_flutterwave_transfer,
)

logger = logging.getLogger(__name__)


class Command(BaseCommand):
    help = (
        "Safely recover an uncertain Flutterwave payout "
        "by reusing its existing attempt and reference."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "payout_id",
            type=int,
            help="Database ID of the payout.",
        )
        parser.add_argument(
            "--confirm-no-transfer",
            action="store_true",
            help=(
                "Explicitly authorize recovery after the transfer "
                "lookup returns no matching transfer."
            ),
        )

    def handle(self, *args, **options):
        payout_id = options["payout_id"]
        confirmed = options["confirm_no_transfer"]

        if not getattr(settings, "FLW_PAYOUTS_ENABLED", False):
            raise CommandError(
                "Flutterwave payouts are disabled. "
                "Enable and verify the payout configuration first."
            )

        try:
            payout = (
                Payout.objects
                .select_related(
                    "withdrawal",
                    "withdrawal__bank_account",
                )
                .get(pk=payout_id)
            )
        except Payout.DoesNotExist as exc:
            raise CommandError(
                f"Payout {payout_id} does not exist."
            ) from exc

        attempt = PayoutAttempt.objects.filter(
            payout_id=payout.pk
        ).first()

        if attempt is None:
            raise CommandError(
                "No existing attempt was found. "
                "Use the normal payout workflow for a new attempt."
            )

        if payout.status != "pending":
            raise CommandError(
                f"Payout status is {payout.status!r}; "
                "only pending payouts can use this recovery command."
            )

        if payout.withdrawal.status != "approved":
            raise CommandError(
                "The associated withdrawal is not approved."
            )

        if attempt.status != "unknown":
            raise CommandError(
                f"Attempt status is {attempt.status!r}; "
                "this command only handles unknown outcomes."
            )

        bank_account = payout.withdrawal.bank_account

        if (
            not bank_account.is_active
            or not bank_account.is_verified
            or bank_account.verification_status != "verified"
        ):
            raise CommandError(
                "The beneficiary account is not active and verified."
            )

        reference = attempt.reference

        self.stdout.write(f"Payout ID: {payout.pk}")
        self.stdout.write(f"Attempt status: {attempt.status}")
        self.stdout.write(f"Reference: {reference}")

        # Always query Flutterwave before considering a resubmission.
        try:
            transfer = find_flutterwave_transfer_by_reference(
                reference
            )
        except FlutterwavePayoutError as exc:
            logger.warning(
                "Could not reconcile payout %s: %s",
                payout.pk,
                exc,
            )
            raise CommandError(
                "Flutterwave could not confirm the transfer status. "
                "Nothing was resubmitted. Do not retry yet."
            ) from exc

        if transfer is not None:
            transfer_id = (
                transfer.get("id")
                or transfer.get("transfer_id")
                or ""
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
                    .get(pk=payout.pk)
                )

                locked_attempt.provider_response = transfer

                if transfer_id:
                    locked_attempt.provider_transfer_id = str(
                        transfer_id
                    )

                locked_attempt.reconciled_at = timezone.now()

                locked_attempt.save(
                    update_fields=[
                        "provider_response",
                        "provider_transfer_id",
                        "reconciled_at",
                        "updated_at",
                    ]
                )

                locked_payout.provider = "flutterwave"
                locked_payout.provider_reference = reference
                locked_payout.provider_response = transfer

                locked_payout.save(
                    update_fields=[
                        "provider",
                        "provider_reference",
                        "provider_response",
                        "updated_at",
                    ]
                )

            self.stdout.write(
                self.style.SUCCESS(
                    "A matching transfer was found. "
                    "No new transfer was submitted."
                )
            )
            self.stdout.write(
                f"Provider status: {transfer.get('status', 'unknown')}"
            )
            self.stdout.write(
                "Verify the provider status before settling the payout."
            )
            return

        self.stdout.write(
            self.style.WARNING(
                "No matching transfer was returned by Flutterwave."
            )
        )

        if not confirmed:
            raise CommandError(
                "Nothing was resubmitted. After independently "
                "confirming the original request was not accepted, "
                "rerun with --confirm-no-transfer."
            )

        # Refresh the quote before preparing a new request.
        try:
            payout = refresh_payout_quote(payout.pk)
        except (PayoutError, PayoutStateError) as exc:
            raise CommandError(
                f"Could not refresh the payout quote: {exc}"
            ) from exc

        # Rebuild the payload but preserve the original reference.
        payload = build_flutterwave_transfer_payload(
            bank_account=bank_account,
            amount=payout.quoted_amount,
            reference=reference,
        )

        # Lock and re-check the records before crossing the
        # external submission boundary.
        with transaction.atomic():
            locked_payout = (
                Payout.objects
                .select_for_update()
                .select_related("withdrawal")
                .get(pk=payout.pk)
            )

            locked_attempt = (
                PayoutAttempt.objects
                .select_for_update()
                .get(pk=attempt.pk)
            )

            if locked_payout.status != "pending":
                raise CommandError(
                    "Payout status changed. Recovery stopped."
                )

            if locked_payout.withdrawal.status != "approved":
                raise CommandError(
                    "Withdrawal status changed. Recovery stopped."
                )

            if locked_attempt.status != "unknown":
                raise CommandError(
                    "Attempt status changed. Recovery stopped."
                )

            # Preserve the same attempt and merchant reference.
            locked_attempt.request_payload = payload
            locked_attempt.status = "submitting"
            locked_attempt.failure_reason = ""
            locked_attempt.submitted_at = timezone.now()

            locked_attempt.save(
                update_fields=[
                    "request_payload",
                    "status",
                    "failure_reason",
                    "submitted_at",
                    "updated_at",
                ]
            )

        # Submit outside the database transaction.
        try:
            response = submit_flutterwave_transfer(payload) or {}

        except FlutterwaveUncertainResult as exc:
            PayoutAttempt.objects.filter(
                pk=attempt.pk
            ).update(
                status="unknown",
                failure_reason=str(exc),
                updated_at=timezone.now(),
            )

            logger.warning(
                "Recovery outcome remains uncertain for payout %s.",
                payout.pk,
            )

            raise CommandError(
                "Flutterwave returned an uncertain result. "
                "The attempt remains unresolved; do not retry again."
            ) from exc

        except FlutterwavePayoutError as exc:
            PayoutAttempt.objects.filter(
                pk=attempt.pk
            ).update(
                status="unknown",
                failure_reason=str(exc),
                updated_at=timezone.now(),
            )

            raise CommandError(
                "Flutterwave returned an error. "
                "The attempt remains unresolved; reconcile it again."
            ) from exc

        except Exception as exc:
            PayoutAttempt.objects.filter(
                pk=attempt.pk
            ).update(
                status="unknown",
                failure_reason=(
                    "Unexpected error during recovery submission."
                ),
                updated_at=timezone.now(),
            )

            logger.exception(
                "Unexpected recovery error for payout %s.",
                payout.pk,
            )

            raise CommandError(
                "The submission result could not be established. "
                "Reconcile the reference before taking further action."
            ) from exc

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

            locked_payout = (
                Payout.objects
                .select_for_update()
                .get(pk=payout.pk)
            )

            locked_attempt.provider_response = response
            locked_attempt.provider_transfer_id = str(
                transfer_id or ""
            )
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

        if transfer_id:
            self.stdout.write(
                self.style.SUCCESS(
                    "Transfer submitted. "
                    f"Provider transfer ID: {transfer_id}"
                )
            )
            self.stdout.write(
                "The payout remains pending until final success "
                "is independently verified."
            )
        else:
            self.stdout.write(
                self.style.WARNING(
                    "Flutterwave returned no transfer ID. "
                    "The attempt remains unresolved."
                )
            )