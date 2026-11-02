import logging

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from wallets.models import Payout, PayoutAttempt
from wallets.services.flutterwave_payouts import (
    FlutterwavePayoutError,
    find_flutterwave_transfer_by_reference,
    get_flutterwave_transfer,
)

logger = logging.getLogger(__name__)


class Command(BaseCommand):
    help = (
        "Inspect an existing Flutterwave payout attempt. "
        "This command never submits a new transfer."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "payout_id",
            type=int,
            help="Database ID of the payout to reconcile.",
        )

    def handle(self, *args, **options):
        payout_id = options["payout_id"]

        try:
            payout = Payout.objects.get(pk=payout_id)
        except Payout.DoesNotExist as exc:
            raise CommandError(
                f"Payout {payout_id} does not exist."
            ) from exc

        attempt = (
            PayoutAttempt.objects
            .filter(payout_id=payout.pk)
            .first()
        )

        if attempt is None:
            raise CommandError(
                "No existing attempt was found. "
                "This command will not initiate a transfer."
            )

        reference = attempt.reference

        self.stdout.write(f"Payout: {payout.pk}")
        self.stdout.write(f"Payout status: {payout.status}")
        self.stdout.write(f"Attempt status: {attempt.status}")
        self.stdout.write(f"Reference: {reference}")

        try:
            transfer = None

            if attempt.provider_transfer_id:
                transfer = get_flutterwave_transfer(
                    attempt.provider_transfer_id
                )

            if transfer is None:
                transfer = find_flutterwave_transfer_by_reference(
                    reference
                )

        except FlutterwavePayoutError as exc:
            logger.warning(
                "Could not reconcile payout %s: %s",
                payout.pk,
                exc,
                exc_info=True,
            )
            raise CommandError(
                "Flutterwave status could not be established. "
                "The existing attempt remains unchanged; "
                "do not retry the transfer."
            ) from exc

        if transfer is None:
            self.stdout.write(
                self.style.WARNING(
                    "No matching transfer was returned. "
                    "The original attempt remains unresolved. "
                    "No retry has been authorized."
                )
            )
            return

        self.stdout.write(
            "Flutterwave returned a matching transfer. "
            "Review its status before taking further action."
        )

        # Display only selected non-sensitive response fields.
        for field in (
            "id",
            "reference",
            "status",
            "amount",
            "currency",
            "fee",
        ):
            if field in transfer:
                self.stdout.write(f"{field}: {transfer[field]}")

        # Persist the evidence without marking the payout paid
        # or releasing the withdrawal reservation.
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

            transfer_id = transfer.get("id")

            if transfer_id:
                locked_attempt.provider_transfer_id = str(
                    transfer_id
                )

            locked_attempt.provider_response = transfer
            locked_attempt.updated_at = timezone.now()

            locked_attempt.save(
                update_fields=[
                    "provider_transfer_id",
                    "provider_response",
                    "updated_at",
                ]
            )

            if locked_payout.status not in (
                "completed",
                "failed",
                "reversed",
            ):
                locked_payout.provider_response = transfer
                locked_payout.save(
                    update_fields=[
                        "provider_response",
                        "updated_at",
                    ]
                )

        self.stdout.write(
            self.style.SUCCESS(
                "Transfer evidence saved. No money was sent, "
                "and no payout was marked completed."
            )
        )