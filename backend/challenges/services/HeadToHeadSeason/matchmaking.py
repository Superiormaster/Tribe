from django.core.exceptions import ValidationError
from django.db import transaction
from django.utils import timezone

from challenges.models import (
    Challenge,
    HeadToHeadMatch,
    HeadToHeadSeasonFixture,
)


class HeadToHeadSeasonMatchmaking:
    """
    Converts season fixtures into playable HeadToHeadMatch instances.

    Responsibilities:
        - validate fixture participation
        - allow players to enter an available fixture
        - create the actual HeadToHeadMatch
        - safely reuse an existing match
        - keep fixture and match linked

    This service does NOT:
        - generate season fixtures
        - choose season opponents
        - run Signal/Memory/Shift
        - calculate season points
        - settle missed fixtures
        - distribute TRBC rewards
    """

    GAME_TYPES = {
        "signal",
        "memory",
        "shift",
    }

    # ------------------------------------------------------------------
    # Enter fixture
    # ------------------------------------------------------------------
 
    @classmethod
    @transaction.atomic
    def enter_fixture(
        cls,
        *,
        fixture_id,
        user,
    ):
        fixture = (
            HeadToHeadSeasonFixture.objects
            .select_for_update()
            .select_related(
                "season",
                "season__challenge",
                "player_one__user",
                "player_two__user",
                "match",
            )
            .get(pk=fixture_id)
        )

        cls._validate_fixture_entry(
            fixture=fixture,
            user=user,
        )

        round_type = fixture.game_type

        if round_type not in cls.GAME_TYPES:
            raise ValidationError(
                "This fixture has an unsupported game type."
            )

        if fixture.match_id:
            match = (
                HeadToHeadMatch.objects
                .select_for_update()
                .get(pk=fixture.match_id)
            )

            cls._validate_existing_match(
                match=match,
                fixture=fixture,
            )

        else:
            challenge = fixture.season.challenge

            cls._validate_challenge(challenge)

            duration_seconds = (
                fixture.season.duration_seconds
            )

            if not duration_seconds:
                raise ValidationError(
                    "The season does not have a configured "
                    "match duration."
                )

            match = HeadToHeadMatch.objects.create(
                challenge=challenge,
                player_one=fixture.player_one.user,
                player_two=fixture.player_two.user,
                season=fixture.season,
                mode=HeadToHeadMatch.MODE_ASYNC,
                status=HeadToHeadMatch.STATUS_READY,
                entry_fee=0,
                current_round=0,
                total_rounds=3,
                duration_seconds=duration_seconds,
                scheduled_at=fixture.scheduled_at,
                expires_at=fixture.expires_at,
                season_day=fixture.season_day,
                metadata={
                    "source": "head_to_head_season",
                    "season_fixture_id": fixture.id,
                    "season_id": fixture.season_id,
                    "game_type": round_type,
                    "season_day": fixture.season_day,
                    "fixture_number": fixture.fixture_number,
                    "duration_seconds": duration_seconds,
                },
            )

            fixture.match = match
            fixture.status = (
                HeadToHeadSeasonFixture.STATUS_READY
            )

            fixture.save(
                update_fields=[
                    "match",
                    "status",
                    "updated_at",
                ]
            )

        # Entering a fixture must never start the game.
        if match.status == HeadToHeadMatch.STATUS_READY:
            return match

        # Re-entry into an existing live match is allowed.
        if match.status == HeadToHeadMatch.STATUS_LIVE:
            if not match.rounds.filter(
                round_number=1
            ).exists():
                raise ValidationError(
                    "The match is live but its first round is missing."
                )

            return match

        raise ValidationError(
            "This fixture's match cannot be entered."
        )

    # ------------------------------------------------------------------
    # Fixture validation
    # ------------------------------------------------------------------

    @classmethod
    def _validate_fixture_entry(
        cls,
        *,
        fixture,
        user,
        require_match=False,
    ):
        season = fixture.season
    
        if season.status != season.STATUS_LIVE:
            raise ValidationError(
                "This season is not currently live."
            )
    
        # Only readiness and starting operations require
        # an already-created match.
        if require_match and not fixture.match_id:
            raise ValidationError(
                "Enter the fixture before marking yourself ready."
            )
    
        if fixture.status not in (
            HeadToHeadSeasonFixture.STATUS_SCHEDULED,
            HeadToHeadSeasonFixture.STATUS_READY,
        ):
            raise ValidationError(
                "This fixture is no longer available."
            )
    
        now = timezone.now()
    
        if now < fixture.scheduled_at:
            raise ValidationError(
                "This fixture is not available yet."
            )
    
        if now >= fixture.expires_at:
            raise ValidationError(
                "This fixture has expired."
            )
    
        if user.id not in (
            fixture.player_one.user_id,
            fixture.player_two.user_id,
        ):
            raise ValidationError(
                "You are not a participant in this fixture."
            )

    # ------------------------------------------------------------------
    # Challenge validation
    # ------------------------------------------------------------------

    @staticmethod
    def _validate_challenge(
        challenge,
    ):
        if challenge is None:
            raise ValidationError(
                "The H2H season does not have an "
                "associated Challenge."
            )

        if challenge.challenge_type != (
            Challenge.TYPE_SEASON
        ):
            raise ValidationError(
                "The Challenge is not a "
                "season challenge."
            )

    # ------------------------------------------------------------------
    # Start fixture
    # ------------------------------------------------------------------

    @classmethod
    @transaction.atomic
    def start_fixture_match(
        cls,
        *,
        fixture_id,
        user,
    ):
        from challenges.services.head_to_head.engine import (
            HeadToHeadEngine,
        )

        fixture = (
            HeadToHeadSeasonFixture.objects
            .select_for_update()
            .select_related(
                "season",
                "season__challenge",
                "player_one__user",
                "player_two__user",
                "match",
            )
            .get(pk=fixture_id)
        )

        cls._validate_fixture_entry(
            fixture=fixture,
            user=user,
            require_match=True,
        )

        if not fixture.match_id:
            raise ValidationError(
                "Enter the fixture before starting the match."
            )

        if not cls.both_players_ready(fixture):
            raise ValidationError(
                "Both players must be ready before "
                "the match starts."
            )

        match = (
            HeadToHeadMatch.objects
            .select_for_update()
            .get(pk=fixture.match_id)
        )

        cls._validate_existing_match(
            match=match,
            fixture=fixture,
        )

        if fixture.game_type not in cls.GAME_TYPES:
            raise ValidationError(
                "This fixture has an unsupported game type."
            )

        # Repeated requests must not create another first round.
        if match.status == HeadToHeadMatch.STATUS_LIVE:
            first_round = (
                match.rounds
                .filter(round_number=1)
                .first()
            )

            if first_round:
                return match

            raise ValidationError(
                "The match is live but its first round is missing."
            )

        if match.status != HeadToHeadMatch.STATUS_READY:
            raise ValidationError(
                "This match is not ready to start."
            )

        try:
            match = HeadToHeadEngine.start_match(
                match_id=match.id,
                round_type=fixture.game_type,
            )
        except ValueError as exc:
            raise ValidationError(str(exc))

        # Keep the fixture linked and ready while gameplay is live.
        fixture.status = (
            HeadToHeadSeasonFixture.STATUS_READY
        )

        fixture.save(
            update_fields=[
                "status",
                "updated_at",
            ]
        )

        return match

    # ------------------------------------------------------------------
    # Create round
    # ------------------------------------------------------------------

    @classmethod
    @transaction.atomic
    def create_fixture_round(
        cls,
        *,
        fixture_id,
        round_number=1,
    ):
        from challenges.services.head_to_head.engine import (
            HeadToHeadEngine,
        )

        fixture = (
            HeadToHeadSeasonFixture.objects
            .select_for_update()
            .select_related(
                "match",
            )
            .get(pk=fixture_id)
        )

        if not fixture.match_id:
            raise ValidationError(
                "The fixture does not have a match."
            )

        if round_number != 1:
            raise ValidationError(
                "This fixture supports one game round."
            )

        round_type = fixture.game_type

        if round_type not in cls.GAME_TYPES:
            raise ValidationError(
                "Unsupported fixture game type."
            )

        return HeadToHeadEngine.create_round(
            match=fixture.match,
            round_number=1,
            round_type=round_type,
        )

    # ------------------------------------------------------------------
    # Existing match validation
    # ------------------------------------------------------------------

    @staticmethod
    def _validate_existing_match(
        *,
        match,
        fixture,
    ):
        if match.season_id != (
            fixture.season_id
        ):
            raise ValidationError(
                "The existing match belongs to another season."
            )

        if match.player_one_id != (
            fixture.player_one.user_id
        ):
            raise ValidationError(
                "Match player one does not match the fixture."
            )

        if match.player_two_id != (
            fixture.player_two.user_id
        ):
            raise ValidationError(
                "Match player two does not match the fixture."
            )

        if match.total_rounds != 3:
            raise ValidationError(
                "A season fixture must contain exactly three round."
            )

        if match.duration_seconds != (
            fixture.season.duration_seconds
        ):
            raise ValidationError(
                "Match duration does not match the season duration."
            )

        if match.scheduled_at != (
            fixture.scheduled_at
        ):
            raise ValidationError(
                "Match schedule does not match the fixture."
            )

        if match.expires_at != (
            fixture.expires_at
        ):
            raise ValidationError(
                "Match expiration does not match the fixture."
            )

    # ------------------------------------------------------------------
    # Player readiness
    # ------------------------------------------------------------------

    @classmethod
    @transaction.atomic
    def mark_player_ready(
        cls,
        *,
        fixture_id,
        user,
    ):
        fixture = (
            HeadToHeadSeasonFixture.objects
            .select_for_update()
            .select_related(
                "season",
                "player_one__user",
                "player_two__user",
                "match",
            )
            .get(pk=fixture_id)
        )

        cls._validate_fixture_entry(
            fixture=fixture,
            user=user,
            require_match=True,
        )

        metadata = dict(
            fixture.metadata or {}
        )

        ready_players = {
            str(player_id)
            for player_id in metadata.get(
                "ready_players",
                [],
            )
        }

        ready_players.add(
            str(user.id)
        )

        metadata[
            "ready_players"
        ] = sorted(
            ready_players
        )

        fixture.metadata = metadata

        fixture.save(
            update_fields=[
                "metadata",
                "updated_at",
            ]
        )

        return fixture

    @staticmethod
    def is_player_ready(
        *,
        fixture,
        user_id,
    ):
        metadata = (
            fixture.metadata or {}
        )

        ready_players = {
            str(player_id)
            for player_id in metadata.get(
                "ready_players",
                [],
            )
        }

        return str(user_id) in ready_players

    @classmethod
    def both_players_ready(
        cls,
        fixture,
    ):
        return (
            cls.is_player_ready(
                fixture=fixture,
                user_id=(
                    fixture.player_one.user_id
                ),
            )
            and
            cls.is_player_ready(
                fixture=fixture,
                user_id=(
                    fixture.player_two.user_id
                ),
            )
        )

    # ------------------------------------------------------------------
    # Match helpers
    # ------------------------------------------------------------------

    @classmethod
    @transaction.atomic
    def get_or_create_match(
        cls,
        *,
        fixture_id,
        user,
    ):
        """
        Enter a season fixture and return its match.

        The challenge is obtained from season.challenge.
        It must NOT be supplied by the client.
        """

        return cls.enter_fixture(
            fixture_id=fixture_id,
            user=user,
        )

    @staticmethod
    def get_fixture_match(
        fixture_id,
    ):
        fixture = (
            HeadToHeadSeasonFixture.objects
            .select_related("match")
            .get(pk=fixture_id)
        )

        return fixture.match

    @staticmethod
    def get_player_match(
        *,
        fixture_id,
        user_id,
    ):
        fixture = (
            HeadToHeadSeasonFixture.objects
            .select_related(
                "player_one__user",
                "player_two__user",
                "match",
            )
            .get(pk=fixture_id)
        )

        if user_id not in (
            fixture.player_one.user_id,
            fixture.player_two.user_id,
        ):
            raise ValidationError(
                "User is not a participant in this fixture."
            )

        return fixture.match

    # ------------------------------------------------------------------
    # Expiration
    # ------------------------------------------------------------------

    @classmethod
    @transaction.atomic
    def expire_match_if_needed(
        cls,
        fixture_id,
    ):
        """
        Expire a season match only when it has not become an active
        game.

        LIVE matches must be finalized through the H2H engine and
        season result service.
        """

        fixture = (
            HeadToHeadSeasonFixture.objects
            .select_for_update()
            .select_related(
                "match",
            )
            .get(pk=fixture_id)
        )

        if not fixture.match_id:
            return None

        match = (
            HeadToHeadMatch.objects
            .select_for_update()
            .get(
                pk=fixture.match_id
            )
        )

        if match.is_finished:
            return match

        now = timezone.now()

        if (
            match.expires_at
            and now >= match.expires_at
        ):
            if match.status == (
                HeadToHeadMatch.STATUS_LIVE
            ):
                # Do NOT blindly expire a live game here.
                #
                # The engine must determine the game result first.
                raise ValidationError(
                    "This match is live and must be "
                    "finalized through the H2H engine."
                )

            match.status = (
                HeadToHeadMatch.STATUS_EXPIRED
            )

            match.completed_at = now

            match.save(
                update_fields=[
                    "status",
                    "completed_at",
                    "updated_at",
                ]
            )

        return match

    # ------------------------------------------------------------------
    # Participation
    # ------------------------------------------------------------------

    @staticmethod
    def get_opponent(
        *,
        fixture,
        user_id,
    ):
        if user_id == (
            fixture.player_one.user_id
        ):
            return fixture.player_two.user

        if user_id == (
            fixture.player_two.user_id
        ):
            return fixture.player_one.user

        raise ValidationError(
            "User is not a participant in this fixture."
        )

    @staticmethod
    def is_participant(
        *,
        fixture,
        user_id,
    ):
        return user_id in (
            fixture.player_one.user_id,
            fixture.player_two.user_id,
        )