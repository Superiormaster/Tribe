from django.db import transaction
from django.utils import timezone

from challenges.models import (
    ChallengeEntry,
    HeadToHeadMatch,
)

from wallets.tribe_coins.models import (
    TribeCoinTransaction,
)

from wallets.tribe_coins.services import (
    TribeCoinService,
)


class SoloHeadToHeadSettlement:

    @staticmethod
    @transaction.atomic
    def refund_unmatched_match(
        *,
        match_id,
        reason,
    ):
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

        # Already processed.
        if match.status != HeadToHeadMatch.STATUS_WAITING:
            return match

        # Someone joined. This is no longer an unmatched room.
        if match.player_two_id is not None:
            return match

        entry = match.player_one_entry

        now = timezone.now()

        # -------------------------------------------------
        # NO ENTRY
        # -------------------------------------------------

        if entry is None:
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

        # -------------------------------------------------
        # REFUND PLAYER ONE
        # -------------------------------------------------

        if (
            entry.entry_fee > 0
            and entry.status == ChallengeEntry.STATUS_ACTIVE
        ):
            if not entry.entry_spend_reference:
                raise ValueError(
                    f"Challenge entry {entry.id} has no "
                    "TRBC spend reference."
                )

            TribeCoinService.refund(
                entry.user,
                entry.entry_fee,
                spend_reference=(
                    entry.entry_spend_reference
                ),
                reference=(
                    f"SOLO-H2H-REFUND-"
                    f"{match.id}-"
                    f"{entry.id}"
                ),
                source=(
                    TribeCoinTransaction.SOURCE_CHALLENGE
                ),
                source_type="solo_head_to_head_refund",
                source_id=entry.id,
                description=(
                    f"Refund for {match.challenge.title}"
                ),
                metadata={
                    "challenge_id": match.challenge_id,
                    "match_id": match.id,
                    "challenge_entry_id": entry.id,
                    "reason": reason,
                },
            )

            match.challenge.prize_pool -= (
                entry.entry_fee
            )

            if match.challenge.prize_pool < 0:
                match.challenge.prize_pool = 0

            match.challenge.save(
                update_fields=[
                    "prize_pool",
                    "updated_at",
                ]
            )

        # -------------------------------------------------
        # CLOSE ENTRY
        # -------------------------------------------------

        if entry.status == ChallengeEntry.STATUS_ACTIVE:
            entry.status = (
                ChallengeEntry.STATUS_WITHDRAWN
            )
            entry.completed_at = now

            entry.save(
                update_fields=[
                    "status",
                    "completed_at",
                    "updated_at",
                ]
            )

        # -------------------------------------------------
        # EXPIRE MATCH
        # -------------------------------------------------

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