from django.db import transaction
from django.utils import timezone

from challenges.models import (
    ChallengeEntry,
    HeadToHeadMatch,
)

from challenges.services.entry import (
    enter_challenge,
)

from notifications.createNotification import (
    create_notification,
)

from .notifications import (
    notify_match_found,
)


class HeadToHeadMatchmaking:

    @staticmethod
    @transaction.atomic
    def create_room(
        *,
        challenge,
        player_one,
        player_one_entry,
        entry_fee,
        scheduled_at,
        expires_at,
        duration_seconds,
    ):
        if challenge is None:
            raise ValueError(
                "Challenge is required."
            )

        if player_one is None:
            raise ValueError(
                "Player one is required."
            )

        if player_one_entry is None:
            raise ValueError(
                "Player one entry is required."
            )

        if entry_fee <= 0:
            raise ValueError(
                "Entry fee must be greater than zero."
            )

        if player_one_entry.user_id != player_one.id:
            raise ValueError(
                "Challenge entry does not belong to player."
            )

        if player_one_entry.challenge_id != challenge.id:
            raise ValueError(
                "Challenge entry does not belong to this challenge."
            )

        if (
            player_one_entry.status
            != ChallengeEntry.STATUS_ACTIVE
        ):
            raise ValueError(
                "Challenge entry is not active."
            )

        if (
            player_one_entry.entry_fee
            != entry_fee
        ):
            raise ValueError(
                "Entry fee does not match the "
                "player's paid entry."
            )

        existing_room = (
            HeadToHeadMatch.objects
            .filter(
                challenge=challenge,
                player_one=player_one,
                status=HeadToHeadMatch.STATUS_WAITING,
            )
            .first()
        )

        if existing_room:
            raise ValueError(
                "You already have a waiting room "
                "for this challenge."
            )

        existing_match = (
            HeadToHeadMatch.objects
            .filter(
                challenge=challenge,
                status__in=[
                    HeadToHeadMatch.STATUS_READY,
                    HeadToHeadMatch.STATUS_LIVE,
                ],
                player_one=player_one,
            )
            .first()
        )

        if not existing_match:
            existing_match = (
                HeadToHeadMatch.objects
                .filter(
                    challenge=challenge,
                    status__in=[
                        HeadToHeadMatch.STATUS_READY,
                        HeadToHeadMatch.STATUS_LIVE,
                    ],
                    player_two=player_one,
                )
                .first()
            )

        if existing_match:
            raise ValueError(
                "You are already in an active "
                "head-to-head match."
            )

        return HeadToHeadMatch.objects.create(
            challenge=challenge,
            player_one=player_one,
            player_one_entry=player_one_entry,
            entry_fee=entry_fee,
            scheduled_at=scheduled_at,
            expires_at=expires_at,
            duration_seconds=duration_seconds,
            mode=HeadToHeadMatch.MODE_INSTANT,
            status=HeadToHeadMatch.STATUS_WAITING,
            total_rounds=3,
            current_round=0,
        )

    @staticmethod
    def get_existing_waiting_room(
        *,
        challenge,
        user,
    ):
        return (
            HeadToHeadMatch.objects
            .filter(
                challenge=challenge,
                player_one=user,
                status=HeadToHeadMatch.STATUS_WAITING,
            )
            .first()
        )

    @staticmethod
    def get_waiting_rooms(*, challenge):
        return (
            HeadToHeadMatch.objects
            .filter(
                challenge=challenge,
                status=HeadToHeadMatch.STATUS_WAITING,
                player_two__isnull=True,
            )
            .select_related(
                "player_one",
                "player_one_entry",
            )
            .order_by(
                "-created_at"
            )
        )

    @staticmethod
    @transaction.atomic
    def join_room(
        *,
        match_id,
        player_two,
    ):
        if player_two is None:
            raise ValueError(
                "Player two is required."
            )

        match = (
            HeadToHeadMatch.objects
            .select_for_update()
            .select_related(
                "challenge",
                "player_one",
                "player_one_entry",
            )
            .get(id=match_id)
        )

        if match.status != HeadToHeadMatch.STATUS_WAITING:
            raise ValueError(
                "This room is no longer available."
            )

        if match.player_two_id:
            raise ValueError(
                "This room already has two players."
            )

        if match.player_one_id == player_two.id:
            raise ValueError(
                "You cannot join your own room."
            )

        if (
            match.expires_at
            and match.expires_at <= timezone.now()
        ):
            from .settlement import (
                SoloHeadToHeadSettlement,
            )

            SoloHeadToHeadSettlement.refund_unmatched_match(
                match_id=match.id,
                reason="join_attempt_after_expiration",
            )

            raise ValueError(
                "This room has expired."
            )

        challenge = match.challenge

        existing_entry = (
            ChallengeEntry.objects
            .select_for_update()
            .filter(
                challenge=challenge,
                user=player_two,
            )
            .exclude(
                status__in=[
                    ChallengeEntry.STATUS_COMPLETED,
                    ChallengeEntry.STATUS_WITHDRAWN,
                    ChallengeEntry.STATUS_DISQUALIFIED,
                    ChallengeEntry.STATUS_REFUNDED,
                ]
            )
            .first()
        )

        if existing_entry:
            raise ValueError(
                "You already have an active entry "
                "for this challenge."
            )

        # The room's entry fee is authoritative.
        player_two_entry = enter_challenge(
            user=player_two,
            challenge_id=challenge.id,
            entry_fee=match.entry_fee,
        )

        # Both players are now assigned.
        match.player_two = player_two
        match.player_two_entry = player_two_entry
        match.status = HeadToHeadMatch.STATUS_READY

        match.save(
            update_fields=[
                "player_two",
                "player_two_entry",
                "status",
                "updated_at",
            ]
        )

        # Start automatically through the existing
        # service and shared HeadToHeadEngine.
        from challenges.services.head_to_head.solo import (
            SoloHeadToHeadService,
        )

        match = SoloHeadToHeadService.start_match(
            match_id=match.id,
        )

        # Send notifications only after the transaction
        # commits successfully.
        match_id = match.id
        player_one = match.player_one

        transaction.on_commit(
            lambda match_id=match_id:
                notify_match_found(
                    HeadToHeadMatch.objects.get(
                        id=match_id
                    )
                )
        )

        transaction.on_commit(
            lambda recipient=player_one, actor=player_two:
                create_notification(
                    type="challenges",
                    recipient=recipient,
                    actors=[actor],
                )
        )

        return match