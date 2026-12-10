from django.db import transaction
from django.db.models import F
from django.utils import timezone

from users.models import User, ReputationEvent
from datetime import timedelta
from decimal import Decimal

REPUTATION_VALUES = {
    "post_created": 10,
    "like_received": 2,
    "comment_received": 5,
    "repost_received": 8,
    "share_received": 8,
    "qualified_view": 1,
    "star_received": 8,
    "community_created": 10,
    "referral": 7,
    "challenge": 5,
}


REPUTATION_PENALTIES = {
    "spam_penalty": -50,
    "abuse_penalty": -100,
    "fake_engagement": -250,
    "fraud_penalty": -1000,
}

REPUTATION_LEVELS = [
    (25000, "legend", "Legend"),
    (10000, "tribe_leader", "Tribe Leader"),
    (5000, "influencer", "Influencer"),
    (2000, "rising_voice", "Rising Voice"),
    (500, "contributor", "Contributor"),
    (0, "new_member", "New Member"),
]

def get_reputation_level(score):
    """
    Return the reputation level for a given score.
    """

    score = max(score or 0, 0)

    for minimum_score, key, name in REPUTATION_LEVELS:
        if score >= minimum_score:
            return {
                "key": key,
                "name": name,
                "minimum_score": minimum_score,
            }

    return {
        "key": "new_member",
        "name": "New Member",
        "minimum_score": 0,
    }


def get_next_reputation_level(score):
    """
    Return information about the next reputation level.
    """

    score = max(score or 0, 0)

    levels = sorted(
        REPUTATION_LEVELS,
        key=lambda item: item[0]
    )

    for minimum_score, key, name in levels:
        if score < minimum_score:
            return {
                "key": key,
                "name": name,
                "minimum_score": minimum_score,
                "points_remaining": minimum_score - score,
            }

    return None

class ReputationService:

    @staticmethod
    def get_points(event_type):
        """
        Get the configured reputation value for an event.
        """

        if event_type in REPUTATION_VALUES:
            return REPUTATION_VALUES[event_type]

        if event_type in REPUTATION_PENALTIES:
            return REPUTATION_PENALTIES[event_type]

        raise ValueError(
            f"Unknown reputation event type: {event_type}"
        )

    @staticmethod
    def can_award(
        user,
        event_type,
        actor=None,
        post_id=None,
    ):
        """
        Basic protection against invalid reputation events.

        This is intentionally conservative. More advanced
        anti-fraud rules can be added later.
        """

        if not user:
            return False

        if not user.is_active:
            return False

        if user.is_deactivated:
            return False

        # A user should not receive reputation from their own
        # interaction.
        if actor and actor.id == user.id:
            return False

        return True

    @staticmethod
    def qualified_view_already_awarded(
        user,
        actor,
        post_id,
    ):
        recent_limit = (
            timezone.now()
            - timedelta(hours=24)
        )
    
        return ReputationEvent.objects.filter(
            user=user,
            event_type="qualified_view",
            actor_id=actor.id,
            post_id=post_id,
            created_at__gte=recent_limit,
        ).exists()

    @staticmethod
    def event_already_exists(
        user,
        event_type,
        actor=None,
        post_id=None,
    ):
        """
        Prevent the same user from repeatedly generating the
        same reputation event for the same object.

        Example:

        User A shares User B's post.

        User A should not be able to trigger the same
        reputation event repeatedly.
        """

        queryset = ReputationEvent.objects.filter(
            user=user,
            event_type=event_type,
        )

        if post_id is not None:
            queryset = queryset.filter(
                post_id=post_id
            )

        if actor is not None:
            queryset = queryset.filter(
                actor_id=actor.id
            )

        return queryset.exists()

    @staticmethod
    @transaction.atomic
    def award(
        user,
        event_type,
        actor=None,
        post_id=None,
        points=None,
        metadata=None,
        prevent_duplicate=True,
    ):
        """
        Award reputation to a user.

        Returns:
            ReputationEvent instance
            None if the event was rejected
        """

        if not ReputationService.can_award(
            user=user,
            event_type=event_type,
            actor=actor,
            post_id=post_id,
        ):
            return None

        if prevent_duplicate:
            if ReputationService.event_already_exists(
                user=user,
                event_type=event_type,
                actor=actor,
                post_id=post_id,
            ):
                return None

        if points is None:
            points = ReputationService.get_points(
                event_type
            )
  
        points = Decimal(str(points))

        metadata = metadata or {}

        # Create the audit record first.
        event = ReputationEvent.objects.create(
            user=user,
            event_type=event_type,
            points=points,
            post_id=post_id,
            actor_id=actor.id if actor else None,
            metadata=metadata,
        )

        # Atomically update the user's reputation.
        User.objects.filter(
            id=user.id
        ).update(
            reputation_score=F("reputation_score") + points,
            reputation_updated_at=timezone.now(),
        )

        return event

    @staticmethod
    @transaction.atomic
    def penalize(
        user,
        event_type,
        points=None,
        actor=None,
        post_id=None,
        metadata=None,
    ):
        """
        Apply a negative reputation event.
        """

        if points is None:
            points = ReputationService.get_points(
                event_type
            )

        # Penalties must be negative.
        points = -abs(points)

        return ReputationService.award(
            user=user,
            event_type=event_type,
            actor=actor,
            post_id=post_id,
            points=points,
            metadata=metadata,
            prevent_duplicate=False,
        )

    @staticmethod
    def get_reputation(user):
        """
        Return complete reputation information for a user.
        """

        score = max(
            user.reputation_score or 0,
            0
        )

        level = get_reputation_level(score)
        next_level = get_next_reputation_level(score)

        return {
            "score": score,
            "level": level["key"],
            "level_name": level["name"],
            "next_level": (
                next_level["key"]
                if next_level
                else None
            ),
            "next_level_name": (
                next_level["name"]
                if next_level
                else None
            ),
            "points_to_next_level": (
                next_level["points_remaining"]
                if next_level
                else 0
            ),
        }