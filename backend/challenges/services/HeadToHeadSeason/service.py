from django.core.exceptions import ValidationError
from django.db import transaction
from django.utils import timezone

from challenges.models import (
    Challenge,
    HeadToHeadSeason,
    HeadToHeadSeasonPlayer,
)

from challenges.services.HeadToHeadSeason.scheduler import (
    HeadToHeadSeasonScheduler,
)

from challenges.services.HeadToHeadSeason.FinalSettlement import (
    HeadToHeadSeasonFinalSettlement,
)

from challenges.services.entry import (
    enter_challenge,
    withdraw_from_challenge,
)

from django.utils.text import slugify

class HeadToHeadSeasonService:
    """
    Service layer for the lifecycle of a Head-to-Head season.

    Responsibilities:
        - create seasons
        - open registration
        - join players
        - withdraw players
        - lock registration
        - start seasons
        - complete seasons
        - cancel seasons

    This service does NOT:
        - generate fixtures
        - create HeadToHeadMatch objects
        - run Signal/Memory/Shift
        - calculate leaderboard rankings
        - distribute TRBC rewards
    """

    ALLOWED_GAME_DURATIONS = {180, 300}

    ALLOWED_DIFFICULTIES = {
        "easy",
        "medium",
        "hard",
    }

    @staticmethod
    def _require_creator(season, user):
        if season.created_by_id != user.id:
            raise PermissionError(
                "Only the season creator can manage this season."
            )

    @staticmethod
    def _make_challenge_slug(title):
        base = slugify(title) or "head-to-head"
    
        slug = base
        counter = 2
    
        while Challenge.objects.filter(slug=slug).exists():
            slug = f"{base}-{counter}"
            counter += 1
    
        return slug
    # ------------------------------------------------------------------
    # Creation
    # ------------------------------------------------------------------

    @staticmethod
    @transaction.atomic
    def create_season(
        *,
        created_by,
        title,
        starts_at,
        ends_at,
        max_players,
        description="",
        format=HeadToHeadSeason.FORMAT_ROUND_ROBIN,
        game_types=None,
        difficulty="medium",
        min_players=2,
        duration_seconds,
        entry_fee=None,
        reward_pool=None,
        matches_per_day=1,
        fixture_timezone="Africa/Lagos",
        allow_direct_challenges=True,
        one_match_per_opponent=True,
        metadata=None,
    ):
        """
        Create a new season in DRAFT status.

        Fixture generation does not happen here because the final
        participant list may not yet be known.
        """

        if not title:
            raise ValidationError(
                "Season title is required."
            )

        if difficulty not in HeadToHeadSeasonService.ALLOWED_DIFFICULTIES:
            raise ValidationError(
                "Difficulty must be easy, medium, or hard."
            )
  
        if starts_at >= ends_at:
            raise ValidationError(
                "Season start time must be before the end time."
            )

        if min_players < 2:
            raise ValidationError(
                "A season must allow at least 2 players."
            )

        if max_players < min_players:
            raise ValidationError(
                "max_players cannot be less than min_players."
            )

        if format not in dict(
            HeadToHeadSeason.FORMAT_CHOICES
        ):
            raise ValidationError(
                f"Unsupported season format: {format}"
            )

        if not 1 <= min_players <= 20:
            raise ValueError(
                "Minimum players must be between 1 and 20."
            )

        if not 1 <= max_players <= 20:
            raise ValueError(
                "Maximum players must be between 1 and 20."
            )
        
        if min_players > max_players:
            raise ValueError(
                "Minimum players cannot exceed maximum players."
            )

        if game_types is None:
            game_types = []

        if not game_types:
            raise ValidationError(
                "At least one head-to-head game type is required."
            )

        allowed_game_types = {
            "signal",
            "memory",
            "shift",
        }

        invalid_game_types = set(game_types) - allowed_game_types

        if invalid_game_types:
            raise ValidationError(
                "Unsupported game type(s): "
                + ", ".join(sorted(invalid_game_types))
            )

        if matches_per_day not in (1, 2, 3):
            raise ValidationError(
                "matches_per_day must be between 1 and 3."
            )

        if duration_seconds not in (
            HeadToHeadSeasonService.ALLOWED_GAME_DURATIONS
        ):
            raise ValidationError(
                "Season match duration must be either 3 or 5 minutes."
            )

        if entry_fee is None:
            entry_fee = HeadToHeadSeason._meta.get_field(
                "entry_fee"
            ).default

        if reward_pool is None:
            reward_pool = HeadToHeadSeason._meta.get_field(
                "reward_pool"
            ).default

        if metadata is None:
            metadata = {}

        season = HeadToHeadSeason.objects.create(
            title=title,
            description=description,
            created_by=created_by,
            status=HeadToHeadSeason.STATUS_DRAFT,
            format=format,
            game_types=game_types,
            min_players=min_players,
            max_players=max_players,
            starts_at=starts_at,
            ends_at=ends_at,
            duration_seconds=duration_seconds,
            entry_fee=entry_fee,
            reward_pool=reward_pool,
            matches_per_day=matches_per_day,
            fixture_timezone=fixture_timezone,
            allow_direct_challenges=allow_direct_challenges,
            one_match_per_opponent=one_match_per_opponent,
            metadata=metadata,
        )

        challenge = Challenge.objects.create(
            title=season.title,
            slug=HeadToHeadSeasonService._make_challenge_slug(
                season.title
            ),
            description=season.description,
            difficulty=difficulty,
            challenge_type=Challenge.TYPE_SEASON,
            status=Challenge.STATUS_UPCOMING,
            entry_fee=season.entry_fee,
            min_participants=season.min_players,
            max_participants=season.max_players,
            starts_at=season.starts_at,
            ends_at=season.ends_at,
            created_by=season.created_by,
            metadata={
                "head_to_head": {
                    "season_id": season.id,
                    "rounds": season.game_types,
                }
            },
        )
  
        # Link the newly created challenge to this season.
        season.challenge = challenge

        season.save(
            update_fields=[
                "challenge",
                "updated_at",
            ]
        )

        HeadToHeadSeasonPlayer.objects.create(
            season=season,
            user=created_by,
            status=HeadToHeadSeasonPlayer.STATUS_ACTIVE,
        )

        return season

    # ------------------------------------------------------------------
    # Registration
    # ------------------------------------------------------------------

    @staticmethod
    @transaction.atomic
    def open_registration(*, season_id, user):
        """
        Open season registration and charge the creator's entry fee.
    
        The creator must pay before registration becomes OPEN.
    
        If payment fails, the entire operation is rolled back.
        """
    
        season = (
            HeadToHeadSeason.objects
            .select_for_update()
            .get(pk=season_id)
        )
    
        HeadToHeadSeasonService._require_creator(
            season,
            user,
        )
    
        if season.status != HeadToHeadSeason.STATUS_DRAFT:
            raise ValidationError(
                "Only draft seasons can be opened."
            )
    
        if season.starts_at <= timezone.now():
            raise ValidationError(
                "A season cannot be opened after its start time."
            )
    
        if not season.challenge_id:
            raise ValidationError(
                "This season has no linked challenge."
            )
    
        creator_player = (
            HeadToHeadSeasonPlayer.objects
            .select_for_update()
            .filter(
                season=season,
                user=user,
                status=HeadToHeadSeasonPlayer.STATUS_ACTIVE,
            )
            .first()
        )
    
        if not creator_player:
            raise ValidationError(
                "The season creator is not registered as an active player."
            )
    
        # Charge the creator through the existing challenge
        # entry and TRBC accounting system.
        enter_challenge(
            user=user,
            challenge_id=season.challenge_id,
            entry_fee=season.entry_fee,
        )
    
        # Only open registration after successful payment.
        season.status = HeadToHeadSeason.STATUS_OPEN
    
        season.save(
            update_fields=[
                "status",
                "updated_at",
            ]
        )
    
        return season

    @staticmethod
    @transaction.atomic
    def join_season(*, season_id, user):
        """
        Register a user for an OPEN season.
    
        Entry fees are deducted through enter_challenge().
    
        If payment fails, season membership is not activated.
        """
    
        season = (
            HeadToHeadSeason.objects
            .select_for_update()
            .get(pk=season_id)
        )
    
        if season.status != HeadToHeadSeason.STATUS_OPEN:
            raise ValidationError(
                "This season is not open for registration."
            )
    
        metadata = dict(season.metadata or {})
    
        if metadata.get("registration_locked"):
            raise ValidationError(
                "Registration for this season has been locked."
            )
    
        if timezone.now() >= season.starts_at:
            raise ValidationError(
                "Registration for this season has closed."
            )
    
        if not season.challenge_id:
            raise ValidationError(
                "This season has no linked challenge."
            )
    
        existing = (
            HeadToHeadSeasonPlayer.objects
            .select_for_update()
            .filter(
                season=season,
                user=user,
            )
            .first()
        )
    
        # Prevent duplicate active registrations.
        if existing:
            if existing.status != (
                HeadToHeadSeasonPlayer.STATUS_WITHDRAWN
            ):
                raise ValidationError(
                    "You are already registered for this season."
                )
    
        active_players = (
            HeadToHeadSeasonPlayer.objects
            .filter(
                season=season,
                status=HeadToHeadSeasonPlayer.STATUS_ACTIVE,
            )
            .count()
        )
    
        if active_players >= season.max_players:
            raise ValidationError(
                "This season is already full."
            )
    
        # --------------------------------------------------
        # Deduct the season entry fee.
        # --------------------------------------------------
    
        enter_challenge(
            user=user,
            challenge_id=season.challenge_id,
            entry_fee=season.entry_fee,
        )
    
        # --------------------------------------------------
        # Activate or create season membership.
        # --------------------------------------------------
    
        if existing:
            existing.status = (
                HeadToHeadSeasonPlayer.STATUS_ACTIVE
            )
    
            existing.save(
                update_fields=[
                    "status",
                    "updated_at",
                ]
            )
    
            return existing
    
        player = HeadToHeadSeasonPlayer.objects.create(
            season=season,
            user=user,
            status=HeadToHeadSeasonPlayer.STATUS_ACTIVE,
        )
    
        return player

    @staticmethod
    @transaction.atomic
    def withdraw_from_season(*, season_id, user):
        """
        Withdraw a player before the season begins.
    
        The linked ChallengeEntry is also withdrawn,
        refunding the original entry fee.
        """
    
        season = (
            HeadToHeadSeason.objects
            .select_for_update()
            .get(pk=season_id)
        )
    
        if season.status != HeadToHeadSeason.STATUS_OPEN:
            raise ValidationError(
                "Players can only withdraw while registration is open."
            )
    
        if timezone.now() >= season.starts_at:
            raise ValidationError(
                "You can no longer withdraw after the season starts."
            )
    
        player = (
            HeadToHeadSeasonPlayer.objects
            .select_for_update()
            .filter(
                season=season,
                user=user,
                status=HeadToHeadSeasonPlayer.STATUS_ACTIVE,
            )
            .first()
        )
    
        if not player:
            raise ValidationError(
                "You are not an active player in this season."
            )
    
        # Refund through the existing challenge payment system.
        withdraw_from_challenge(
            user=user,
            challenge_id=season.challenge_id,
        )
    
        player.status = (
            HeadToHeadSeasonPlayer.STATUS_WITHDRAWN
        )
    
        player.save(
            update_fields=[
                "status",
                "updated_at",
            ]
        )
    
        return player

    # ------------------------------------------------------------------
    # Registration lock
    # ------------------------------------------------------------------

    @staticmethod
    @transaction.atomic
    def lock_registration(*, season_id, user):
        """
        Lock registration after validating the final participant count.
    
        The season remains OPEN until Start Season generates fixtures
        and transitions it to LIVE.
        """
    
        season = (
            HeadToHeadSeason.objects
            .select_for_update()
            .get(pk=season_id)
        )
    
        HeadToHeadSeasonService._require_creator(
            season,
            user,
        )
    
        if season.status != HeadToHeadSeason.STATUS_OPEN:
            raise ValidationError(
                "Only open seasons can have registration locked."
            )
    
        metadata = dict(season.metadata or {})
    
        if metadata.get("registration_locked"):
            raise ValidationError(
                "Registration has already been locked."
            )
    
        player_count = (
            HeadToHeadSeasonPlayer.objects
            .filter(
                season=season,
                status=HeadToHeadSeasonPlayer.STATUS_ACTIVE,
            )
            .count()
        )
    
        if player_count < season.min_players:
            raise ValidationError(
                f"Season requires at least "
                f"{season.min_players} players. "
                f"Currently registered: {player_count}."
            )
    
        if player_count > season.max_players:
            raise ValidationError(
                "Season has more active players than allowed."
            )
    
        metadata = dict(season.metadata or {})
        metadata["registration_locked"] = True
        metadata["registration_locked_at"] = (
            timezone.now().isoformat()
        )
        metadata["locked_player_count"] = player_count
    
        season.metadata = metadata
    
        season.save(
            update_fields=[
                "metadata",
                "updated_at",
            ]
        )
    
        return season

    # ------------------------------------------------------------------
    # Start
    # ------------------------------------------------------------------

    @staticmethod
    @transaction.atomic
    def start_season(*, season_id, user):
        """
        Start a season by generating fixtures and then transitioning
        the season to LIVE.
    
        Fixture generation and the status transition occur in the
        same database transaction.
        """
    
        season = (
            HeadToHeadSeason.objects
            .select_for_update()
            .get(pk=season_id)
        )
    
        HeadToHeadSeasonService._require_creator(
            season,
            user,
        )
    
        if season.status != HeadToHeadSeason.STATUS_OPEN:
            raise ValidationError(
                "Only open seasons can be started."
            )
    
        metadata = dict(season.metadata or {})
    
        if not metadata.get("registration_locked"):
            raise ValidationError(
                "Lock registration before starting the season."
            )
    
        player_count = (
            HeadToHeadSeasonPlayer.objects
            .filter(
                season=season,
                status=HeadToHeadSeasonPlayer.STATUS_ACTIVE,
            )
            .count()
        )
    
        if player_count < season.min_players:
            raise ValidationError(
                f"Season requires at least "
                f"{season.min_players} players. "
                f"Currently registered: {player_count}."
            )
    
        if player_count > season.max_players:
            raise ValidationError(
                "Season has more active players than allowed."
            )
    
        now = timezone.now()

        if season.starts_at <= now:
            raise ValidationError(
                "The season start time has passed. "
                "Fixtures can no longer be generated. "
                "Create a new season with a future start time."
            )
    
        if season.ends_at <= now:
            raise ValidationError(
                "The season has already reached its end time."
            )
    
        # Generate fixtures before changing the season status.
        fixtures = (
            HeadToHeadSeasonScheduler.generate_fixtures(
                season.id
            )
        )
    
        # generate_fixtures() requires the season to remain OPEN.
        season.refresh_from_db()
    
        season.status = HeadToHeadSeason.STATUS_LIVE
    
        season.save(
            update_fields=[
                "status",
                "updated_at",
            ]
        )
    
        return season

    # ------------------------------------------------------------------
    # Complete
    # ------------------------------------------------------------------

    @staticmethod
    @transaction.atomic
    def complete_season(*, season_id, user):

        season = (
            HeadToHeadSeason.objects
            .select_for_update()
            .get(pk=season_id)
        )

        HeadToHeadSeasonService._require_creator(
            season,
            user,
        )

        if season.status not in (
            HeadToHeadSeason.STATUS_LIVE,
            HeadToHeadSeason.STATUS_COMPLETED,
        ):
            raise ValidationError(
                "Only live or already completed seasons "
                "can be finalized."
            )

        settlement = (
            HeadToHeadSeasonFinalSettlement.settle_season(
                season_id=season.id,
            )
        )

        HeadToHeadSeasonPlayer.objects.filter(
            season=season,
            status=HeadToHeadSeasonPlayer.STATUS_ACTIVE,
        ).update(
            status=HeadToHeadSeasonPlayer.STATUS_COMPLETED,
            updated_at=timezone.now(),
        )

        season.refresh_from_db()

        return {
            "season": season,
            "settlement": settlement,
        }

    # ------------------------------------------------------------------
    # Cancel
    # ------------------------------------------------------------------

    @staticmethod
    @transaction.atomic
    def cancel_season(
        *,
        season_id,
        user,
        reason="",
    ):
        """
        Cancel a season and its linked Challenge.

        Both status changes happen in the same transaction.

        Entry-fee refunds are not handled here.
        Wallet refunds must use the wallet transaction service.
        """

        season = (
            HeadToHeadSeason.objects
            .select_for_update()
            .get(pk=season_id)
        )

        HeadToHeadSeasonService._require_creator(
            season,
            user,
        )

        if season.status in (
            HeadToHeadSeason.STATUS_COMPLETED,
            HeadToHeadSeason.STATUS_CANCELLED,
        ):
            raise ValidationError(
                "This season has already finished."
            )

        now = timezone.now()

        # --------------------------------------------------
        # CANCEL THE SEASON
        # --------------------------------------------------

        season.status = HeadToHeadSeason.STATUS_CANCELLED

        season_metadata = dict(season.metadata or {})

        if reason:
            season_metadata["cancellation_reason"] = reason

        season_metadata["cancelled_at"] = now.isoformat()

        season.metadata = season_metadata

        season.save(
            update_fields=[
                "status",
                "metadata",
                "updated_at",
            ]
        )

        # --------------------------------------------------
        # CANCEL THE LINKED CHALLENGE
        # --------------------------------------------------

        if season.challenge_id:
            challenge = (
                Challenge.objects
                .select_for_update()
                .get(pk=season.challenge_id)
            )

            challenge.status = Challenge.STATUS_CANCELLED

            challenge_metadata = dict(
                challenge.metadata or {}
            )

            challenge_metadata["season_cancelled"] = True
            challenge_metadata["season_id"] = season.id
            challenge_metadata["cancelled_at"] = (
                now.isoformat()
            )

            if reason:
                challenge_metadata["cancellation_reason"] = reason

            challenge.metadata = challenge_metadata

            challenge.save(
                update_fields=[
                    "status",
                    "metadata",
                    "updated_at",
                ]
            )

        # --------------------------------------------------
        # WITHDRAW ACTIVE SEASON PLAYERS
        # --------------------------------------------------

        HeadToHeadSeasonPlayer.objects.filter(
            season=season,
            status=HeadToHeadSeasonPlayer.STATUS_ACTIVE,
        ).update(
            status=HeadToHeadSeasonPlayer.STATUS_WITHDRAWN,
            updated_at=now,
        )

        return season

    # ------------------------------------------------------------------
    # Queries
    # ------------------------------------------------------------------

    @staticmethod
    def get_season(season_id):
        return HeadToHeadSeason.objects.get(
            pk=season_id
        )

    @staticmethod
    def get_active_players(season_id):
        return (
            HeadToHeadSeasonPlayer.objects
            .filter(
                season_id=season_id,
                status=HeadToHeadSeasonPlayer.STATUS_ACTIVE,
            )
            .select_related("user")
            .order_by("joined_at")
        )

    @staticmethod
    def get_player_entry(
        *,
        season_id,
        user,
    ):
        return (
            HeadToHeadSeasonPlayer.objects
            .filter(
                season_id=season_id,
                user=user,
            )
            .first()
        )