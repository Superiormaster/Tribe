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
            challenge_type=Challenge.TYPE_HEAD_TO_HEAD,
            status=Challenge.STATUS_UPCOMING,
            entry_fee=season.entry_fee,
            prize_pool=season.reward_pool,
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
        Move a DRAFT season into OPEN status.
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

        Payment/entry-fee charging should be handled by the wallet
        transaction layer. This method only manages season membership.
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

        existing = (
            HeadToHeadSeasonPlayer.objects
            .filter(
                season=season,
                user=user,
            )
            .first()
        )

        if existing:
            if (
                existing.status
                == HeadToHeadSeasonPlayer.STATUS_WITHDRAWN
            ):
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
        """
        Mark a season as completed.

        All fixture settlement and reward distribution should already
        have been handled by their respective services.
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

        if season.status != HeadToHeadSeason.STATUS_LIVE:
            raise ValidationError(
                "Only live seasons can be completed."
            )

        season.status = HeadToHeadSeason.STATUS_COMPLETED

        season.save(
            update_fields=[
                "status",
                "updated_at",
            ]
        )

        HeadToHeadSeasonPlayer.objects.filter(
            season=season,
            status=HeadToHeadSeasonPlayer.STATUS_ACTIVE,
        ).update(
            status=HeadToHeadSeasonPlayer.STATUS_COMPLETED,
            updated_at=timezone.now(),
        )

        return season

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
        Cancel a season.

        This does not automatically refund entry fees because wallet
        refunds should go through the wallet transaction service.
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

        season.status = HeadToHeadSeason.STATUS_CANCELLED

        metadata = dict(season.metadata or {})

        if reason:
            metadata["cancellation_reason"] = reason

        metadata["cancelled_at"] = timezone.now().isoformat()

        season.metadata = metadata

        season.save(
            update_fields=[
                "status",
                "metadata",
                "updated_at",
            ]
        )

        HeadToHeadSeasonPlayer.objects.filter(
            season=season,
            status=HeadToHeadSeasonPlayer.STATUS_ACTIVE,
        ).update(
            status=HeadToHeadSeasonPlayer.STATUS_WITHDRAWN,
            updated_at=timezone.now(),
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