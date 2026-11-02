import logging

from django.conf import settings
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from wallets.models import Payout, Withdrawal, PayoutAttempt

from wallets.services.payouts import (
    PayoutError,
    PayoutStateError,
    create_payout,
    refresh_payout_quote,
    initiate_payout_transfer,
)
from wallets.services.flutterwave_payouts import FlutterwavePayoutError

logger = logging.getLogger(__name__)


class Command(BaseCommand):
    help = (
        "Prepare approved withdrawals and initiate eligible "
        "Flutterwave payouts. Existing attempts are not resubmitted."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--limit",
            type=int,
            default=50,
            help="Maximum number of withdrawals processed per run.",
        )

        parser.add_argument(
            "--prepare-only",
            action="store_true",
            help="Prepare payouts and quotes without submitting transfers.",
        )

    def handle(self, *args, **options):
        limit = options["limit"]
        prepare_only = options["prepare_only"]

        if limit < 1:
            self.stderr.write(
                self.style.ERROR("--limit must be greater than zero.")
            )
            return

        transfers_enabled = getattr(
            settings,
            "FLW_PAYOUTS_ENABLED",
            False,
        )

        if not transfers_enabled and not prepare_only:
            self.stdout.write(
                self.style.WARNING(
                    "FLW_PAYOUTS_ENABLED=False. "
                    "Preparing payouts only; no transfers will be submitted."
                )
            )

        prepared = 0
        submitted = 0
        skipped = 0
        errors = 0

        # Process approved withdrawals oldest first.
        withdrawal_ids = list(
            Withdrawal.objects.filter(
                status="approved",
            )
            .order_by("approved_at", "id")
            .values_list("id", flat=True)[:limit]
        )

        for withdrawal_id in withdrawal_ids:
            try:
                payout = self._prepare_payout(withdrawal_id)

                if payout is None:
                    skipped += 1
                    continue

                prepared += 1

                if prepare_only or not transfers_enabled:
                    continue

                # Never submit a payout that already has an attempt.
                if PayoutAttempt.objects.filter(
                    payout_id=payout.pk,
                ).exists():
                    self.stdout.write(
                        f"Skipping payout {payout.pk}: "
                        "existing attempt requires reconciliation."
                    )
                    skipped += 1
                    continue

                result = initiate_payout_transfer(payout.pk)

                if isinstance(result, dict):
                    action = result.get("action", "unknown")

                    if action in {
                        "submitted_pending_confirmation",
                        "reconciliation_required",
                    }:
                        submitted += 1

                    self.stdout.write(
                        f"Payout {payout.pk}: {action}"
                    )
                else:
                    self.stdout.write(
                        f"Payout {payout.pk}: "
                        f"returned {getattr(result, 'status', 'unknown')}"
                    )

            except (
                PayoutError,
                PayoutStateError,
                FlutterwavePayoutError,
            ) as exc:
                errors += 1
                logger.warning(
                    "Could not process payout for withdrawal %s: %s",
                    withdrawal_id,
                    exc,
                    exc_info=True,
                )
                self.stderr.write(
                    f"Withdrawal {withdrawal_id}: {exc}"
                )

            except Exception:
                errors += 1
                logger.exception(
                    "Unexpected error processing withdrawal %s",
                    withdrawal_id,
                )
                self.stderr.write(
                    f"Withdrawal {withdrawal_id}: unexpected error; "
                    "see application logs."
                )

        self.stdout.write(
            self.style.SUCCESS(
                "Payout run finished. "
                f"Prepared={prepared}, "
                f"submitted_or_queued={submitted}, "
                f"skipped={skipped}, "
                f"errors={errors}."
            )
        )

    def _prepare_payout(self, withdrawal_id):
        """
        Create a payout for an approved withdrawal and refresh
        its quote when one is missing or expired.

        This method never sends money.
        """

        with transaction.atomic():
            try:
                withdrawal = (
                    Withdrawal.objects
                    .select_for_update()
                    .get(
                        pk=withdrawal_id,
                        status="approved",
                    )
                )
            except Withdrawal.DoesNotExist:
                return None

            payout = (
                Payout.objects
                .filter(withdrawal_id=withdrawal.pk)
                .first()
            )

            if payout is None:
                # create_payout() has its own validation.
                # The withdrawal lock prevents ordinary concurrent
                # processing of this withdrawal in this transaction.
                payout = create_payout(withdrawal.pk)

        if payout.status != "pending":
            return payout

        max_age = getattr(
            settings,
            "FLW_PAYOUT_QUOTE_MAX_AGE_SECONDS",
            300,
        )

        quote_expired = (
            payout.quoted_at is None
            or (
                timezone.now() - payout.quoted_at
            ).total_seconds() > max_age
        )

        if quote_expired:
            payout = refresh_payout_quote(payout.pk)

        return payout