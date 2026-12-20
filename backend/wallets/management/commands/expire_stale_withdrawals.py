import logging

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from wallets.models import (
    Withdrawal,
    WithdrawalAudit,
    Payout,
    PayoutAttempt,
)

from wallets.services.withdrawals import mark_withdrawal_failed
from wallets.services.payouts import fail_payout


logger = logging.getLogger(__name__)


class Command(BaseCommand):
    help = (
        "Automatically expire withdrawal requests after their "
        "seven-day response deadline and return reserved funds."
    )

    ELIGIBLE_STATUSES = [
        "pending",
        "under_review",
        "approved",
    ]

    def add_arguments(self, parser):
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Show eligible withdrawals without changing balances.",
        )

        parser.add_argument(
            "--limit",
            type=int,
            default=500,
            help="Maximum number of withdrawals to inspect.",
        )

    def handle(self, *args, **options):
        dry_run = options["dry_run"]
        limit = options["limit"]

        if limit < 1:
            self.stderr.write(
                self.style.ERROR("--limit must be greater than zero.")
            )
            return

        now = timezone.now()

        withdrawal_ids = list(
            Withdrawal.objects.filter(
                status__in=self.ELIGIBLE_STATUSES,
                response_deadline__isnull=False,
                response_deadline__lte=now,
            )
            .order_by("response_deadline", "id")
            .values_list("id", flat=True)[:limit]
        )

        if not withdrawal_ids:
            self.stdout.write(
                self.style.SUCCESS(
                    "No expired withdrawal requests found."
                )
            )
            return

        if dry_run:
            self.stdout.write(
                self.style.WARNING(
                    "DRY RUN: No wallet balances or records will be changed."
                )
            )

        expired = 0
        skipped = 0
        errors = 0

        for withdrawal_id in withdrawal_ids:
            try:
                result = self.expire_one(
                    withdrawal_id,
                    dry_run=dry_run,
                )

                if result == "expired":
                    expired += 1

                elif result == "would_expire":
                    expired += 1

                else:
                    skipped += 1

            except Exception:
                errors += 1

                logger.exception(
                    "Failed to expire withdrawal %s",
                    withdrawal_id,
                )

                self.stderr.write(
                    self.style.ERROR(
                        f"Withdrawal {withdrawal_id}: "
                        "error; see application logs."
                    )
                )

        self.stdout.write(
            self.style.SUCCESS(
                "Withdrawal expiry finished. "
                f"{'Would expire' if dry_run else 'Expired'}={expired}, "
                f"Skipped={skipped}, "
                f"Errors={errors}."
            )
        )

    def expire_one(self, withdrawal_id, dry_run=False):
        with transaction.atomic():

            try:
                withdrawal = (
                    Withdrawal.objects
                    .select_for_update()
                    .get(pk=withdrawal_id)
                )
            except Withdrawal.DoesNotExist:
                return "skipped"

            now = timezone.now()

            # Recheck eligibility after acquiring the lock.
            if withdrawal.status not in self.ELIGIBLE_STATUSES:
                return "skipped"

            if (
                withdrawal.response_deadline is None
                or withdrawal.response_deadline > now
            ):
                return "skipped"

            # Lock the payout before inspecting its attempts.
            # This coordinates with payout submission operations.
            payout = (
                Payout.objects
                .select_for_update()
                .filter(withdrawal_id=withdrawal.pk)
                .first()
            )

            if payout is not None:

                # An existing attempt means a provider submission
                # may have happened. Never refund automatically.
                if PayoutAttempt.objects.filter(
                    payout_id=payout.pk
                ).exists():

                    self.stdout.write(
                        self.style.WARNING(
                            f"Withdrawal {withdrawal.pk} skipped: "
                            "payout attempt exists; reconciliation required."
                        )
                    )
                    return "skipped"

                # A provider reference is another reason to stop
                # and investigate rather than automatically refund.
                if (
                    payout.provider_reference
                    or withdrawal.provider_reference
                ):
                    self.stdout.write(
                        self.style.WARNING(
                            f"Withdrawal {withdrawal.pk} skipped: "
                            "provider reference exists."
                        )
                    )
                    return "skipped"

                # Only a pending payout with no attempt is safe
                # for automatic expiry.
                if payout.status != "pending":
                    self.stdout.write(
                        self.style.WARNING(
                            f"Withdrawal {withdrawal.pk} skipped: "
                            f"payout status is {payout.status}."
                        )
                    )
                    return "skipped"

            previous_status = withdrawal.status

            reason = (
                "Automatically expired because the withdrawal request "
                "passed its seven-day response deadline."
            )

            if dry_run:
                self.stdout.write(
                    f"Would expire withdrawal {withdrawal.pk}: "
                    f"{withdrawal.amount} {withdrawal.currency}, "
                    f"status={withdrawal.status}."
                )
                return "would_expire"

            # Use the existing refund services.
            if payout is not None:
                fail_payout(
                    payout.pk,
                    reason,
                    confirmed_failure=True,
                )
            else:
                mark_withdrawal_failed(
                    withdrawal.pk,
                    reason,
                )

            withdrawal.refresh_from_db()

            if withdrawal.status != "failed":
                raise RuntimeError(
                    f"Withdrawal {withdrawal.pk} was not marked failed."
                )

            # Record the automatic expiry in the audit history.
            WithdrawalAudit.objects.create(
                withdrawal=withdrawal,
                actor=None,
                action="failed",
                previous_status=previous_status,
                new_status="failed",
                reason=reason,
                metadata={
                    "automatic_expiry": True,
                    "expiry_days": 7,
                    "response_deadline": (
                        withdrawal.response_deadline.isoformat()
                    ),
                },
            )

            self.stdout.write(
                self.style.SUCCESS(
                    f"Expired withdrawal {withdrawal.pk}: "
                    f"{withdrawal.amount} {withdrawal.currency}. "
                    "Reserved funds returned to wallet."
                )
            )

            return "expired"
