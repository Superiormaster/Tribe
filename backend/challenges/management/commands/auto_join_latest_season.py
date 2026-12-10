from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.db import transaction
from django.core.exceptions import ValidationError
from django.utils import timezone

from challenges.models import (
    HeadToHeadSeason,
    HeadToHeadSeasonPlayer,
)

from challenges.services.HeadToHeadSeason.service import (
    HeadToHeadSeasonService,
)


User = get_user_model()


class Command(BaseCommand):

    help = (
        "Automatically register all users except the creator "
        "in the latest open Head-to-Head season."
    )

    def add_arguments(self, parser):

        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Preview users without registering them.",
        )

    def handle(self, *args, **options):

        dry_run = options["dry_run"]

        self.stdout.write("")
        self.stdout.write(
            self.style.SUCCESS(
                "Starting automatic season registration..."
            )
        )

        # --------------------------------------------------
        # 1. GET THE LATEST CREATED SEASON
        # --------------------------------------------------

        season = (
            HeadToHeadSeason.objects
            .order_by("-created_at", "-id")
            .first()
        )

        if not season:

            self.stdout.write(
                self.style.ERROR(
                    "No Head-to-Head season exists."
                )
            )

            return

        self.stdout.write(
            f"Latest season: {season.title}"
        )

        self.stdout.write(
            f"Season ID: {season.id}"
        )

        self.stdout.write(
            f"Creator ID: {season.created_by_id}"
        )

        self.stdout.write(
            f"Season status: {season.status}"
        )

        # --------------------------------------------------
        # 2. CHECK REGISTRATION STATUS
        # --------------------------------------------------

        if season.status != HeadToHeadSeason.STATUS_OPEN:

            self.stdout.write(
                self.style.WARNING(
                    "The latest season is not OPEN. "
                    "Automatic registration skipped."
                )
            )

            return

        metadata = dict(season.metadata or {})

        if metadata.get("registration_locked"):

            self.stdout.write(
                self.style.WARNING(
                    "Season registration has been locked."
                )
            )

            return

        if timezone.now() >= season.starts_at:

            self.stdout.write(
                self.style.WARNING(
                    "Season registration deadline has passed."
                )
            )

            return

        # --------------------------------------------------
        # 3. GET ALL USERS EXCEPT THE CREATOR
        # --------------------------------------------------

        users = (
            User.objects
            .exclude(id=season.created_by_id)
            .order_by("id")
        )

        total_users = users.count()

        if total_users == 0:

            self.stdout.write(
                self.style.WARNING(
                    "No other users are available."
                )
            )

            return

        self.stdout.write(
            f"Users available for registration: {total_users}"
        )

        # --------------------------------------------------
        # 4. CHECK CURRENT SEASON CAPACITY
        # --------------------------------------------------

        active_players = (
            HeadToHeadSeasonPlayer.objects
            .filter(
                season=season,
                status=HeadToHeadSeasonPlayer.STATUS_ACTIVE,
            )
            .count()
        )

        available_slots = max(
            0,
            season.max_players - active_players,
        )

        self.stdout.write(
            f"Current active players: {active_players}"
        )

        self.stdout.write(
            f"Available slots: {available_slots}"
        )

        if available_slots == 0:

            self.stdout.write(
                self.style.WARNING(
                    "Season is already full."
                )
            )

            return

        if dry_run:

            self.stdout.write(
                self.style.WARNING(
                    "DRY RUN: No users will be registered."
                )
            )

        # --------------------------------------------------
        # 5. REGISTRATION COUNTERS
        # --------------------------------------------------

        joined = 0
        already_joined = 0
        failed = 0
        skipped = 0

        # --------------------------------------------------
        # 6. REGISTER USERS
        # --------------------------------------------------

        for user in users.iterator():

            # Stop if season capacity is reached.
            if joined >= available_slots:

                self.stdout.write(
                    self.style.WARNING(
                        "Season capacity reached. "
                        "Remaining users skipped."
                    )
                )

                break

            # ----------------------------------------------
            # Check existing registration
            # ----------------------------------------------

            existing = (
                HeadToHeadSeasonPlayer.objects.filter(
                    season=season,
                    user=user,
                ).first()
            )

            if existing:

                if existing.status != (
                    HeadToHeadSeasonPlayer.STATUS_WITHDRAWN
                ):

                    already_joined += 1

                    self.stdout.write(
                        f"User {user.id} already registered. Skipping."
                    )

                    continue

            # ----------------------------------------------
            # Dry run
            # ----------------------------------------------

            if dry_run:

                self.stdout.write(
                    f"[DRY RUN] Would register user {user.id}"
                )

                skipped += 1

                continue

            # ----------------------------------------------
            # Join using the existing service
            # ----------------------------------------------

            try:

                player = (
                    HeadToHeadSeasonService.join_season(
                        season_id=season.id,
                        user=user,
                    )
                )

                joined += 1

                self.stdout.write(
                    self.style.SUCCESS(
                        f"User {user.id} successfully joined. "
                        f"Player ID: {player.id}"
                    )
                )

            except ValidationError as error:

                failed += 1

                self.stdout.write(
                    self.style.WARNING(
                        f"User {user.id} could not join: {error}"
                    )
                )

            except Exception as error:

                failed += 1

                self.stdout.write(
                    self.style.ERROR(
                        f"User {user.id} failed: {error}"
                    )
                )

        # --------------------------------------------------
        # 7. FINAL SUMMARY
        # --------------------------------------------------

        final_count = (
            HeadToHeadSeasonPlayer.objects
            .filter(
                season=season,
                status=HeadToHeadSeasonPlayer.STATUS_ACTIVE,
            )
            .count()
        )

        self.stdout.write("")
        self.stdout.write("=" * 50)

        self.stdout.write(
            self.style.SUCCESS(
                "AUTOMATIC SEASON REGISTRATION COMPLETED"
            )
        )

        self.stdout.write("=" * 50)

        self.stdout.write(
            f"Season: {season.title}"
        )

        self.stdout.write(
            f"Successfully joined: {joined}"
        )

        self.stdout.write(
            f"Already registered: {already_joined}"
        )

        self.stdout.write(
            f"Failed: {failed}"
        )

        self.stdout.write(
            f"Skipped: {skipped}"
        )

        self.stdout.write(
            f"Total active players: {final_count}"
        )

        self.stdout.write(
            f"Maximum players: {season.max_players}"
        )

        self.stdout.write("=" * 50)