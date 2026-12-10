from django.core.management.base import BaseCommand
from django.db.models import F
from django.utils import timezone

from challenges.models import (
    HeadToHeadSeason,
    HeadToHeadSeasonPlayer,
    HeadToHeadSeasonFixture,
)

from challenges.services.HeadToHeadSeason.FinalSettlement import (
    HeadToHeadSeasonFinalSettlement,
)


class Command(BaseCommand):

    help = (
        "Settle TRBC rewards for completed, "
        "qualified Head-to-Head seasons with "
        "unsettled prize pools."
    )

    def handle(self, *args, **options):

        now = timezone.now()

        candidate_seasons = (
            HeadToHeadSeason.objects
            .filter(
                status=HeadToHeadSeason.STATUS_COMPLETED,
                ends_at__isnull=False,
                ends_at__lte=now,
                challenge__prize_pool__gt=0,
            )
            .select_related("challenge")
            .order_by("ends_at")
        )

        processed = 0
        skipped = 0
        failed = 0

        for season_id in candidate_seasons.values_list(
            "id",
            flat=True,
        ).iterator():

            try:

                season = (
                    HeadToHeadSeason.objects
                    .select_related("challenge")
                    .get(pk=season_id)
                )

                completion = (
                    (season.metadata or {}).get(
                        "completion",
                        {},
                    )
                )

                # ------------------------------------------
                # Exclude timeout and explicitly ineligible
                # seasons.
                # ------------------------------------------

                if (
                    completion.get("reason") == "season_timeout"
                    or completion.get("reward_eligible") is False
                ):

                    skipped += 1

                    self.stdout.write(
                        self.style.WARNING(
                            f"Season {season_id}: "
                            "Skipped — not reward eligible."
                        )
                    )

                    continue

                # ------------------------------------------
                # Ensure every fixture is settled.
                # ------------------------------------------

                unsettled_fixtures = (
                    HeadToHeadSeasonFixture.objects
                    .filter(
                        season_id=season_id,
                    )
                    .exclude(
                        status__in=[
                            HeadToHeadSeasonFixture.STATUS_COMPLETED,
                            HeadToHeadSeasonFixture.STATUS_CANCELLED,
                        ]
                    )
                    .exists()
                )

                if unsettled_fixtures:

                    skipped += 1

                    self.stdout.write(
                        self.style.WARNING(
                            f"Season {season_id}: "
                            "Skipped — unsettled fixtures remain."
                        )
                    )

                    continue

                # ------------------------------------------
                # Ensure there are eligible players.
                # ------------------------------------------

                eligible_players = (
                    HeadToHeadSeasonPlayer.objects
                    .filter(
                        season_id=season_id,
                    )
                    .exclude(
                        status=HeadToHeadSeasonPlayer.STATUS_WITHDRAWN
                    )
                    .exists()
                )

                if not eligible_players:

                    skipped += 1

                    self.stdout.write(
                        self.style.WARNING(
                            f"Season {season_id}: "
                            "Skipped — no eligible players."
                        )
                    )

                    continue

                # ------------------------------------------
                # Perform final financial settlement.
                # ------------------------------------------

                result = (
                    HeadToHeadSeasonFinalSettlement
                    .settle_season(
                        season_id=season_id,
                    )
                )

                if result.get("rewards_paid"):

                    processed += 1

                    self.stdout.write(
                        self.style.SUCCESS(
                            f"Season {season_id}: "
                            f"TRBC rewards settled. "
                            f"Rewarded positions: "
                            f"{result.get('rewarded_positions')}. "
                            f"Players rewarded: "
                            f"{len(result.get('rewards', []))}."
                        )
                    )

                else:

                    skipped += 1

                    self.stdout.write(
                        self.style.WARNING(
                            f"Season {season_id}: "
                            f"No rewards paid. "
                            f"{result.get('message', 'Already settled or not eligible.')}"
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
                "\nQualified season reward settlement finished.\n"
                f"Processed: {processed}\n"
                f"Skipped: {skipped}\n"
                f"Failed: {failed}"
            )
        )