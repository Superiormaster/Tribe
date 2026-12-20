import logging

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from wallets.models import Payout, PayoutAttempt
from wallets.services.flutterwave_payouts import (
    FlutterwavePayoutError,
    FlutterwaveUncertainResult,
    submit_flutterwave_transfer,
)

logger = logging.getLogger(__name__)


class Command(BaseCommand):
    help = (
        "Resubmit definitively rejected Flutterwave submissions "
        "using their existing attempts and original payloads."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "payout_ids",
            nargs="+",
            type=int,
            help="One or more payout IDs to recover.",
        )

        parser.add_argument(
            "--confirm-provider-rejected",
            action="store_true",
            help=(
                "Confirm Flutterwave independently verified "
                "that no transfer was created."
            ),
        )

        parser.add_argument(
            "--evidence",
            type=str,
            required=True,
            help="Audit note describing the provider evidence reviewed.",
        )

    def handle(self, *args, **options):
        if not options["confirm_provider_rejected"]:
            raise CommandError(
                "Explicit provider-rejection confirmation is required."
            )

        evidence = (options["evidence"] or "").strip()

        if len(evidence) < 20:
            raise CommandError(
                "Provide meaningful evidence of at least 20 characters."
            )

        if not getattr(settings, "FLW_PAYOUTS_ENABLED", False):
            raise CommandError("Flutterwave payouts are disabled.")

        payout_ids = list(dict.fromkeys(options["payout_ids"]))

        self.stdout.write(
            self.style.WARNING(
                "WARNING: This command submits new transfer requests "
                "for the selected payouts."
            )
        )
        self.stdout.write(f"Selected payouts: {payout_ids}")
        self.stdout.write(f"Evidence: {evidence}")

        submitted = 0
        unresolved = 0
        errors = 0

        for payout_id in payout_ids:
            try:
                result = self.retry_one(payout_id, evidence)

                if result == "submitted":
                    submitted += 1
                else:
                    unresolved += 1

            except CommandError as exc:
                errors += 1
                self.stderr.write(
                    self.style.ERROR(
                        f"Payout {payout_id}: {exc}"
                    )
                )

            except Exception:
                errors += 1
                logger.exception(
                    "Unexpected rejected-payout recovery error for %s.",
                    payout_id,
                )
                self.stderr.write(
                    self.style.ERROR(
                        f"Payout {payout_id}: unexpected error. "
                        "Check application logs."
                    )
                )

        self.stdout.write("")
        self.stdout.write(
            self.style.SUCCESS(
                "Rejected-payout recovery finished. "
                f"Submitted={submitted}, "
                f"Unresolved={unresolved}, "
                f"Errors={errors}."
            )
        )

        self.stdout.write(
            "Run reconcile_flutterwave_payout after Flutterwave "
            "has processed the submitted transfers."
        )

    def retry_one(self, payout_id, evidence):
        try:
            payout = (
                Payout.objects
                .select_related(
                    "withdrawal",
                    "withdrawal__bank_account",
                )
                .get(pk=payout_id)
            )
        except Payout.DoesNotExist:
            raise CommandError("Payout does not exist.")

        try:
            attempt = PayoutAttempt.objects.get(
                payout_id=payout.pk
            )
        except PayoutAttempt.DoesNotExist:
            raise CommandError("Payout attempt does not exist.")

        if payout.status != "pending":
            raise CommandError(
                f"Payout status is {payout.status!r}; "
                "only pending payouts can use this recovery."
            )

        if payout.withdrawal.status != "approved":
            raise CommandError(
                "The withdrawal must remain approved."
            )

        if attempt.status != "unknown":
            raise CommandError(
                f"Attempt status is {attempt.status!r}. "
                "Only unknown submissions can use this recovery."
            )

        if not isinstance(attempt.request_payload, dict):
            raise CommandError(
                "The original request payload is invalid."
            )

        payload = dict(attempt.request_payload)

        if (
            str(payload.get("reference") or "").strip()
            != attempt.reference
        ):
            raise CommandError(
                "Saved payload does not contain the original "
                "merchant reference."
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

        self.stdout.write(
            f"\nPreparing payout {payout.pk} "
            f"({attempt.reference})"
        )

        # Lock and recheck immediately before submitting.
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

            if locked_attempt.status != "unknown":
                raise CommandError(
                    "Attempt state changed. Submission stopped."
                )

            if locked_payout.status != "pending":
                raise CommandError(
                    "Payout state changed. Submission stopped."
                )

            if locked_payout.withdrawal.status != "approved":
                raise CommandError(
                    "Withdrawal state changed. Submission stopped."
                )

            audit = dict(
                locked_attempt.provider_response or {}
            )

            audit["rejected_submission_recovery"] = {
                "authorized_at": timezone.now().isoformat(),
                "evidence": evidence,
                "operator_confirmed_no_transfer_created": True,
            }

            locked_attempt.provider_response = audit
            locked_attempt.status = "submitting"
            locked_attempt.submitted_at = timezone.now()
            locked_attempt.failure_reason = (
                "Recovery authorized after independently "
                "verified provider rejection."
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

            raise CommandError(
                "Submission outcome is uncertain. "
                "Do not resubmit until the original reference "
                "has been independently reconciled."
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
                "Gateway/provider returned an error. "
                "Reconcile the original reference before "
                "attempting another submission."
            ) from exc

        except Exception as exc:
            logger.exception(
                "Unexpected recovery submission error for payout %s.",
                payout.pk,
            )

            PayoutAttempt.objects.filter(
                pk=attempt.pk
            ).update(
                status="unknown",
                failure_reason=(
                    "Unexpected error during recovery submission."
                ),
                updated_at=timezone.now(),
            )

            raise CommandError(
                "Recovery result is uncertain. "
                "Reconcile before proceeding."
            ) from exc

        transfer_id = str(
            response.get("id")
            or response.get("transfer_id")
            or ""
        )

        # A normal provider response means the request was received.
        # Even without an ID, keep it submitted so reconciliation
        # searches using the original merchant reference.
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

            if locked_payout.status != "pending":
                raise CommandError(
                    "Payout state changed after provider submission. "
                    "Manual reconciliation is required."
                )

            audit = dict(
                locked_attempt.provider_response or {}
            )

            audit["recovery_response"] = response
            audit["recovery_evidence"] = evidence

            locked_attempt.provider_response = audit
            locked_attempt.provider_transfer_id = (
                transfer_id or locked_attempt.provider_transfer_id
            )
            locked_attempt.status = "submitted"
            locked_attempt.failure_reason = (
                ""
                if transfer_id
                else "Submitted response contained no transfer ID. "
                     "Reconcile using the original reference."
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
            locked_payout.provider_reference = attempt.reference
            locked_payout.provider_response = response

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
                f"Payout {payout.pk}: recovery submission processed. "
                f"Transfer ID: {transfer_id or 'not returned'}"
            )
        )

        return "submitted"