from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = "Clean up stale live football matches."

    def add_arguments(self, parser):
        parser.add_argument(
            "--max-age-minutes",
            type=int,
            default=20,
            help="Maximum allowed age of a live match sync.",
        )

    def handle(self, *args, **options):

        max_age_minutes = options[
            "max_age_minutes"
        ]

        if max_age_minutes < 1:
            self.stdout.write(
                self.style.ERROR(
                    "--max-age-minutes must be at least 1."
                )
            )
            return

        self.stdout.write(
            self.style.WARNING(
                "Starting stale live-match cleanup..."
            )
        )

        from sports.services.live import LiveMatchService

        service = LiveMatchService()

        cleaned = (
            service.cleanup_stale_live_matches(
                max_age_minutes=max_age_minutes
            )
        )

        self.stdout.write(
            f"Stale matches cleaned: {cleaned}"
        )

        self.stdout.write(
            self.style.SUCCESS(
                "Stale live-match cleanup completed."
            )
        )