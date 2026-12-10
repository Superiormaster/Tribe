from decimal import Decimal

from django.db import transaction
from django.utils import timezone

from challenges.models import (
    ChallengeEntry,
    ChallengeStats,
    HeadToHeadMatch,
    HeadToHeadRound,
)

from wallets.tribe_coins.models import (
    TribeCoinTransaction,
)

from wallets.tribe_coins.services import (
    TribeCoinService,
)

from .scoring import HeadToHeadScoring
from .solo_rules import HeadToHeadSoloRules


ZERO = Decimal("0")
MIN_ROUNDS_FOR_TIMEOUT_RESULT = 2

def is_practice_match(match):
    return (
        (match.metadata or {}).get("practice_mode")
        is True
    )

def _complete_challenge(*, match, now=None):
    """
    Mark the challenge associated with a settled public
    Head-to-Head match as completed.

    Do not use this for Season fixture settlement.
    """
    if now is None:
        now = timezone.now()

    challenge = match.challenge

    if challenge.status != challenge.STATUS_COMPLETED:
        challenge.status = challenge.STATUS_COMPLETED

        challenge.save(
            update_fields=[
                "status",
                "updated_at",
            ]
        )

    return challenge

def _get_completed_rounds(*, match):
    """
    Return completed rounds in chronological order.

    Incomplete and nonexistent rounds are never treated
    as completed rounds.
    """

    return list(
        match.rounds
        .filter(
            status=HeadToHeadRound.STATUS_COMPLETED,
        )
        .order_by("round_number")
    )


def _get_round_statistics(
    *,
    match,
    completed_rounds,
):
    """
    Count round wins and draws from completed rounds only.

    Round winners are determined by the existing
    HeadToHeadScoring service.
    """

    player_one_wins = 0
    player_two_wins = 0
    draws = 0

    for round_obj in completed_rounds:
        winner = round_obj.winner

        if winner is None:
            draws += 1

        elif winner.id == match.player_one_id:
            player_one_wins += 1

        elif winner.id == match.player_two_id:
            player_two_wins += 1

        else:
            raise ValueError(
                f"Round {round_obj.id} has a winner "
                "who is not a match participant."
            )

    return {
        "player_one_round_wins": player_one_wins,
        "player_two_round_wins": player_two_wins,
        "player_one_round_draws": draws,
        "player_two_round_draws": draws,
    }


def _determine_solo_result(
    *,
    match,
    completed_rounds,
    timed_out,
):
    """
    Determine the Solo match outcome using round wins.

    Normal completion:
        All planned rounds must be completed.

    Timeout:
        At least two completed rounds are required
        to determine a timeout winner.

    Aggregate scores never break a tie in round wins.
    """

    stats = _get_round_statistics(
        match=match,
        completed_rounds=completed_rounds,
    )

    common = {
        **stats,
        "player_one_score": match.player_one_score,
        "player_two_score": match.player_two_score,
    }

    if timed_out:
        return HeadToHeadSoloRules.determine_incomplete_result(
            completed_rounds=len(completed_rounds),
            **common,
        )

    if len(completed_rounds) != match.total_rounds:
        raise ValueError(
            "A normally completed Solo match must have "
            "all planned rounds completed."
        )

    return HeadToHeadSoloRules.determine_result(
        **common,
        match_timed_out=False,
    )


# =========================================================
# HEAD-TO-HEAD STATISTICS
# =========================================================

@transaction.atomic
def update_head_to_head_stats(*, match, allow_no_winner=False):
    """
    Update all-time Solo Head-to-Head statistics.
    
    Normal winner:
        Winner receives a win.
        Opponent receives a loss.
    
    Timed-out match without a winner:
        Both players receive a loss when
        allow_no_winner=True.
    
    Draws are not recorded by this function.
    """
    
    match = (
        HeadToHeadMatch.objects
        .select_for_update()
        .get(id=match.id)
    )
    
    if is_practice_match(match):
        raise ValueError(
            "Practice matches cannot update competitive statistics."
        )
    
    if match.status != HeadToHeadMatch.STATUS_COMPLETED:
        raise ValueError(
            "Only completed Head-to-Head matches "
            "can update stats."
        )
    
    if not match.player_one_id or not match.player_two_id:
        raise ValueError(
            "A completed Head-to-Head match must "
            "have two players."
        )
    
    if match.winner_id is None and not allow_no_winner:
        raise ValueError(
            "Winner statistics require a match winner."
        )
    
    now = timezone.now()
    
    stats_one, _ = (
        ChallengeStats.objects
        .select_for_update()
        .get_or_create(
            user_id=match.player_one_id,
            game_type=ChallengeStats.GAME_HEAD_TO_HEAD,
        )
    )
    
    stats_two, _ = (
        ChallengeStats.objects
        .select_for_update()
        .get_or_create(
            user_id=match.player_two_id,
            game_type=ChallengeStats.GAME_HEAD_TO_HEAD,
        )
    )
    
    for stats, user_id, score in (
        (
            stats_one,
            match.player_one_id,
            match.player_one_score,
        ),
        (
            stats_two,
            match.player_two_id,
            match.player_two_score,
        ),
    ):
        stats.total_challenges += 1
        stats.completed_challenges += 1
        stats.total_points += score
    
        if match.winner_id is None:
            # Timed-out match without a winner:
            # both participants receive a loss.
            stats.losses += 1
            stats.current_streak = 0
    
        elif match.winner_id == user_id:
            stats.wins += 1
            stats.total_trbc_won += match.entry_fee * 2
            stats.current_streak += 1
    
            if stats.current_streak > stats.best_streak:
                stats.best_streak = stats.current_streak
    
        else:
            stats.losses += 1
            stats.current_streak = 0
    
        stats.last_challenge_at = now
    
        stats.save(
            update_fields=[
                "total_challenges",
                "completed_challenges",
                "wins",
                "losses",
                "draws",
                "total_points",
                "total_trbc_won",
                "current_streak",
                "best_streak",
                "last_challenge_at",
                "updated_at",
            ]
        )
    
    return stats_one, stats_two


# =========================================================
# FINANCIAL SETTLEMENT
# =========================================================

class HeadToHeadSettlement:
    """
    Financial settlement for public Solo H2H matches.

    This class does not settle Season fixtures.
    """

    @staticmethod
    def _get_active_entries(*, match):
        player_one_entry = (
            ChallengeEntry.objects
            .select_for_update()
            .filter(
                challenge_id=match.challenge_id,
                user_id=match.player_one_id,
                status=ChallengeEntry.STATUS_ACTIVE,
            )
            .first()
        )

        player_two_entry = (
            ChallengeEntry.objects
            .select_for_update()
            .filter(
                challenge_id=match.challenge_id,
                user_id=match.player_two_id,
                status=ChallengeEntry.STATUS_ACTIVE,
            )
            .first()
        )

        if not player_one_entry or not player_two_entry:
            raise ValueError(
                "Both players must have active challenge "
                "entries before financial settlement."
            )

        if (
            player_one_entry.entry_fee
            != player_two_entry.entry_fee
        ):
            raise ValueError(
                "Head-to-Head players must have "
                "the same entry fee."
            )

        return player_one_entry, player_two_entry

    @staticmethod
    def _close_entries(
        *,
        player_one_entry,
        player_two_entry,
        status,
        now,
    ):
        for entry in (
            player_one_entry,
            player_two_entry,
        ):
            entry.status = status
            entry.completed_at = now

            entry.save(
                update_fields=[
                    "status",
                    "completed_at",
                    "updated_at",
                ]
            )

    @staticmethod
    @transaction.atomic
    def settle_match(*, match, winner):
        """
        Award the entire prize pool to the winner.

        This method is idempotent for an already-settled
        match.
        """

        match = (
            HeadToHeadMatch.objects
            .select_for_update()
            .select_related(
                "challenge",
                "player_one",
                "player_two",
            )
            .get(id=match.id)
        )

        if match.settled_at:
            return match

        if is_practice_match(match):
          raise ValueError(
              "Practice matches cannot receive TRBC rewards."
          )
  
        if match.status != HeadToHeadMatch.STATUS_LIVE:
            raise ValueError(
                "Only a live, unsettled match can be settled."
            )

        if not match.player_one_id or not match.player_two_id:
            raise ValueError(
                "Match must have two players."
            )

        if winner.id not in (
            match.player_one_id,
            match.player_two_id,
        ):
            raise ValueError(
                "Winner is not a participant."
            )

        player_one_entry, player_two_entry = (
            HeadToHeadSettlement._get_active_entries(
                match=match,
            )
        )

        pot = (
            player_one_entry.entry_fee
            + player_two_entry.entry_fee
        )

        if pot <= ZERO:
            raise ValueError(
                "Match has no TRBC reward pool."
            )

        now = timezone.now()

        TribeCoinService.credit_earnings(
            user=winner,
            amount=pot,
            source=TribeCoinTransaction.SOURCE_CHALLENGE,
            source_type="solo_head_to_head_win",
            source_id=match.id,
            description=(
                f"Winner reward for {match.challenge.title}"
            ),
            reference=f"SOLO-H2H-WIN-{match.id}",
            metadata={
                "match_id": match.id,
                "challenge_id": match.challenge_id,
                "winner_id": winner.id,
                "pot": str(pot),
                "player_one_id": match.player_one_id,
                "player_two_id": match.player_two_id,
            },
        )

        HeadToHeadSettlement._close_entries(
            player_one_entry=player_one_entry,
            player_two_entry=player_two_entry,
            status=ChallengeEntry.STATUS_COMPLETED,
            now=now,
        )

        challenge = match.challenge
        challenge.prize_pool = max(
            ZERO,
            challenge.prize_pool - pot,
        )

        challenge.save(
            update_fields=[
                "prize_pool",
                "updated_at",
            ]
        )

        match.status = HeadToHeadMatch.STATUS_COMPLETED
        match.winner = winner
        match.settled_at = now
        match.completed_at = now

        match.save(
            update_fields=[
                "status",
                "winner",
                "settled_at",
                "completed_at",
                "updated_at",
            ]
        )
  
        _complete_challenge(
            match=match,
            now=now,
        )

        return match

    @staticmethod
    @transaction.atomic
    def settle_draw(*, match):
        """
        Settle a fully completed three-round draw.

        Each player receives their own entry fee back.
        This is not the waiting-room expiration refund.

        Both refund calls and all database changes run
        inside the same database transaction.
        """

        match = (
            HeadToHeadMatch.objects
            .select_for_update()
            .select_related("challenge")
            .get(id=match.id)
        )

        if match.settled_at:
            return match

        if is_practice_match(match):
            raise ValueError(
                "Practice matches cannot receive TRBC refunds."
            )

        if match.status != HeadToHeadMatch.STATUS_LIVE:
            raise ValueError(
                "Only a live, unsettled match can be settled."
            )

        if not match.player_one_id or not match.player_two_id:
            raise ValueError(
                "Match must have two players."
            )

        rounds = list(
            match.rounds
            .select_for_update()
            .order_by("round_number")
        )

        if (
            len(rounds) != match.total_rounds
            or any(
                round_obj.status
                != HeadToHeadRound.STATUS_COMPLETED
                for round_obj in rounds
            )
        ):
            raise ValueError(
                "A draw refund requires all planned rounds "
                "to be completed."
            )

        player_one_entry, player_two_entry = (
            HeadToHeadSettlement._get_active_entries(
                match=match,
            )
        )

        now = timezone.now()

        for entry in (
            player_one_entry,
            player_two_entry,
        ):
            if entry.entry_fee <= ZERO:
                continue

            if not entry.entry_spend_reference:
                raise ValueError(
                    f"Challenge entry {entry.id} has no "
                    "TRBC spend reference."
                )

            TribeCoinService.refund(
                entry.user,
                entry.entry_fee,
                spend_reference=entry.entry_spend_reference,
                reference=(
                    f"SOLO-H2H-DRAW-REFUND-{match.id}-{entry.id}"
                ),
                source=TribeCoinTransaction.SOURCE_CHALLENGE,
                source_type="solo_head_to_head_draw_refund",
                source_id=entry.id,
                description=(
                    f"Entry-fee refund for drawn match "
                    f"{match.challenge.title}"
                ),
                metadata={
                    "match_id": match.id,
                    "challenge_id": match.challenge_id,
                    "challenge_entry_id": entry.id,
                    "reason": "completed_three_round_draw",
                },
            )

        HeadToHeadSettlement._close_entries(
            player_one_entry=player_one_entry,
            player_two_entry=player_two_entry,
            status=ChallengeEntry.STATUS_COMPLETED,
            now=now,
        )

        challenge = match.challenge
        total_refunded = (
            player_one_entry.entry_fee
            + player_two_entry.entry_fee
        )

        challenge.prize_pool = max(
            ZERO,
            challenge.prize_pool - total_refunded,
        )

        challenge.save(
            update_fields=[
                "prize_pool",
                "updated_at",
            ]
        )

        match.winner = None
        match.status = HeadToHeadMatch.STATUS_COMPLETED
        match.settled_at = now
        match.completed_at = now

        match.save(
            update_fields=[
                "status",
                "winner",
                "settled_at",
                "completed_at",
                "updated_at",
            ]
        )
  
        _complete_challenge(
            match=match,
            now=now,
        )

        return match

    @staticmethod
    @transaction.atomic
    def settle_timeout_without_winner(*, match):
        """
        Close a timed-out Solo match without a winner.

        Rule:
            No winner and no refund when fewer than two
            rounds were completed, or when the completed
            rounds do not establish a winner.

        Both entry fees remain spent. Neither player
        receives the prize.

        This method is for a live match that has timed out.
        It is never used for an unmatched waiting room.
        """

        match = (
            HeadToHeadMatch.objects
            .select_for_update()
            .get(id=match.id)
        )

        if match.settled_at:
            return match

        if is_practice_match(match):
            raise ValueError(
                "Practice matches cannot use competitive settlement."
            )
  
        if match.status != HeadToHeadMatch.STATUS_LIVE:
            raise ValueError(
                "Only a live, unsettled match can be closed."
            )

        now = timezone.now()

        HeadToHeadSettlement._get_active_entries(
            match=match,
        )

        match.winner = None
        match.status = HeadToHeadMatch.STATUS_COMPLETED
        match.settled_at = now
        match.completed_at = now

        match.save(
            update_fields=[
                "status",
                "winner",
                "settled_at",
                "completed_at",
                "updated_at",
            ]
        )

        _complete_challenge(
            match=match,
            now=now,
        )

        # No payout, no refund, and no prize-pool reduction:
        # both entry fees remain in the challenge pool.

        return match


# =========================================================
# ROUND SETTLEMENT
# =========================================================

@transaction.atomic
def settle_round(*, round_id):
    """
    Determine the winner of one active round.
    No financial transactions happen here.
    """

    round_obj = (
        HeadToHeadRound.objects
        .select_for_update()
        .select_related("match")
        .get(id=round_id)
    )

    if round_obj.status == HeadToHeadRound.STATUS_COMPLETED:
        return round_obj

    if round_obj.status != HeadToHeadRound.STATUS_ACTIVE:
        raise ValueError(
            "Round cannot be settled."
        )

    winner = HeadToHeadScoring.determine_round_winner(
        round_obj
    )

    round_obj.winner = winner
    round_obj.status = HeadToHeadRound.STATUS_COMPLETED
    round_obj.completed_at = timezone.now()

    round_obj.save(
        update_fields=[
            "winner",
            "status",
            "completed_at",
            "updated_at",
        ]
    )

    return round_obj


def _sync_match_scores(*, match, completed_rounds):
    """
    Aggregate scores from completed rounds into the match.

    Only completed rounds contribute to final match points.
    """

    match.player_one_score = sum(
        (
            round_obj.player_one_score or ZERO
            for round_obj in completed_rounds
        ),
        ZERO,
    )

    match.player_two_score = sum(
        (
            round_obj.player_two_score or ZERO
            for round_obj in completed_rounds
        ),
        ZERO,
    )

    match.save(
        update_fields=[
            "player_one_score",
            "player_two_score",
            "updated_at",
        ]
    )

    return match

# =========================================================
# FINAL SOLO MATCH SETTLEMENT
# =========================================================

@transaction.atomic
def settle_match(*, match_id, timed_out=False):
    """
    Final settlement for a public Solo H2H match.

    Normal completion:
        All planned rounds must be completed.

    Timeout:
        At least two completed rounds are needed to
        determine a timeout winner.

        A timeout with no winner gives neither player
        a refund or a prize.

    A completed three-round draw refunds each player's
    own entry fee.
    """

    match = (
        HeadToHeadMatch.objects
        .select_for_update()
        .select_related(
            "challenge",
            "player_one",
            "player_two",
        )
        .get(id=match_id)
    )

    if match.settled_at:
        return match

    if is_practice_match(match):
        raise ValueError(
            "Practice matches cannot enter competitive settlement."
        )

    if match.status != HeadToHeadMatch.STATUS_LIVE:
        raise ValueError(
            "Only a live, unsettled Solo match can be settled."
        )

    if not match.player_one_id or not match.player_two_id:
        raise ValueError(
            "Match must have two players."
        )

    rounds = list(
        match.rounds
        .select_for_update()
        .order_by("round_number")
    )

    completed_rounds = [
        round_obj
        for round_obj in rounds
        if round_obj.status == HeadToHeadRound.STATUS_COMPLETED
    ]

    _sync_match_scores(
        match=match,
        completed_rounds=completed_rounds,
    )

    active_rounds = [
        round_obj
        for round_obj in rounds
        if round_obj.status == HeadToHeadRound.STATUS_ACTIVE
    ]

    if active_rounds:
        raise ValueError(
            "Finish the active round before settling the match."
        )

    if not timed_out and len(completed_rounds) != match.total_rounds:
        raise ValueError(
            "All planned rounds must be completed "
            "for normal settlement."
        )

    result = _determine_solo_result(
        match=match,
        completed_rounds=completed_rounds,
        timed_out=timed_out,
    )

    if result["winner"] == "player_one":
        winner = match.player_one

    elif result["winner"] == "player_two":
        winner = match.player_two

    else:
        winner = None

    if winner is not None:
        match = HeadToHeadSettlement.settle_match(
            match=match,
            winner=winner,
        )

        update_head_to_head_stats(match=match)

        return match

    if not timed_out:
        # A completed draw is valid only after every
        # planned round has finished.
        if len(completed_rounds) != match.total_rounds:
            raise ValueError(
                "An incomplete match cannot be settled "
                "as a completed draw."
            )

        match = HeadToHeadSettlement.settle_draw(
            match=match,
        )

        # Winner-only statistics currently cannot represent
        # draws. Do not incorrectly record either player
        # as a winner or loser.
        return match

    # Timeout with no winner:
    # close the match without a refund or prize payout.
    match = HeadToHeadSettlement.settle_timeout_without_winner(
        match=match,
    )
    
    # Both players receive a loss because the timed-out
    # match did not produce a valid winner.
    update_head_to_head_stats(
        match=match,
        allow_no_winner=True,
    )
    
    return match