from django.db import transaction
from django.utils import timezone

from challenges.models import HeadToHeadMatch

from .solo_settlement import (
    SoloHeadToHeadSettlement,
)


class HeadToHeadExpirationService:

    @staticmethod
    @transaction.atomic
    def expire_waiting_match(*, match_id):

        match = (
            HeadToHeadMatch.objects
            .select_for_update()
            .get(id=match_id)
        )

        if match.status != (
            HeadToHeadMatch.STATUS_WAITING
        ):
            return False

        if match.player_two_id is not None:
            return False

        if not match.expires_at:
            return False

        if timezone.now() < match.expires_at:
            return False

        SoloHeadToHeadSettlement.refund_unmatched_match(
            match_id=match.id,
            reason="waiting_room_expired",
        )

        return True

    @staticmethod
    def expire_waiting_matches():
        now = timezone.now()

        match_ids = list(
            HeadToHeadMatch.objects
            .filter(
                status=HeadToHeadMatch.STATUS_WAITING,
                player_two__isnull=True,
                expires_at__isnull=False,
                expires_at__lte=now,
            )
            .values_list(
                "id",
                flat=True,
            )
        )

        expired = 0

        for match_id in match_ids:
            try:
                if (
                    HeadToHeadExpirationService
                    .expire_waiting_match(
                        match_id=match_id
                    )
                ):
                    expired += 1

            except HeadToHeadMatch.DoesNotExist:
                continue

        return expired