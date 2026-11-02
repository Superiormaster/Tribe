from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from sports.models import Competition, CompetitionSeason

from sports.services.competitions import CompetitionService
from sports.services.players import PlayerService
from sports.services.teams import sync_teams
from sports.services.sync_checkpoints import (
    SportsSyncCheckpointService,
)


class Command(BaseCommand):
    help = (
        "Synchronize players and statistics for all "
        "active popular competitions."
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
            help="Restart synchronization even for completed jobs.",
        )

        parser.add_argument(
            "--stale-after-minutes",
            type=int,
            default=None,
            help="Allow recovery of stale running jobs.",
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
            raise CommandError("Season year is invalid.")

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
                provider_id=competition_id
            )

        competitions = competitions.order_by("name")

        if not competitions.exists():
            raise CommandError(
                "No active popular competitions were found."
            )

        self.stdout.write(
            self.style.WARNING(
                f"Starting player synchronization for "
                f"{competitions.count()} competitions "
                f"using season {season_year}."
            )
        )

        competition_service = CompetitionService()
        service = PlayerService()

        successful = 0
        skipped = 0
        failed = 0
        total_players = 0

        for competition in competitions:
            provider_id = competition.provider_id
            checkpoint = None

            self.stdout.write(
                self.style.WARNING(
                    f"\nCompetition: {competition.name} "
                    f"(ID: {provider_id})"
                )
            )

            try:
                # ------------------------------------------
                # 1. GET LOCAL COMPETITION SEASON
                # ------------------------------------------

                competition_season = (
                    CompetitionSeason.objects.filter(
                        competition=competition,
                        season=season_year,
                    ).first()
                )

                # Only call the provider if the season
                # does not already exist locally.

                if not competition_season:
                    competition_season = (
                        competition_service.sync_competition_season(
                            provider_id,
                            season_year,
                        )
                    )

                if not competition_season:
                    raise CommandError(
                        f"Could not synchronize season for "
                        f"{competition.name}."
                    )

                # ------------------------------------------
                # 2. CLAIM CHECKPOINT
                # ------------------------------------------

                scope_key = (
                    f"competition:{provider_id}:"
                    f"season:{season_year}"
                )

                checkpoint, claimed = (
                    SportsSyncCheckpointService.claim(
                        job="players",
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
                            f"Skipped {competition.name}: "
                            f"checkpoint status is "
                            f"{checkpoint.status}."
                        )
                    )

                    continue

                self.stdout.write(
                    self.style.SUCCESS(
                        f"Checkpoint claimed. "
                        f"Attempt: {checkpoint.attempts}"
                    )
                )

                # ------------------------------------------
                # 3. SYNCHRONIZE TEAMS
                # ------------------------------------------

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

                # ------------------------------------------
                # 4. RESTORE PAGINATION PROGRESS
                # ------------------------------------------

                page = max(1, checkpoint.page)

                total_pages = checkpoint.total_pages

                total_competition_players = (
                    checkpoint.records_synced
                )

                pages_processed = 0

                self.stdout.write(
                    self.style.WARNING(
                        f"Resuming player synchronization "
                        f"from page {page}."
                    )
                )

                # If the final page was saved successfully
                # but the command stopped before completion,
                # the next run can finish without requesting
                # that page again.

                if total_pages and page > total_pages:
                    self.stdout.write(
                        "All player pages were previously processed."
                    )

                # ------------------------------------------
                # 5. SYNCHRONIZE PLAYER PAGES
                # ------------------------------------------

                while page <= total_pages or total_pages == 0:

                    self.stdout.write(
                        f"Synchronizing player page {page}..."
                    )

                    response = service.provider.get_players(
                        league=provider_id,
                        season=season_year,
                        page=page,
                    )

                    if not response.success:
                        raise CommandError(
                            f"Player request failed on page {page}."
                        )

                    data = response.data

                    if not isinstance(data, dict):
                        raise CommandError(
                            "Invalid player provider response."
                        )

                    errors = data.get("errors")

                    if errors:
                        raise CommandError(
                            f"API-Football player error: {errors}"
                        )

                    rows = service._extract_rows(response)

                    paging = data.get("paging") or {}

                    try:
                        current_page = int(
                            paging.get("current", page) or page
                        )

                        total_pages = int(
                            paging.get("total", page) or page
                        )

                    except (TypeError, ValueError):
                        current_page = page
                        total_pages = page

                    if total_pages < current_page:
                        total_pages = current_page

                    synced_on_page = 0

                    for row in rows:
                        player = service._sync_player(
                            row,
                            competition_id=provider_id,
                            season=season_year,
                        )

                        if player:
                            synced_on_page += 1

                    # --------------------------------------
                    # 6. SAVE PAGE PROGRESS
                    # --------------------------------------

                    total_competition_players += synced_on_page
                    pages_processed += 1

                    next_page = current_page + 1

                    SportsSyncCheckpointService.update_progress(
                        checkpoint_id=checkpoint.id,
                        page=next_page,
                        total_pages=total_pages,
                        records_synced=(
                            total_competition_players
                        ),
                        metadata={
                            "teams_synced": team_count,
                            "last_completed_page": current_page,
                            "pages_processed": pages_processed,
                            "season": season_year,
                            "competition_provider_id": provider_id,
                        },
                    )

                    self.stdout.write(
                        f"Page {current_page}/{total_pages}: "
                        f"{synced_on_page} players synchronized."
                    )

                    # The next page becomes the saved
                    # resume position.

                    page = next_page

                    if current_page >= total_pages:
                        break

                # ------------------------------------------
                # 7. COMPLETE CHECKPOINT
                # ------------------------------------------

                SportsSyncCheckpointService.complete(
                    checkpoint_id=checkpoint.id,
                    records_synced=total_competition_players,
                    metadata={
                        "teams_synced": team_count,
                        "season": season_year,
                        "competition_provider_id": provider_id,
                        "last_completed_page": total_pages,
                    },
                )

                successful += 1
                total_players += total_competition_players

                self.stdout.write(
                    self.style.SUCCESS(
                        f"Completed {competition.name}: "
                        f"{total_competition_players} players "
                        f"synchronized."
                    )
                )

            except Exception as exc:

                failed += 1

                if checkpoint is not None:
                    SportsSyncCheckpointService.fail(
                        checkpoint_id=checkpoint.id,
                        error=exc,
                    )

                self.stderr.write(
                    self.style.ERROR(
                        f"Failed to synchronize "
                        f"{competition.name}: {exc}"
                    )
                )

        # ----------------------------------------------
        # 8. FINAL SUMMARY
        # ----------------------------------------------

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
            f"Total players synchronized: {total_players}"
        )

        if failed:
            self.stdout.write(
                self.style.WARNING(
                    "Player synchronization completed with errors."
                )
            )
        elif skipped and not successful:
            self.stdout.write(
                self.style.WARNING(
                    "All matching player jobs were already completed "
                    "or running."
                )
            )
        else:
            self.stdout.write(
                self.style.SUCCESS(
                    "Player synchronization completed successfully."
                )
            )