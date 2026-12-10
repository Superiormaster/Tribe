from django.core.management.base import BaseCommand
from django.utils import timezone

from challenges.models import HeadToHeadSeason

from challenges.services.HeadToHeadSeason.season_timeout import (
    HeadToHeadSeasonTimeoutService,
)


class Command(BaseCommand):
    help = (
        "Complete expired Head-to-Head seasons without "
        "distributing TRBC timeout rewards."
    )

    def handle(self, *args, **options):
        expired_seasons = (
            HeadToHeadSeason.objects
            .filter(
                status__in=[
                    HeadToHeadSeason.STATUS_OPEN,
                    HeadToHeadSeason.STATUS_LIVE,
                ],
                ends_at__isnull=False,
                ends_at__lte=timezone.now(),
            )
            .order_by("ends_at")
        )

        processed = 0
        skipped = 0
        failed = 0

        for season_id in expired_seasons.values_list(
            "id",
            flat=True,
        ).iterator():
            try:
                result = (
                    HeadToHeadSeasonTimeoutService
                    .process_expired_season(season_id)
                )

                if result.get("processed") is False:
                    skipped += 1
                    continue

                processed += 1

                self.stdout.write(
                    self.style.SUCCESS(
                        f"Season {season_id}: "
                        f"{result.get('status')} "
                        f"(TRBC paid: "
                        f"{result.get('rewards_paid', False)})"
                    )
                )

            except Exception as exc:
                failed += 1

                self.stderr.write(
                    self.style.ERROR(
                        f"Season {season_id} failed: {exc}"
                    )
                )

        self.stdout.write(
            self.style.SUCCESS(
                "Season timeout processing finished. "
                f"Processed: {processed}, "
                f"Skipped: {skipped}, "
                f"Failed: {failed}"
            )
        )