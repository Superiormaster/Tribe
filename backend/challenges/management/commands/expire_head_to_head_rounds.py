from django.core.management.base import (
  BaseCommand,
  CommandError,
)

from challenges.services.head_to_head.rounds_expiration import (
  HeadToHeadExpirationService,
)

class Command(BaseCommand):

    help = (
        "Expire overdue Head-to-Head rounds and process "
        "overall match deadlines."
    )
    
    def add_arguments(self, parser):
        parser.add_argument(
            "--limit",
            type=int,
            default=100,
            help=(
                "Maximum number of rounds and matches "
                "to inspect per processing pass."
            ),
        )
    
    def handle(self, *args, **options):
        limit = options["limit"]
    
        if limit < 1:
            raise CommandError(
                "--limit must be greater than zero."
            )
    
        self.stdout.write(
            self.style.NOTICE(
                "Starting Head-to-Head expiration processing..."
            )
        )
    
        report = HeadToHeadExpirationService.run(
            limit=limit,
        )
    
        self.stdout.write("")
        self.stdout.write(
            f"Rounds processed: {report.rounds_processed}"
        )
        self.stdout.write(
            f"Rounds skipped: {report.rounds_skipped}"
        )
        self.stdout.write(
            "Public matches completed: "
            f"{report.public_matches_completed}"
        )
        self.stdout.write(
            "Season matches awaiting settlement: "
            f"{report.season_matches_pending}"
        )
        self.stdout.write(
            f"Errors: {report.errors}"
        )
    
        for detail in report.details:
            self.stdout.write(f"- {detail}")
    
        if report.errors:
            self.stderr.write(
                self.style.WARNING(
                    "Expiration processing finished with errors."
                )
            )
        else:
            self.stdout.write(
                self.style.SUCCESS(
                    "Expiration processing completed."
                )
            )