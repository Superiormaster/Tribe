from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from sports.models import Competition, CompetitionSeason
from sports.services.competitions import CompetitionService
from sports.services.teams import sync_teams
from sports.services.standings import StandingService
from sports.services.sync_checkpoints import (
    SportsSyncCheckpointService,
)


class Command(BaseCommand):
    help = (
        "Synchronize standings for one or all active "
        "popular competitions."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--season",
            type=int,
            default=None,
            help="Season year. Defaults to the current Django year.",
        )

        parser.add_argument(
            "--competition",
            type=int,
            default=None,
            help="Optional API-Football competition ID.",
        )

        parser.add_argument(
            "--force",
            action="store_true",
            help="Re-synchronize competitions even if already completed.",
        )

        parser.add_argument(
            "--stale-after-minutes",
            type=int,
            default=None,
            help=(
                "Allow reclaiming a running checkpoint after "
                "this many minutes. Disabled by default."
            ),
        )

    def handle(self, *args, **options):
        season_year = options.get("season")
        competition_id = options.get("competition")
        force = options.get("force")
        stale_after_minutes = options.get(
            "stale_after_minutes"
        )

        if season_year is None:
            season_year = timezone.localdate().year

        if season_year < 1900:
            raise CommandError("Invalid season year.")

        if competition_id is not None and competition_id < 1:
            raise CommandError(
                "Competition ID must be greater than zero."
            )

        if (
            stale_after_minutes is not None
            and stale_after_minutes < 1
        ):
            raise CommandError(
                "Stale timeout must be greater than zero."
            )

        competitions = Competition.objects.filter(
            is_popular=True,
            is_active=True,
        )

        if competition_id is not None:
            competitions = competitions.filter(
                provider_id=competition_id,
            )

        competitions = competitions.order_by("name")

        if not competitions.exists():
            raise CommandError(
                "No matching active popular competitions found."
            )

        self.stdout.write(
            self.style.WARNING(
                f"Starting standings synchronization. "
                f"Season: {season_year}; "
                f"Competitions: {competitions.count()}"
            )
        )

        if force:
            self.stdout.write(
                self.style.WARNING(
                    "Force mode enabled. Completed checkpoints "
                    "will be synchronized again."
                )
            )

        competition_service = CompetitionService()
        standing_service = StandingService()

        successful = 0
        failed = 0
        skipped = 0
        total_standings = 0

        for competition in competitions:
            provider_id = competition.provider_id

            self.stdout.write(
                self.style.WARNING(
                    f"\nProcessing {competition.name} "
                    f"(ID: {provider_id})"
                )
            )

            checkpoint = None

            try:
                # --------------------------------------------------
                # 1. FIND EXISTING COMPETITION SEASON
                # --------------------------------------------------

                competition_season = (
                    CompetitionSeason.objects.filter(
                        competition=competition,
                        season=season_year,
                    ).first()
                )

                # Only synchronize the season if it does not
                # already exist locally.
                #
                # This avoids an unnecessary provider request
                # when a completed job is run again.

                if not competition_season:
                    competition_season = (
                        competition_service.sync_competition_season(
                            provider_id,
                            season_year,
                        )
                    )

                if not competition_season:
                    raise CommandError(
                        "Could not synchronize competition season."
                    )

                # --------------------------------------------------
                # 2. CLAIM DATABASE CHECKPOINT
                # --------------------------------------------------

                scope_key = (
                    f"competition:{provider_id}:"
                    f"season:{season_year}"
                )

                checkpoint, claimed = (
                    SportsSyncCheckpointService.claim(
                        job="standings",
                        scope_key=scope_key,
                        competition=competition,
                        season=competition_season,
                        force=force,
                        stale_after_minutes=stale_after_minutes,
                    )
                )

                if not claimed:
                    skipped += 1

                    self.stdout.write(
                        self.style.WARNING(
                            f"{competition.name}: "
                            f"Skipped ({checkpoint.status})."
                        )
                    )

                    continue

                self.stdout.write(
                    "Checkpoint claimed. "
                    f"Attempt: {checkpoint.attempts}"
                )

                # --------------------------------------------------
                # 3. SYNCHRONIZE TEAMS
                # --------------------------------------------------

                teams = sync_teams(
                    competition_id=provider_id,
                    season=season_year,
                )

                team_count = len(teams)

                self.stdout.write(
                    f"Teams synchronized: {team_count}"
                )

                SportsSyncCheckpointService.update_progress(
                    checkpoint_id=checkpoint.id,
                    metadata={
                        "teams_synced": team_count,
                    },
                )

                # --------------------------------------------------
                # 4. SYNCHRONIZE STANDINGS
                # --------------------------------------------------

                standings = standing_service.sync_standings(
                    competition_id=provider_id,
                    season=season_year,
                )

                count = len(standings)

                # --------------------------------------------------
                # 5. MARK CHECKPOINT COMPLETED
                # --------------------------------------------------

                SportsSyncCheckpointService.complete(
                    checkpoint_id=checkpoint.id,
                    records_synced=count,
                    metadata={
                        "teams_synced": team_count,
                        "standings_synced": count,
                        "season": season_year,
                        "competition_provider_id": provider_id,
                    },
                )

                total_standings += count
                successful += 1

                self.stdout.write(
                    self.style.SUCCESS(
                        f"{competition.name}: "
                        f"{count} standings synchronized."
                    )
                )

            except Exception as exc:

                failed += 1

                # Only mark the checkpoint failed if this
                # command successfully claimed it.

                if checkpoint is not None:
                    SportsSyncCheckpointService.fail(
                        checkpoint_id=checkpoint.id,
                        error=exc,
                    )

                self.stderr.write(
                    self.style.ERROR(
                        f"{competition.name} failed: {exc}"
                    )
                )

        # --------------------------------------------------
        # SUMMARY
        # --------------------------------------------------

        self.stdout.write("\n" + "=" * 45)

        self.stdout.write(
            f"Competitions found: {competitions.count()}"
        )

        self.stdout.write(
            f"Successful: {successful}"
        )

        self.stdout.write(
            f"Skipped: {skipped}"
        )

        self.stdout.write(
            f"Failed: {failed}"
        )

        self.stdout.write(
            f"Total standings synchronized: {total_standings}"
        )

        if failed:
            self.stdout.write(
                self.style.WARNING(
                    "Standings synchronization completed with errors."
                )
            )

        elif skipped and not successful:
            self.stdout.write(
                self.style.WARNING(
                    "No new synchronization was necessary."
                )
            )

        else:
            self.stdout.write(
                self.style.SUCCESS(
                    "Standings synchronization completed successfully."
                )
            )