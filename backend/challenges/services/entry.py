from django.db import transaction
from django.utils import timezone

from challenges.models import (
    Challenge,
    ChallengeEntry,
    ChallengeStats,
)
from wallets.tribe_coins.models import (
    TribeCoinTransaction,
)
from wallets.tribe_coins.services import (
    TribeCoinService,
)


@transaction.atomic
def enter_challenge(
    *,
    user,
    challenge_id,
    entry_fee=None,
):
    challenge = (
        Challenge.objects
        .select_for_update()
        .get(id=challenge_id)
    )

    now = timezone.now()

    if challenge.status not in [
        Challenge.STATUS_UPCOMING,
        Challenge.STATUS_LIVE,
    ]:
        raise ValueError(
            "This challenge is not available for entry."
        )

    if (
        challenge.ends_at
        and now >= challenge.ends_at
    ):
        raise ValueError(
            "This challenge has already ended."
        )

    if entry_fee is None:
        entry_fee = challenge.entry_fee

    # Free challenges are allowed.
    # Negative entry fees are never allowed.
    if entry_fee < 0:
        raise ValueError(
            "Entry fee cannot be negative."
        )

    existing_entry = (
        ChallengeEntry.objects
        .select_for_update()
        .filter(
            challenge=challenge,
            user=user,
        )
        .first()
    )

    if existing_entry:
        if (
            existing_entry.status
            == ChallengeEntry.STATUS_WITHDRAWN
        ):
            existing_entry.status = (
                ChallengeEntry.STATUS_ACTIVE
            )
            existing_entry.entry_fee = entry_fee
            existing_entry.completed_at = None
            existing_entry.entry_spend_reference = ""

            existing_entry.save(
                update_fields=[
                    "status",
                    "entry_fee",
                    "completed_at",
                    "entry_spend_reference",
                    "updated_at",
                ]
            )

            entry = existing_entry

        else:
            raise ValueError(
                "You have already entered this challenge."
            )

    else:
        participant_count = (
            ChallengeEntry.objects
            .filter(
                challenge=challenge,
                status=ChallengeEntry.STATUS_ACTIVE,
            )
            .count()
        )

        if (
            challenge.max_participants
            and participant_count
            >= challenge.max_participants
        ):
            raise ValueError(
                "This challenge is already full."
            )

        entry = ChallengeEntry.objects.create(
            challenge=challenge,
            user=user,
            entry_fee=entry_fee,
            status=ChallengeEntry.STATUS_ACTIVE,
        )

    # Only charge users when the challenge has an entry fee.
    if entry_fee > 0:

        spend_transactions = TribeCoinService.spend(
            user=user,
            amount=entry_fee,
            source=TribeCoinTransaction.SOURCE_CHALLENGE,
            source_type="challenge_entry",
            source_id=entry.id,
            description=(
                f"Entry fee for {challenge.title}"
            ),
            metadata={
                "challenge_id": challenge.id,
                "challenge_type": challenge.challenge_type,
                "challenge_entry_id": entry.id,
                "entry_fee": str(entry_fee),
            },
        )

        stats, _ = (
            ChallengeStats.objects
            .select_for_update()
            .get_or_create(
                user=user,
                game_type=challenge.challenge_type,
            )
        )

        stats.total_trbc_spent += entry_fee

        stats.save(
            update_fields=[
                "total_trbc_spent",
                "updated_at",
            ]
        )

        spend_reference = (
            spend_transactions[0]
            .reference.rsplit("_", 1)[0]
        )

        entry.entry_spend_reference = spend_reference

        entry.save(
            update_fields=[
                "entry_spend_reference",
                "updated_at",
            ]
        )

        # Update the prize pool only for paid entries.
        challenge.entry_fee = entry_fee
        challenge.prize_pool += entry_fee

        challenge.save(
            update_fields=[
                "prize_pool",
                "entry_fee",
                "updated_at",
            ]
        )

    return entry


@transaction.atomic
def withdraw_from_challenge(*, user, challenge_id):
    challenge = (
        Challenge.objects
        .select_for_update()
        .get(id=challenge_id)
    )

    now = timezone.now()

    if challenge.status != Challenge.STATUS_UPCOMING:
        raise ValueError(
            "You can only withdraw before the challenge starts."
        )

    if now >= challenge.starts_at:
        raise ValueError(
            "This challenge has already started."
        )

    if now >= challenge.ends_at:
        raise ValueError(
            "This challenge has already ended."
        )

    try:
        entry = (
            ChallengeEntry.objects
            .select_for_update()
            .get(
                challenge=challenge,
                user=user,
                status=ChallengeEntry.STATUS_ACTIVE,
            )
        )
    except ChallengeEntry.DoesNotExist:
        raise ValueError(
            "You do not have an active entry in this challenge."
        )

    if entry.entry_fee > 0:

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
                f"CHALLENGE-WITHDRAW-{challenge.id}-{entry.id}"
            ),
            source=(
                TribeCoinTransaction.SOURCE_CHALLENGE
            ),
            source_type="challenge_refund",
            source_id=entry.id,
            description=(
                f"Refund after withdrawing from "
                f"{challenge.title}"
            ),
            metadata={
                "challenge_id": challenge.id,
                "challenge_entry_id": entry.id,
                "reason": "voluntary_withdrawal",
            },
        )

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

    challenge.prize_pool -= entry.entry_fee

    if challenge.prize_pool < 0:
        challenge.prize_pool = 0

    challenge.save(
        update_fields=[
            "prize_pool",
            "updated_at",
        ]
    )

    return entry