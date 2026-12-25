from django.core.management.base import BaseCommand, CommandError

from challenges.services.HeadToHeadSeason.expiration import (
HeadToHeadSeasonExpirationService,
)

class Command(BaseCommand):
    help = "Expire overdue H2H season fixtures."
    
    def handle(self, *args, **options):
        try:
            expired = (
                HeadToHeadSeasonExpirationService
                .expire_overdue_fixtures()
            )
        except Exception as exc:
            raise CommandError(
                f"Failed to expire H2H season fixtures: {exc}"
            ) from exc
    
        self.stdout.write(
            self.style.SUCCESS(
                f"Expired {expired} overdue H2H season fixture(s)."
            )
        )