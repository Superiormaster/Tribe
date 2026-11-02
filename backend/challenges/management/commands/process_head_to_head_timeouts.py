from django.core.management.base import (
    BaseCommand,
    CommandError,
)

from challenges.services.head_to_head.timeout import (
    HeadToHeadTimeoutService,
)


class Command(BaseCommand):
    help = (
        "Process expired public Head-to-Head matches "
        "and season fixtures."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--limit",
            type=int,
            default=100,
            help=(
                "Maximum number of matches to inspect. "
                "Default: 100."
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
                "Processing Head-to-Head timeouts..."
            )
        )

        report = (
            HeadToHeadTimeoutService.process_expired_matches(
                limit=limit,
            )
        )

        self.stdout.write(
            f"Matches checked: {report['checked']}"
        )

        self.stdout.write(
            f"Matches processed: {report['processed']}"
        )

        self.stdout.write(
            f"Errors: {report['errors']}"
        )

        if report["errors"]:
            self.stdout.write(
                self.style.WARNING(
                    "Timeout processing finished with errors."
                )
            )
        else:
            self.stdout.write(
                self.style.SUCCESS(
                    "Timeout processing completed."
                )
            )