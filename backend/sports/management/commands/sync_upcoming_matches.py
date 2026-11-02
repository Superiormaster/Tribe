from datetime import timedelta

from django.core.management.base import BaseCommand

from sports.tasks import get_sports_sync_date


class Command(BaseCommand):
    help = "Synchronize upcoming football fixtures."

    def add_arguments(self, parser):
        parser.add_argument(
            "--days",
            type=int,
            default=2,
            help="Number of upcoming days to synchronize.",
        )

    def handle(self, *args, **options):
        days = options["days"]

        if days < 1:
            self.stdout.write(
                self.style.ERROR(
                    "--days must be at least 1."
                )
            )
            return

        self.stdout.write(
            self.style.WARNING(
                "Starting upcoming sports synchronization..."
            )
        )

        from sports.services.matches import MatchService

        today = get_sports_sync_date()

        service = MatchService()

        total_matches = 0

        for offset in range(1, days + 1):
            sync_date = today + timedelta(days=offset)

            self.stdout.write(
                f"Synchronizing fixtures for "
                f"{sync_date}..."
            )

            matches = service.sync_matches(
                date_value=sync_date,
            )

            count = len(matches)
            total_matches += count

            self.stdout.write(
                f"  {sync_date}: {count} matches"
            )

        self.stdout.write(
            f"Upcoming matches synchronized: "
            f"{total_matches}"
        )

        self.stdout.write(
            self.style.SUCCESS(
                "Upcoming sports synchronization completed."
            )
        )