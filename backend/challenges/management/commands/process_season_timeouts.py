from django.core.management.base import BaseCommand

from challenges.services.HeadToHeadSeason.timeout import (
    HeadToHeadSeasonTimeoutService,
)


class Command(BaseCommand):

    help = "Process expired Head-to-Head season fixtures."

    def add_arguments(self, parser):
        parser.add_argument(
            "--limit",
            type=int,
            default=100,
        )

    def handle(self, *args, **options):

        limit = options["limit"]

        result = (
            HeadToHeadSeasonTimeoutService
            .process_expired_fixtures(
                limit=limit,
            )
        )

        self.stdout.write(
            self.style.SUCCESS(
                "Season timeout completed: "
                f"checked={result['checked']}, "
                f"processed={result['processed']}, "
                f"errors={result['errors']}"
            )
        )