from datetime import timedelta

from django.core.management.base import BaseCommand

from sports.tasks import get_sports_sync_date


class Command(BaseCommand):
    help = "Synchronize recent football results."

    def handle(self, *args, **options):
        self.stdout.write(
            self.style.WARNING(
                "Starting recent results synchronization..."
            )
        )

        from sports.services.matches import MatchService

        end_date = get_sports_sync_date()
        start_date = end_date - timedelta(days=1)

        service = MatchService()

        total_matches = 0

        current_date = start_date

        while current_date <= end_date:
            self.stdout.write(
                f"Synchronizing results for {current_date}..."
            )

            matches = service.sync_matches(
                date_value=current_date,
            )

            count = len(matches)
            total_matches += count

            self.stdout.write(
                f"  {current_date}: {count} matches"
            )

            current_date += timedelta(days=1)

        self.stdout.write(
            f"Recent matches synchronized: "
            f"{total_matches}"
        )

        self.stdout.write(
            self.style.SUCCESS(
                "Recent results synchronization completed."
            )
        )