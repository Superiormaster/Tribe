from django.core.management.base import (
    BaseCommand,
    CommandError,
)
from django.utils import timezone

from sports.models import Competition
from sports.services.players import PlayerService
from sports.services.sync_checkpoints import (
    SportsSyncCheckpointService,
)


class Command(BaseCommand):
    help = (
        "Synchronize players, top scorers, and top assists "
        "for all popular competitions."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--season",
            type=int,
            help="Season year, for example 2024.",
        )

        parser.add_argument(
            "--competition",
            type=int,
            help="Synchronize one competition using its provider ID.",
        )

        parser.add_argument(
            "--force",
            action="store_true",
            help="Re-run completed checkpoints from the beginning.",
        )

        parser.add_argument(
            "--stale-after-minutes",
            type=int,
            default=60,
            help="Allow reclaiming a running checkpoint after this many minutes.",
        )

    def handle(self, *args, **options):
        season = options.get("season")

        if season is None:
            season = timezone.localdate().year

        try:
            season = int(season)
        except (TypeError, ValueError):
            raise CommandError("Season must be an integer.")

        if season < 1900:
            raise CommandError("Invalid season.")

        competition_id = options.get("competition")
        force = options.get("force", False)
        stale_after_minutes = options.get(
            "stale_after_minutes",
            60,
        )

        if stale_after_minutes < 1:
            raise CommandError(
                "stale-after-minutes must be at least 1."
            )

        competitions = Competition.objects.filter(
            is_popular=True,
            is_active=True,
        ).order_by("name")

        if competition_id:
            competitions = competitions.filter(
                provider_id=competition_id,
            )

        competitions = list(competitions)

        if not competitions:
            self.stdout.write(
                self.style.WARNING(
                    "No matching active popular competitions found."
                )
            )
            return

        service = PlayerService()
        checkpoint_service = SportsSyncCheckpointService()

        total_players = 0
        total_scorers = 0
        total_assists = 0

        completed_stages = 0
        skipped_stages = 0
        failed_stages = []

        self.stdout.write(
            self.style.WARNING(
                "Starting popular competition player sync..."
            )
        )

        self.stdout.write(f"Season: {season}")
        self.stdout.write(f"Competitions: {len(competitions)}")

        # -------------------------------------------------
        # Checkpoint helper
        # -------------------------------------------------

        def run_stage(
            *,
            job,
            competition,
            sync_function,
            result_label,
        ):
            nonlocal completed_stages
            nonlocal skipped_stages

            scope_key = (
                f"competition:{competition.provider_id}:"
                f"season:{season}"
            )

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
                        f"Skipped {result_label} for "
                        f"{competition.name}: "
                        f"checkpoint status is {checkpoint.status}."
                    )
                )

                return None

            try:
                results = sync_function()

                count = len(results) if results else 0

                checkpoint_service.complete(
                    checkpoint_id=checkpoint.pk,
                    records_synced=count,
                    metadata={
                        "competition": competition.name,
                        "competition_provider_id": (
                            competition.provider_id
                        ),
                        "season": season,
                    },
                )

                completed_stages += 1

                self.stdout.write(
                    self.style.SUCCESS(
                        f"{result_label} synchronized: {count}"
                    )
                )

                return results

            except Exception as exc:
                checkpoint_service.fail(
                    checkpoint_id=checkpoint.pk,
                    error=str(exc),
                )

                failed_stages.append(
                    f"{competition.name} - {result_label}"
                )

                self.stderr.write(
                    self.style.ERROR(
                        f"{result_label} failed for "
                        f"{competition.name}: {exc}"
                    )
                )

                return None

        # -------------------------------------------------
        # Synchronize competitions
        # -------------------------------------------------

        for competition in competitions:
            competition_id = competition.provider_id

            self.stdout.write("")
            self.stdout.write(
                self.style.WARNING(
                    f"Synchronizing {competition.name} "
                    f"({competition_id})..."
                )
            )

            # ---------------------------------------------
            # 1. Players and season statistics
            # ---------------------------------------------

            players = run_stage(
                job="players",
                competition=competition,
                sync_function=lambda: service.sync_players(
                    competition_id=competition_id,
                    season=season,
                ),
                result_label="Players",
            )

            if players is None:
                # Preserve the original behaviour:
                # do not proceed to the next stages if
                # the player stage fails or is skipped.
                continue

            total_players += len(players)

            # ---------------------------------------------
            # 2. Top scorers
            # ---------------------------------------------

            scorers = run_stage(
                job="top_scorers",
                competition=competition,
                sync_function=lambda: service.sync_top_scorers(
                    competition_id=competition_id,
                    season=season,
                ),
                result_label="Top scorers",
            )

            if scorers is not None:
                total_scorers += len(scorers)

            # ---------------------------------------------
            # 3. Top assists
            # ---------------------------------------------

            assists = run_stage(
                job="top_assists",
                competition=competition,
                sync_function=lambda: service.sync_top_assists(
                    competition_id=competition_id,
                    season=season,
                ),
                result_label="Top assists",
            )

            if assists is not None:
                total_assists += len(assists)

        # -------------------------------------------------
        # Summary
        # -------------------------------------------------

        self.stdout.write("")

        self.stdout.write(
            self.style.SUCCESS(
                "Popular competition player sync finished."
            )
        )

        self.stdout.write(f"Season: {season}")
        self.stdout.write(f"Players: {total_players}")
        self.stdout.write(f"Top scorers: {total_scorers}")
        self.stdout.write(f"Top assists: {total_assists}")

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
                    "Failed stages: "
                    + ", ".join(failed_stages)
                )
            )