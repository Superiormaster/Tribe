from django.conf import settings
from django.core.management.base import BaseCommand, CommandError

from sports.models import Competition


class Command(BaseCommand):
    help = (
        "Mark configured popular competitions as popular "
        "in the database."
    )

    def handle(self, *args, **options):

        popular_ids = getattr(
            settings,
            "SPORTS_POPULAR_COMPETITIONS",
            [],
        )

        if not popular_ids:
            raise CommandError(
                "SPORTS_POPULAR_COMPETITIONS is empty or not configured."
            )

        try:
            popular_ids = {
                int(competition_id)
                for competition_id in popular_ids
            }
        except (TypeError, ValueError):
            raise CommandError(
                "SPORTS_POPULAR_COMPETITIONS contains invalid IDs."
            )

        if any(competition_id < 1 for competition_id in popular_ids):
            raise CommandError(
                "Competition IDs must be greater than zero."
            )

        self.stdout.write(
            self.style.WARNING(
                "Starting popular competition synchronization..."
            )
        )

        competitions = Competition.objects.filter(
            provider_id__in=popular_ids,
        )

        found_ids = set(
            competitions.values_list(
                "provider_id",
                flat=True,
            )
        )

        updated = competitions.exclude(
            is_popular=True,
        ).update(
            is_popular=True,
        )

        missing_ids = popular_ids - found_ids

        self.stdout.write(
            f"Configured popular competition IDs: "
            f"{len(popular_ids)}"
        )

        self.stdout.write(
            f"Competitions found in database: "
            f"{len(found_ids)}"
        )

        self.stdout.write(
            f"Competitions newly marked popular: {updated}"
        )

        if missing_ids:
            self.stdout.write(
                self.style.WARNING(
                    "Competition IDs not found in database: "
                    f"{', '.join(map(str, sorted(missing_ids)))}"
                )
            )

        for competition in competitions.order_by("name"):
            self.stdout.write(
                f"Popular: {competition.name} "
                f"(ID: {competition.provider_id})"
            )

        self.stdout.write(
            self.style.SUCCESS(
                "Popular competition synchronization completed."
            )
        )