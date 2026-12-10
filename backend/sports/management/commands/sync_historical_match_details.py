from django.core.management.base import (
    BaseCommand,
    CommandError,
)

from sports.services.provider import get_sports_provider

from sports.services.historical_sync.scanner import (
    HistoricalMatchScanner,
)

from sports.services.historical_sync.synchronizer import (
    HistoricalMatchSynchronizer,
)

from sports.services.sync_checkpoints import (
    SportsSyncCheckpointService,
)


class Command(BaseCommand):

    help = (
        "Synchronize events, statistics and lineups "
        "for completed matches in popular competitions."
    )

    JOB = "historical_match_details"

    def add_arguments(self, parser):

        parser.add_argument(
            "--force",
            action="store_true",
            help="Re-synchronize completed matches.",
        )

        parser.add_argument(
            "--stale-after-minutes",
            type=int,
            default=None,
            help=(
                "Allow reclaiming stale running checkpoints."
            ),
        )

    def handle(self, *args, **options):

        force = options["force"]

        stale_after_minutes = options[
            "stale_after_minutes"
        ]

        if (
            stale_after_minutes is not None
            and stale_after_minutes < 1
        ):
            raise CommandError(
                "Stale timeout must be greater than zero."
            )

        matches = HistoricalMatchScanner.get_matches()

        total = matches.count()

        self.stdout.write(
            self.style.WARNING(
                f"Starting historical synchronization. "
                f"Eligible matches: {total}"
            )
        )

        if total == 0:
            self.stdout.write(
                self.style.SUCCESS(
                    "No eligible historical matches found."
                )
            )
            return

        provider = get_sports_provider()

        synchronizer = HistoricalMatchSynchronizer(
            provider
        )

        successful = 0
        failed = 0
        skipped = 0
        processed = 0

        for match in matches.iterator(chunk_size=100):

            competition = match.competition

            scope_key = f"match:{match.id}"

            self.stdout.write(
                self.style.WARNING(
                    f"\nProcessing match={match.id}, "
                    f"competition={competition.name}"
                )
            )

            checkpoint = None

            try:

                # --------------------------------------
                # 1. CLAIM CHECKPOINT
                # --------------------------------------

                checkpoint, claimed = (
                    SportsSyncCheckpointService.claim(
                        job=self.JOB,
                        scope_key=scope_key,
                        competition=competition,
                        season=None,
                        force=force,
                        stale_after_minutes=stale_after_minutes,
                    )
                )

                if not claimed:

                    skipped += 1

                    self.stdout.write(
                        self.style.WARNING(
                            f"Match {match.id} skipped: "
                            f"checkpoint={checkpoint.status}"
                        )
                    )

                    continue

                self.stdout.write(
                    f"Checkpoint claimed. "
                    f"Attempt: {checkpoint.attempts}"
                )

                # --------------------------------------
                # 2. SYNCHRONIZE MATCH
                # --------------------------------------

                result = synchronizer.sync_match(
                    match,
                    checkpoint,
                )

                processed += 1

                # --------------------------------------
                # 3. COMPLETE OR FAIL CHECKPOINT
                # --------------------------------------

                if result["status"] == "completed":

                    categories = (
                        checkpoint.metadata.get(
                            "historical_categories",
                            {},
                        )
                    )

                    total_records = sum(
                        item.get("records_synced", 0)
                        for item in categories.values()
                    )

                    SportsSyncCheckpointService.complete(
                        checkpoint_id=checkpoint.id,
                        records_synced=total_records,
                        metadata={
                            "match_id": match.id,
                            "competition": competition.name,
                        },
                    )

                    successful += 1

                    self.stdout.write(
                        self.style.SUCCESS(
                            f"Match {match.id} completed."
                        )
                    )

                else:

                    SportsSyncCheckpointService.fail(
                        checkpoint_id=checkpoint.id,
                        error="Historical synchronization incomplete.",
                    )

                    failed += 1

                    self.stdout.write(
                        self.style.WARNING(
                            f"Match {match.id} incomplete."
                        )
                    )

                # --------------------------------------
                # 4. STOP IF QUOTA IS EXHAUSTED
                # --------------------------------------

                if (
                    "quota_unavailable"
                    in result.get("categories", {}).values()
                ):

                    self.stdout.write(
                        self.style.WARNING(
                            "Provider quota unavailable. "
                            "Pausing historical synchronization."
                        )
                    )

                    break

            except Exception as exc:

                failed += 1

                if checkpoint is not None:

                    SportsSyncCheckpointService.fail(
                        checkpoint_id=checkpoint.id,
                        error=exc,
                    )

                self.stderr.write(
                    self.style.ERROR(
                        f"Match {match.id} failed: {exc}"
                    )
                )

        # ----------------------------------------------
        # SUMMARY
        # ----------------------------------------------

        self.stdout.write("\n" + "=" * 45)

        self.stdout.write(
            f"Eligible matches: {total}"
        )

        self.stdout.write(
            f"Processed: {processed}"
        )

        self.stdout.write(
            f"Successful: {successful}"
        )

        self.stdout.write(
            f"Failed/incomplete: {failed}"
        )

        self.stdout.write(
            f"Skipped: {skipped}"
        )

        if failed:

            self.stdout.write(
                self.style.WARNING(
                    "Historical synchronization completed "
                    "with incomplete matches."
                )
            )

        elif skipped and not successful:

            self.stdout.write(
                self.style.WARNING(
                    "No new synchronization was necessary."
                )
            )

        else:

            self.stdout.write(
                self.style.SUCCESS(
                    "Historical synchronization completed."
                )
            )