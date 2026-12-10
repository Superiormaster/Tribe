from datetime import timedelta

from django.db import transaction
from django.utils import timezone

from challenges.models import (
    Challenge,
    HeadToHeadMatch,
)

from challenges.services.entry import enter_challenge


class SoloHeadToHeadService:

    GAME_TITLES = {
        "signal": "Signal",
        "memory": "Memory",
        "shift": "Shift",
    }

    GAME_TYPES = {
        "signal",
        "memory",
        "shift",
    }

    DIFFICULTIES = {
        "easy",
        "medium",
        "hard",
    }

    @staticmethod
    def validate_game_type(game_type):
        if game_type not in SoloHeadToHeadService.GAME_TYPES:
            raise ValueError(
                "Invalid head-to-head game type."
            )

    @staticmethod
    def validate_difficulty(difficulty):
        if difficulty not in SoloHeadToHeadService.DIFFICULTIES:
            raise ValueError(
                "Difficulty must be easy, medium, or hard."
            )

    @staticmethod
    def create_challenge(
        *,
        game_type,
        ends_at,
        difficulty="medium",
    ):
        SoloHeadToHeadService.validate_game_type(
            game_type
        )

        SoloHeadToHeadService.validate_difficulty(
            difficulty
        )

        now = timezone.now()

        title = SoloHeadToHeadService.GAME_TITLES[game_type]

        if ends_at <= now:
            raise ValueError(
                "Challenge end time must be in the future."
            )

        return Challenge.objects.create(
            title=title,
            slug=SoloHeadToHeadService.generate_challenge_slug(
                game_type=game_type,
            ),
            description=f"Public one-on-one {title} challenge.",
            challenge_type=Challenge.TYPE_HEAD_TO_HEAD,
            difficulty=difficulty,
            status=Challenge.STATUS_LIVE,
            entry_fee=0,
            prize_pool=0,
            min_participants=1,
            max_participants=None,
            starts_at=now,
            ends_at=ends_at,
            content_config={
                "game_type": game_type,
            },
        )
    
    @staticmethod
    def generate_challenge_slug(*, game_type):
        import uuid
    
        return f"head-to-head-{game_type}-{uuid.uuid4().hex[:12]}"

    @staticmethod
    @transaction.atomic
    def start_match(*, match_id):
        from challenges.services.head_to_head.engine import (
            HeadToHeadEngine,
        )
    
        match = (
            HeadToHeadMatch.objects
            .select_for_update()
            .select_related("challenge")
            .get(id=match_id)
        )
    
        game_type = (
            match.challenge.content_config or {}
        ).get("game_type")
    
        SoloHeadToHeadService.validate_game_type(
            game_type
        )
    
        return HeadToHeadEngine.start_match(
            match_id=match.id,
            round_type=game_type,
        )

    @staticmethod
    @transaction.atomic
    def create_waiting_room(
        *,
        user,
        challenge,
        entry_fee,
        scheduled_at,
        expires_at,
        duration_seconds,
    ):
        from challenges.services.head_to_head.matchmaking import (
            HeadToHeadMatchmaking,
        )
    
        if challenge.challenge_type != Challenge.TYPE_HEAD_TO_HEAD:
            raise ValueError(
                "This is not a head-to-head challenge."
            )
    
        game_type = (
            challenge.content_config or {}
        ).get("game_type")
    
        SoloHeadToHeadService.validate_game_type(game_type)
    
        if entry_fee <= 0:
            raise ValueError(
                "Entry fee must be greater than zero."
            )
    
        if scheduled_at >= expires_at:
            raise ValueError(
                "Room expiration must be after its scheduled time."
            )
    
        if duration_seconds not in {180, 300}:
            raise ValueError(
                "Duration must be 3 or 5 minutes."
            )
    
        now = timezone.now()
    
        if scheduled_at < now - timedelta(seconds=5):
            raise ValueError(
                "Room scheduled time cannot be in the past."
            )
    
        if expires_at <= now:
            raise ValueError(
                "Room expiration must be in the future."
            )
    
        # The challenge and waiting room must share
        # the same expiration timestamp.
        if challenge.ends_at != expires_at:
            raise ValueError(
                "Challenge end time must equal "
                "the waiting-room expiration time."
            )
    
        existing_room = (
            HeadToHeadMatchmaking.get_existing_waiting_room(
                challenge=challenge,
                user=user,
            )
        )
    
        if existing_room:
            raise ValueError(
                "You already have a waiting room "
                "for this challenge."
            )
    
        entry = enter_challenge(
            user=user,
            challenge_id=challenge.id,
            entry_fee=entry_fee,
        )
    
        match = HeadToHeadMatchmaking.create_room(
            challenge=challenge,
            player_one=user,
            player_one_entry=entry,
            entry_fee=entry_fee,
            scheduled_at=scheduled_at,
            expires_at=expires_at,
            duration_seconds=duration_seconds,
        )
    
        return challenge, entry, match