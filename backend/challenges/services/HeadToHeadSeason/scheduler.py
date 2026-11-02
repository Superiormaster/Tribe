import random
from datetime import datetime, time, timedelta
from zoneinfo import ZoneInfo

from django.core.exceptions import ValidationError
from django.db import transaction
from django.db.models import Q
from django.utils import timezone

from challenges.models import (
    HeadToHeadMatch,
    HeadToHeadSeason,
    HeadToHeadSeasonFixture,
    HeadToHeadSeasonPlayer,
)


class HeadToHeadSeasonScheduler:
    """
    Generates and maintains the fixture schedule for a
    Head-to-Head season.

    Responsibilities:
        - validate the final player list
        - generate round-robin pairings
        - distribute rounds across season days
        - respect matches_per_day
        - prevent repeated opponents
        - assign game types
        - assign fixture duration windows
        - create season fixtures

    This service does NOT:
        - create HeadToHeadMatch objects
        - run individual games
        - calculate final rankings
        - settle fixture results
        - distribute TRBC rewards
    """

    GAME_TYPES = {
        "signal",
        "memory",
        "shift",
    }
    FIXTURE_ENTRY_WINDOW_HOURS = 24

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    @classmethod
    @transaction.atomic
    def generate_fixtures(cls, season_id):
        """
        Generate the complete fixture schedule for a season.

        The final active player list must already be known.
        """

        season = (
            HeadToHeadSeason.objects
            .select_for_update()
            .get(pk=season_id)
        )

        cls._validate_season_for_scheduling(season)

        players = list(
            HeadToHeadSeasonPlayer.objects
            .select_for_update()
            .filter(
                season=season,
                status=HeadToHeadSeasonPlayer.STATUS_ACTIVE,
            )
            .order_by("joined_at", "id")
        )

        cls._validate_players(
            season=season,
            players=players,
        )

        if (
            HeadToHeadSeasonFixture.objects
            .filter(season=season)
            .exists()
        ):
            raise ValidationError(
                "Fixtures have already been generated for this season."
            )

        rounds = cls._build_round_robin_rounds(
            players
        )

        schedule = cls._build_daily_schedule(
            season=season,
            rounds=rounds,
        )

        fixtures = cls._create_fixtures(
            season=season,
            schedule=schedule,
        )

        cls._update_player_schedule_counts(
            players=players,
            fixtures=fixtures,
        )

        return fixtures

    @classmethod
    @transaction.atomic
    def generate_due_season(cls, season_id):
        season = (
            HeadToHeadSeason.objects
            .select_for_update()
            .get(pk=season_id)
        )
    
        if season.status != HeadToHeadSeason.STATUS_OPEN:
            raise ValidationError(
                "Only open seasons can be started by the scheduler."
            )
    
        now = timezone.now()
    
        if season.starts_at <= now:
            raise ValidationError(
                "The season start time has already passed. "
                "Create a new season with a future start time."
            )
    
        fixtures = cls.generate_fixtures(season.id)
    
        season.refresh_from_db()
    
        season.status = HeadToHeadSeason.STATUS_LIVE
    
        season.save(
            update_fields=[
                "status",
                "updated_at",
            ]
        )
    
        return season, fixtures

    # ------------------------------------------------------------------
    # Duration
    # ------------------------------------------------------------------

    @classmethod
    def get_fixture_expiration(
        cls,
        *,
        season,
        scheduled_at,
    ):
        """
        A fixture remains available for entry for up to 24 hours.
    
        The fixture must not extend beyond the season's end time.
    
        The configured season duration_seconds remains the
        gameplay duration and is not used as the entry window.
        """
    
        entry_window_end = scheduled_at + timedelta(
            hours=cls.FIXTURE_ENTRY_WINDOW_HOURS,
        )
    
        return min(
            entry_window_end,
            season.ends_at,
        )

    # ------------------------------------------------------------------
    # Validation
    # ------------------------------------------------------------------

    @classmethod
    def _validate_season_for_scheduling(
        cls,
        season,
    ):
        if season.status != HeadToHeadSeason.STATUS_OPEN:
            raise ValidationError(
                "Only open seasons can have fixtures generated."
            )
    
        now = timezone.now()
    
        if season.starts_at <= now:
            raise ValidationError(
                "The season start time has already passed. "
                "Fixtures cannot be generated for this season. "
                "Create a new season with a future start time."
            )
    
        if season.starts_at >= season.ends_at:
            raise ValidationError(
                "Season start time must be before season end time."
            )
    
        if season.matches_per_day not in (1, 2, 3):
            raise ValidationError(
                "matches_per_day must be between 1 and 3."
            )
    
        if not season.duration_seconds:
            raise ValidationError(
                "The season must have a match duration."
            )
    
        if season.duration_seconds <= 0:
            raise ValidationError(
                "Match duration must be greater than zero."
            )
    
        if season.format != (
            HeadToHeadSeason.FORMAT_ROUND_ROBIN
        ):
            raise ValidationError(
                "Swiss scheduling is not implemented yet."
            )
    
        if not season.game_types:
            raise ValidationError(
                "The season must contain at least one game type."
            )
    
        invalid_game_types = (
            set(season.game_types)
            - cls.GAME_TYPES
        )
    
        if invalid_game_types:
            raise ValidationError(
                "Unsupported game type(s): "
                + ", ".join(sorted(invalid_game_types))
            )
    
        cls._validate_daily_duration_capacity(season)

    @staticmethod
    def _validate_daily_duration_capacity(
        season,
    ):
        """
        Ensure all configured matches for a day can fit inside
        that day.

        Example:

            3 matches/day
            5 minutes/match

            required = 15 minutes

        This leaves the remainder of the day unused.
        """

        required_seconds = (
            season.matches_per_day
            * season.duration_seconds
        )

        seconds_per_day = 24 * 60 * 60

        if required_seconds > seconds_per_day:
            raise ValidationError(
                "matches_per_day and duration_seconds cannot "
                "fit inside a single day."
            )

    @staticmethod
    def _validate_players(
        *,
        season,
        players,
    ):
        player_count = len(players)

        if player_count < season.min_players:
            raise ValidationError(
                f"Season requires at least "
                f"{season.min_players} players. "
                f"Only {player_count} active players are registered."
            )

        if player_count > season.max_players:
            raise ValidationError(
                f"Season allows at most "
                f"{season.max_players} players."
            )

        if player_count < 2:
            raise ValidationError(
                "At least two players are required."
            )

    # ------------------------------------------------------------------
    # Round robin
    # ------------------------------------------------------------------

    @classmethod
    def _build_round_robin_rounds(
        cls,
        players,
    ):
        shuffled_players = list(players)

        random.SystemRandom().shuffle(
            shuffled_players
        )

        if len(shuffled_players) % 2:
            shuffled_players.append(None)

        total_slots = len(
            shuffled_players
        )

        rounds = []
        current = shuffled_players[:]

        for _ in range(total_slots - 1):
            round_pairs = []

            for index in range(
                total_slots // 2
            ):
                player_one = current[index]

                player_two = current[
                    total_slots - 1 - index
                ]

                if (
                    player_one is None
                    or player_two is None
                ):
                    continue

                round_pairs.append(
                    (
                        player_one,
                        player_two,
                    )
                )

            rounds.append(round_pairs)

            current = [
                current[0],
                current[-1],
                *current[1:-1],
            ]

        return rounds

    # ------------------------------------------------------------------
    # Daily schedule
    # ------------------------------------------------------------------

    @classmethod
    def _build_daily_schedule(
        cls,
        *,
        season,
        rounds,
    ):
        """
        Group round-robin rounds according to matches_per_day.

        Example:

            matches_per_day = 2

            Day 1:
                Round 1
                Round 2

            Day 2:
                Round 3
                Round 4
        """

        max_rounds_per_day = (
            season.matches_per_day
        )

        schedule = []
        season_day = 1

        for round_index in range(
            0,
            len(rounds),
            max_rounds_per_day,
        ):
            daily_rounds = rounds[
                round_index:
                round_index
                + max_rounds_per_day
            ]

            for round_offset, round_pairs in enumerate(
                daily_rounds
            ):
                tournament_round = (
                    round_index
                    + round_offset
                    + 1
                )

                for pair_index, (
                    player_one,
                    player_two,
                ) in enumerate(round_pairs):

                    schedule.append(
                        {
                            "season_day": season_day,
                            "round_number": (
                                tournament_round
                            ),
                            "pair_number": (
                                pair_index + 1
                            ),
                            "round_offset": round_offset,
                            "player_one": player_one,
                            "player_two": player_two,
                        }
                    )

            season_day += 1

        cls._validate_schedule_capacity(
            season=season,
            schedule=schedule,
            total_days=season_day - 1,
        )

        return schedule

    @staticmethod
    def _validate_schedule_capacity(
        *,
        season,
        schedule,
        total_days,
    ):
        if not schedule:
            raise ValidationError(
                "No fixtures could be generated."
            )

        season_timezone = ZoneInfo(
            season.fixture_timezone
        )

        first_day = (
            timezone.localtime(
                season.starts_at,
                season_timezone,
            ).date()
        )

        last_day = (
            timezone.localtime(
                season.ends_at,
                season_timezone,
            ).date()
        )

        available_days = (
            last_day - first_day
        ).days + 1

        if total_days > available_days:
            raise ValidationError(
                "The season is too short for the "
                "configured number of players and "
                "matches_per_day. "
                f"Required days: {total_days}; "
                f"available days: {available_days}."
            )

    # ------------------------------------------------------------------
    # Fixture creation
    # ------------------------------------------------------------------

    @classmethod
    def _create_fixtures(
        cls,
        *,
        season,
        schedule,
    ):
        fixtures = []

        game_types = list(
            season.game_types
        )

        for index, item in enumerate(
            schedule
        ):
            player_one = item[
                "player_one"
            ]

            player_two = item[
                "player_two"
            ]

            scheduled_at = (
                cls._get_fixture_start(
                    season=season,
                    season_day=item[
                        "season_day"
                    ],
                    round_offset=item[
                        "round_offset"
                    ],
                )
            )

            expires_at = (
                cls.get_fixture_expiration(
                    season=season,
                    scheduled_at=scheduled_at,
                )
            )

            # Never allow a fixture to extend beyond
            # the season itself.
            if expires_at > season.ends_at:
                expires_at = season.ends_at

            if scheduled_at >= expires_at:
                raise ValidationError(
                    f"Fixture {index + 1} has an "
                    "invalid duration window."
                )

            game_type = game_types[
                index % len(game_types)
            ]

            player_one_user_id = (
                player_one.user_id
            )

            player_two_user_id = (
                player_two.user_id
            )

            player_low_id = min(
                player_one_user_id,
                player_two_user_id,
            )

            player_high_id = max(
                player_one_user_id,
                player_two_user_id,
            )

            pair_key = (
                f"{player_low_id}:"
                f"{player_high_id}"
            )

            fixture = (
                HeadToHeadSeasonFixture.objects.create(
                    season=season,
                    player_one=player_one,
                    player_two=player_two,
                    season_day=item[
                        "season_day"
                    ],
                    fixture_number=index + 1,
                    game_type=game_type,
                    scheduled_at=scheduled_at,
                    expires_at=expires_at,
                    status=(
                        HeadToHeadSeasonFixture
                        .STATUS_SCHEDULED
                    ),
                    player_one_points=0,
                    player_two_points=0,
                    player_low_id=player_low_id,
                    player_high_id=player_high_id,
                    pair_key=pair_key,
                    metadata={
                        "round_number": item[
                            "round_number"
                        ],
                        "pair_number": item[
                            "pair_number"
                        ],
                        "round_offset": item[
                            "round_offset"
                        ],
                    },
                )
            )

            fixtures.append(
                fixture
            )

        return fixtures

    # ------------------------------------------------------------------
    # Fixture time
    # ------------------------------------------------------------------

    @staticmethod
    def _get_fixture_start(
        *,
        season,
        season_day,
        round_offset,
    ):
        """
        Schedule fixtures using the season's configured local
        start time.
    
        Day 1:
            Starts at season.starts_at, with later rounds
            offset by the configured gameplay duration.
    
        Following days:
            Use the same local start time, with later rounds
            offset by the configured gameplay duration.
        """
    
        season_timezone = ZoneInfo(
            season.fixture_timezone
        )
    
        season_start_local = timezone.localtime(
            season.starts_at,
            season_timezone,
        )
    
        start_date = (
            season_start_local.date()
            + timedelta(days=season_day - 1)
        )
    
        local_start = datetime.combine(
            start_date,
            season_start_local.timetz().replace(tzinfo=None),
        ).replace(
            tzinfo=season_timezone,
        )
    
        scheduled_at = local_start + timedelta(
            seconds=(
                round_offset * season.duration_seconds
            )
        )
    
        return scheduled_at

    # ------------------------------------------------------------------
    # Player statistics
    # ------------------------------------------------------------------

    @staticmethod
    def _update_player_schedule_counts(
        *,
        players,
        fixtures,
    ):
        scheduled_counts = {
            player.id: 0
            for player in players
        }

        for fixture in fixtures:
            scheduled_counts[
                fixture.player_one_id
            ] += 1

            scheduled_counts[
                fixture.player_two_id
            ] += 1

        for player in players:
            player.matches_scheduled = (
                scheduled_counts[player.id]
            )

            player.save(
                update_fields=[
                    "matches_scheduled",
                    "updated_at",
                ]
            )

    # ------------------------------------------------------------------
    # Fixture status
    # ------------------------------------------------------------------

    @staticmethod
    @transaction.atomic
    def activate_current_day(
        season_id,
    ):
        season = (
            HeadToHeadSeason.objects
            .select_for_update()
            .get(pk=season_id)
        )

        if (
            season.status
            != HeadToHeadSeason.STATUS_LIVE
        ):
            return 0

        now = timezone.now()

        updated = (
            HeadToHeadSeasonFixture.objects
            .filter(
                season=season,
                status=(
                    HeadToHeadSeasonFixture
                    .STATUS_SCHEDULED
                ),
                scheduled_at__lte=now,
                expires_at__gt=now,
            )
            .update(
                status=(
                    HeadToHeadSeasonFixture
                    .STATUS_READY
                ),
                updated_at=now,
            )
        )

        return updated

    @staticmethod
    @transaction.atomic
    def expire_overdue_fixtures(*, season):
        """
        Expire fixtures whose entry windows have closed.

        A live match is never expired by this method.
        Gameplay timing is handled by HeadToHeadEngine.
        """

        now = timezone.now()

        overdue_fixtures = (
            HeadToHeadSeasonFixture.objects
            .select_for_update()
            .filter(
                season=season,
                status__in=[
                    HeadToHeadSeasonFixture.STATUS_SCHEDULED,
                    HeadToHeadSeasonFixture.STATUS_READY,
                ],
                expires_at__lte=now,
            )
        )

        expired_count = 0

        for fixture in overdue_fixtures:
            match = fixture.match

            # No match was ever created for this fixture.
            if match is None:
                fixture.status = (
                    HeadToHeadSeasonFixture.STATUS_MISSED
                )
                fixture.save(
                    update_fields=[
                        "status",
                        "updated_at",
                    ]
                )
                expired_count += 1
                continue

            # An active match must remain under the gameplay engine.
            if match.status == HeadToHeadMatch.STATUS_LIVE:
                continue

            # Only expire matches that never started.
            if match.status in (
                HeadToHeadMatch.STATUS_WAITING,
                HeadToHeadMatch.STATUS_READY,
            ):
                match.status = HeadToHeadMatch.STATUS_EXPIRED
                match.expires_at = now
                match.save(
                    update_fields=[
                        "status",
                        "expires_at",
                        "updated_at",
                    ]
                )

                fixture.status = (
                    HeadToHeadSeasonFixture.STATUS_MISSED
                )
                fixture.save(
                    update_fields=[
                        "status",
                        "updated_at",
                    ]
                )

                expired_count += 1

        return expired_count

    # ------------------------------------------------------------------
    # Queries
    # ------------------------------------------------------------------

    @staticmethod
    def get_day_fixtures(
        *,
        season_id,
        season_day,
    ):
        return (
            HeadToHeadSeasonFixture.objects
            .filter(
                season_id=season_id,
                season_day=season_day,
            )
            .select_related(
                "player_one__user",
                "player_two__user",
                "match",
            )
            .order_by(
                "fixture_number"
            )
        )

    @staticmethod
    def get_current_fixtures(
        season_id,
    ):
        now = timezone.now()

        return (
            HeadToHeadSeasonFixture.objects
            .filter(
                season_id=season_id,
                scheduled_at__lte=now,
                expires_at__gt=now,
                status__in=[
                    HeadToHeadSeasonFixture.STATUS_SCHEDULED,
                    HeadToHeadSeasonFixture.STATUS_READY,
                ],
            )
            .select_related(
                "player_one__user",
                "player_two__user",
                "match",
            )
            .order_by(
                "season_day",
                "fixture_number",
            )
        )