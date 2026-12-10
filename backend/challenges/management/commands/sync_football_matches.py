import logging

from django.core.management.base import (
    BaseCommand,
    CommandError,
)
from django.db import transaction

from challenges.models import (
    Challenge,
    FootballPrediction,
)

from challenges.services.football.service import (
    FootballChallengeService,
)


logger = logging.getLogger(__name__)


class Command(BaseCommand):
    help = (
        "Synchronize football matches and settle "
        "football challenges."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Inspect eligible challenges without processing them.",
        )

    def handle(self, *args, **options):
        dry_run = options["dry_run"]

        self.stdout.write(
            self.style.NOTICE(
                "Starting football match synchronization..."
            )
        )

        # Step 2: Find challenges associated with football
        # predictions. Process each challenge independently.
        predictions = (
            FootballPrediction.objects
            .select_related("challenge", "match")
            .order_by("challenge_id", "id")
        )

        challenge_ids = list(
            predictions.values_list(
                "challenge_id",
                flat=True,
            ).distinct()
        )

        processed = 0
        skipped = 0
        failed = 0

        for challenge_id in challenge_ids:
            try:
                challenge = Challenge.objects.get(
                    id=challenge_id,
                    challenge_type=Challenge.TYPE_FOOTBALL,
                )

                if challenge.status == Challenge.STATUS_CANCELLED:
                    skipped += 1
                    continue

                if dry_run:
                    self.stdout.write(
                        f"[DRY RUN] Would synchronize challenge "
                        f"{challenge.id}: {challenge.title}"
                    )
                    continue

                FootballChallengeService.sync_challenge_status(
                    challenge,
                )

                processed += 1

            except Challenge.DoesNotExist:
                skipped += 1

            except Exception:
                failed += 1

                logger.exception(
                    "Failed to synchronize football challenge %s.",
                    challenge_id,
                )

                self.stderr.write(
                    self.style.ERROR(
                        f"Failed challenge {challenge_id}; "
                        "continuing with the next challenge."
                    )
                )

        self.stdout.write(
            self.style.SUCCESS(
                "Football synchronization finished. "
                f"Processed: {processed}; "
                f"Skipped: {skipped}; "
                f"Failed: {failed}."
            )
        )