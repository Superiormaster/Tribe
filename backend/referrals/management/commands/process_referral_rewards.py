import logging

from django.core.management.base import BaseCommand

from referrals.services.rewards import ReferralRewardService


logger = logging.getLogger(__name__)


class Command(BaseCommand):
    help = "Process outstanding qualified referral rewards."

    def add_arguments(self, parser):
        parser.add_argument(
            "--limit",
            type=int,
            default=100,
            help="Maximum number of referrals to process.",
        )

    def handle(self, *args, **options):
        limit = options["limit"]

        if limit < 1:
            self.stderr.write(
                self.style.ERROR(
                    "The limit must be greater than zero."
                )
            )
            return

        result = (
            ReferralRewardService.reward_all_qualified_referrals(
                limit=limit
            )
        )

        self.stdout.write(
            self.style.SUCCESS(
                "Referral reward processing completed: "
                f"processed={result['processed']}, "
                f"credited={result['credited']}, "
                f"failed={result['failed']}"
            )
        )

        if result["failed"]:
            logger.warning(
                "Referral reward batch completed with failures: %s",
                result,
            )