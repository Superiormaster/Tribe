from django.core.management.base import BaseCommand

from sports.tasks import get_sports_sync_date
from sports.tasks import sync_sports_fixtures


class Command(BaseCommand):
    help = "Synchronize today's football fixtures and results."

    def handle(self, *args, **options):

        self.stdout.write(
            self.style.WARNING(
                "Starting today's sports synchronization..."
            )
        )

        from sports.services.matches import MatchService

        sync_date = get_sports_sync_date()

        self.stdout.write(
            f"Synchronizing matches for {sync_date}..."
        )

        service = MatchService()

        matches = sync_sports_fixtures.delay(
            mode="today",
        )

        self.stdout.write(
            f"Matches synchronized: {(matches)}"
        )

        self.stdout.write(
            self.style.SUCCESS(
                "Today's sports synchronization completed."
            )
        )