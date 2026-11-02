from django.conf import settings
from django.core.management.base import (
    BaseCommand,
    CommandError,
)

from sports.models import Competition, CompetitionSeason
from sports.services.competitions import CompetitionService
from sports.services.standings import StandingService
from sports.services.players import PlayerService
from sports.services.sync_checkpoints import (
    SportsSyncCheckpointService,
)


class Command(BaseCommand):

    help = (
        "Initialize selected sports competitions "
        "with current standings and player data."
    )

    def add_arguments(self, parser):

        parser.add_argument(
            "--force",
            action="store_true",
            help="Re-run completed initialization stages.",
        )

        parser.add_argument(
            "--stale-after-minutes",
            type=int,
            default=60,
            help="Allow reclaiming stale running checkpoints.",
        )

    def handle(self, *args, **options):

        force = options.get("force", False)

        stale_after_minutes = options.get(
            "stale_after_minutes",
            60,
        )

        if stale_after_minutes < 1:
            raise CommandError(
                "stale-after-minutes must be at least 1."
            )

        self.stdout.write(
            self.style.WARNING(
                "Starting sports initialization..."
            )
        )

        competition_service = CompetitionService()
        standing_service = StandingService()
        player_service = PlayerService()

        checkpoint_service = SportsSyncCheckpointService()

        competition_ids = settings.SPORTS_INITIAL_STANDINGS

        if not competition_ids:
            self.stdout.write(
                self.style.WARNING(
                    "No competitions configured for initialization."
                )
            )
            return

        completed_stages = 0
        skipped_stages = 0
        failed_stages = []

        # -------------------------------------------------
        # CHECKPOINT HELPER
        # -------------------------------------------------

        def run_stage(
            *,
            job,
            scope_key,
            sync_function,
            label,
        ):

            nonlocal completed_stages
            nonlocal skipped_stages

            checkpoint, claimed = (
                checkpoint_service.claim(
                    job=job,
                    scope_key=scope_key,
                    provider="api_football",
                    force=force,
                    stale_after_minutes=stale_after_minutes,
                )
            )

            if not claimed:

                skipped_stages += 1

                self.stdout.write(
                    self.style.WARNING(
                        f"{label} skipped. "
                        f"Checkpoint status: {checkpoint.status}"
                    )
                )

                return False, None

            try:

                result = sync_function()

                if result is None:
                    raise RuntimeError(
                        f"{label} returned no result."
                    )

                if isinstance(result, (list, tuple)):
                    records_synced = len(result)
                else:
                    records_synced = 1

                checkpoint_service.complete(
                    checkpoint_id=checkpoint.pk,
                    records_synced=records_synced,
                    metadata={
                        "stage": job,
                        "scope_key": scope_key,
                    },
                )

                completed_stages += 1

                self.stdout.write(
                    self.style.SUCCESS(
                        f"{label} completed. "
                        f"Records synchronized: {records_synced}"
                    )
                )

                return True, result

            except Exception as exc:

                checkpoint_service.fail(
                    checkpoint_id=checkpoint.pk,
                    error=str(exc),
                )

                failed_stages.append(label)

                self.stderr.write(
                    self.style.ERROR(
                        f"{label} failed: {exc}"
                    )
                )

                return False, None

        # -------------------------------------------------
        # INITIALIZE EACH COMPETITION
        # -------------------------------------------------

        for competition_id in competition_ids:

            self.stdout.write("")

            self.stdout.write(
                self.style.WARNING(
                    f"Synchronizing competition {competition_id}..."
                )
            )

            # =============================================
            # 1. COMPETITION + SEASONS
            # =============================================

            competition_scope = (
                f"competition:{competition_id}"
            )

            competition_ok, competition = run_stage(
                job="initial_competition",
                scope_key=competition_scope,
                sync_function=lambda: (
                    competition_service.sync_competition(
                        competition_id
                    )
                ),
                label=f"Competition {competition_id}",
            )

            if not competition_ok:
                # A completed checkpoint can be skipped.
                # In that case, the competition should already
                # exist locally.
                competition = Competition.objects.filter(
                    provider_id=competition_id,
                ).first()

            if not competition:
                self.stdout.write(
                    self.style.ERROR(
                        f"Competition {competition_id} "
                        "does not exist locally. "
                        "Cannot continue initialization."
                    )
                )
                continue

            # =============================================
            # 2. FIND CURRENT SEASON
            # =============================================

            season = (
                CompetitionSeason.objects
                .filter(
                    competition=competition,
                    is_current=True,
                )
                .first()
            )

            if not season:

                self.stdout.write(
                    self.style.WARNING(
                        f"No current season found for "
                        f"{competition_id}."
                    )
                )

                continue

            season_year = season.season

            self.stdout.write(
                f"Current season: {season_year}"
            )

            season_scope = (
                f"competition:{competition_id}:"
                f"season:{season_year}"
            )

            # =============================================
            # 3. STANDINGS
            # =============================================

            self.stdout.write(
                "Synchronizing standings..."
            )

            run_stage(
                job="initial_standings",
                scope_key=season_scope,
                sync_function=lambda: (
                    standing_service.sync_standings(
                        competition_id=competition_id,
                        season=season_year,
                    )
                ),
                label=(
                    f"Standings {competition_id} "
                    f"season {season_year}"
                ),
            )

            # =============================================
            # 4. PLAYERS + PLAYER STATISTICS
            # =============================================

            self.stdout.write(
                "Synchronizing players and player statistics..."
            )

            run_stage(
                job="initial_players",
                scope_key=season_scope,
                sync_function=lambda: (
                    player_service.sync_players(
                        competition_id=competition_id,
                        season=season_year,
                    )
                ),
                label=(
                    f"Players {competition_id} "
                    f"season {season_year}"
                ),
            )

        # -------------------------------------------------
        # SUMMARY
        # -------------------------------------------------

        self.stdout.write("")

        self.stdout.write(
            self.style.SUCCESS(
                "Sports initialization finished."
            )
        )

        self.stdout.write(
            f"Completed stages: {completed_stages}"
        )

        self.stdout.write(
            f"Skipped stages: {skipped_stages}"
        )

        self.stdout.write(
            f"Failed stages: {len(failed_stages)}"
        )

        if failed_stages:

            self.stdout.write(
                self.style.WARNING(
                    "Failed: " + ", ".join(failed_stages)
                )
            )