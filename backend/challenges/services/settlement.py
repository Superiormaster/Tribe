from decimal import Decimal

from django.db import transaction
from django.utils import timezone
from decimal import Decimal

from challenges.models import (
    Challenge,
    ChallengeEntry,
    ChallengeAnswer,
    ChallengeQuestion,
    ChallengeResult,
    ChallengeReward,
    ChallengeStats,
    HeadToHeadMatch,
    FootballPredictionAnswer,
)
from challenges.services.reputation import (
    award_challenge_reputation,
)
from wallets.services.tribe_coins import (
    credit_tribe_coin_earnings,
)
from wallets.tribe_coins.models import (
    TribeCoinTransaction,
)
from wallets.tribe_coins.services import (
    TribeCoinService,
)


ZERO = Decimal("0")
ONE_HUNDRED = Decimal("100")
FOOTBALL_REPUTATION_SELECTIONS = {
    "result",
    "exact_score",
    "total_goals",
    "both_teams_score",
}

@transaction.atomic
def update_head_to_head_stats(
    *,
    match,
):
    """
    Update all-time Head-to-Head statistics.

    A completed H2H match counts once for each participant.

    TRBC spending is recorded when the challenge entry
    is paid, not when the match finishes.

    Winner:
        - +1 win
        - challenge points
        - TRBC won from the match pot
        - winning streak +1

    Loser:
        - +1 loss
        - challenge points
        - winning streak reset

    Draw:
        - +1 draw
        - winning streak reset
    """

    if match.status != HeadToHeadMatch.STATUS_COMPLETED:
        raise ValueError(
            "Only completed Head-to-Head matches can update stats."
        )

    if not match.player_one_id or not match.player_two_id:
        raise ValueError(
            "A completed Head-to-Head match must have two players."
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

        stats.total_points += (
            score or ZERO
        )

        if match.winner_id is None:
            stats.draws += 1
            stats.current_streak = 0

        elif match.winner_id == user_id:
            stats.wins += 1

            stats.total_trbc_won += (
                match.entry_fee * 2
            )

            stats.current_streak += 1

            if (
                stats.current_streak
                > stats.best_streak
            ):
                stats.best_streak = (
                    stats.current_streak
                )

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

@transaction.atomic
def update_challenge_stats(
    *,
    challenge,
    entry,
    result=None,
):
    """
    Update a user's general/all-time challenge statistics.

    Statistics are grouped by game type:

        football
        quiz

    Season-specific statistics are NOT handled here.
    """

    if challenge.challenge_type == Challenge.TYPE_FOOTBALL:
        game_type = ChallengeStats.GAME_FOOTBALL

    elif challenge.challenge_type in (
        Challenge.TYPE_TRIVIA,
        Challenge.TYPE_NEWS,
        Challenge.TYPE_ENTERTAINMENT,
        Challenge.TYPE_TECH,
        Challenge.TYPE_FINANCE,
        Challenge.TYPE_GENERAL,
    ):
        game_type = ChallengeStats.GAME_QUIZ

    else:
        return None

    stats, _ = (
        ChallengeStats.objects
        .select_for_update()
        .get_or_create(
            user=entry.user,
            game_type=game_type,
        )
    )

    stats.total_challenges += 1
    stats.completed_challenges += 1
    stats.total_points += entry.score
    stats.total_trbc_won += entry.prize_amount

    if challenge.challenge_type in (
        Challenge.TYPE_FOOTBALL,
        Challenge.TYPE_TRIVIA,
        Challenge.TYPE_NEWS,
        Challenge.TYPE_ENTERTAINMENT,
        Challenge.TYPE_TECH,
        Challenge.TYPE_FINANCE,
        Challenge.TYPE_GENERAL,
    ):
    
        is_winner = (
            result is not None
            and result.result == ChallengeResult.RESULT_WIN
        )
    
    else:
    
        is_winner = entry.rank == 1
    
    if is_winner:
    
        stats.wins += 1
        stats.current_streak += 1
    
        if stats.current_streak > stats.best_streak:
            stats.best_streak = stats.current_streak
    
    else:
    
        stats.losses += 1
        stats.current_streak = 0

    stats.last_challenge_at = timezone.now()

    stats.save(
        update_fields=[
            "total_challenges",
            "completed_challenges",
            "wins",
            "losses",
            "total_points",
            "total_trbc_won",
            "current_streak",
            "best_streak",
            "last_challenge_at",
            "updated_at",
        ]
    )

    return stats

@transaction.atomic
def settle_completed_challenge(
    *,
    challenge_id,
    award_reputation=False,
    distribute_prizes=True,
):
    """
    Final settlement after challenge-specific scoring is complete.

    Responsibilities:
    - Minimum participant validation.
    - Refunds when minimum participants are not met.
    - Ranking.
    - ChallengeResult creation.
    - Optional shared prize-pool distribution.
    - ChallengeReward creation for shared prizes.
    - Optional reputation.
    - Statistics.
    - Final challenge status.

    distribute_prizes=True:
        Preserve the existing shared prize-pool behavior.

    distribute_prizes=False:
        Do not distribute the shared prize pool.
        Challenge-specific services can manage their own rewards.
    """

    challenge = (
        Challenge.objects
        .select_for_update()
        .get(id=challenge_id)
    )

    if challenge.status == Challenge.STATUS_COMPLETED:
        return challenge

    if challenge.status == Challenge.STATUS_CANCELLED:
        raise ValueError(
            "Cancelled challenges cannot be settled."
        )

    entries = list(
        ChallengeEntry.objects
        .select_for_update()
        .filter(
            challenge=challenge,
            status=ChallengeEntry.STATUS_ACTIVE,
        )
        .order_by(
            "-score",
            "joined_at",
            "id",
        )
    )

    participant_count = len(entries)

    if participant_count == 0:
        challenge.status = Challenge.STATUS_COMPLETED

        challenge.save(
            update_fields=[
                "status",
                "updated_at",
            ]
        )

        return challenge

    # Preserve the existing minimum-participant behavior.
    if participant_count < challenge.min_participants:
        return refund_challenge(challenge)

    # Assign competition rankings.
    current_rank = 0
    previous_score = None
    completed_at = timezone.now()

    for index, entry in enumerate(entries, start=1):
        if (
            previous_score is None
            or entry.score != previous_score
        ):
            current_rank = index

        entry.rank = current_rank
        entry.status = ChallengeEntry.STATUS_COMPLETED
        entry.completed_at = completed_at

        entry.save(
            update_fields=[
                "rank",
                "status",
                "completed_at",
                "updated_at",
            ]
        )

        previous_score = entry.score

    prize_rules = (
        list(challenge.prize_rules.all())
        if distribute_prizes
        else []
    )

    for entry in entries:
        prize_amount = ZERO

        # Shared prize-pool distribution is optional.
        if distribute_prizes:
            prize_percentage = get_prize_percentage(
                entry.rank,
                prize_rules,
            )

            prize_amount = (
                challenge.prize_pool
                * prize_percentage
            ).quantize(
                Decimal("0.00000001")
            )

        if challenge.challenge_type == Challenge.TYPE_FOOTBALL:

            answers = list(
                FootballPredictionAnswer.objects.filter(
                    entry=entry,
                    prediction__challenge=challenge,
                ).values_list("metadata", flat=True)
            )
        
            all_selections_correct = (
                bool(answers)
                and all(
                    (metadata or {})
                    .get("evaluation", {})
                    .get("all_correct") is True
                    for metadata in answers
                )
            )
        
            result_type = (
                ChallengeResult.RESULT_WIN
                if all_selections_correct
                else ChallengeResult.RESULT_LOSS
            )
        
        elif challenge.challenge_type in (
            Challenge.TYPE_TRIVIA,
            Challenge.TYPE_NEWS,
            Challenge.TYPE_ENTERTAINMENT,
            Challenge.TYPE_TECH,
            Challenge.TYPE_FINANCE,
            Challenge.TYPE_GENERAL,
        ):
        
            total_questions = ChallengeQuestion.objects.filter(
                challenge=challenge,
            ).count()
        
            answered_questions = ChallengeAnswer.objects.filter(
                entry=entry,
            )
        
            answered_count = answered_questions.count()
        
            incorrect_exists = answered_questions.filter(
                is_correct=False,
            ).exists()
        
            all_answers_correct = (
                total_questions > 0
                and answered_count == total_questions
                and not incorrect_exists
            )
        
            result_type = (
                ChallengeResult.RESULT_WIN
                if all_answers_correct
                else ChallengeResult.RESULT_LOSS
            )
        
        else:
        
            result_type = (
                ChallengeResult.RESULT_WIN
                if prize_amount > ZERO
                else ChallengeResult.RESULT_LOSS
            )

        result = ChallengeResult.objects.create(
            entry=entry,
            result=result_type,
            score=entry.score,
            rank=entry.rank,
            prize_amount=prize_amount,
            reputation_points=0,
        )

        # Preserve existing prize_amount behavior for
        # shared settlements. Football-specific rewards
        # are handled separately.
        entry.prize_amount = prize_amount

        entry.save(
            update_fields=[
                "prize_amount",
                "updated_at",
            ]
        )

        # Only the shared settlement distributes prizes
        # when distribute_prizes=True.
        if distribute_prizes and prize_amount > ZERO:
            reward = credit_tribe_coin_earnings(
                user=entry.user,
                amount=prize_amount,
                source=TribeCoinTransaction.SOURCE_CHALLENGE,
                source_type="challenge_prize",
                source_id=result.id,
                description=f"Prize from {challenge.title}",
                reference=f"CHALLENGE-EARNINGS-{result.id}",
                metadata={
                    "challenge_id": challenge.id,
                    "challenge_result_id": result.id,
                    "rank": entry.rank,
                    "score": str(entry.score),
                },
            )

            transaction_record = reward["transaction"]

            ChallengeReward.objects.create(
                result=result,
                user=entry.user,
                amount=prize_amount,
                reward_type=ChallengeReward.REWARD_PRIZE,
                transaction=transaction_record,
                reference=transaction_record.reference,
                processed_at=timezone.now(),
            )

        if award_reputation:
            reputation_points = calculate_reputation_points(
                result=result,
                challenge=challenge,
                entry=entry,
            )
        
            result.reputation_points = reputation_points
        
            result.save(
                update_fields=[
                    "reputation_points",
                    "updated_at",
                ]
            )
        
            if reputation_points > 0:
                award_challenge_reputation(
                    user=entry.user,
                    points=reputation_points,
                    challenge=challenge,
                    result=result.result,
                    rank=entry.rank,
                    score=entry.score,
                )

        update_challenge_stats(
            challenge=challenge,
            entry=entry,
            result=result,
        )

    challenge.status = Challenge.STATUS_COMPLETED

    challenge.save(
        update_fields=[
            "status",
            "updated_at",
        ]
    )

    return challenge


def get_prize_percentage(
    rank,
    prize_rules,
):
    """
    Return the prize percentage as a Decimal fraction.

    Example:
        100% -> Decimal("1")
        50%  -> Decimal("0.5")
    """

    for rule in prize_rules:
        if (
            rule.rank_from
            <= rank
            <= rule.rank_to
        ):
            return (
                Decimal(rule.percentage)
                / ONE_HUNDRED
            )

    return ZERO


def calculate_reputation_points(*, result, challenge, entry):
    ZERO = Decimal("0.00")
    POINTS_PER_CORRECT_SELECTION = Decimal("0.25")

    # Refunds never earn reputation.
    if result.result == ChallengeResult.RESULT_REFUND:
        return ZERO

    # --------------------------------------------------
    # GENERATED SOLO QUIZZES
    # --------------------------------------------------

    challenge_metadata = challenge.metadata or {}

    if (
        challenge.challenge_type in {
            Challenge.TYPE_TRIVIA,
            Challenge.TYPE_NEWS,
            Challenge.TYPE_ENTERTAINMENT,
            Challenge.TYPE_TECH,
            Challenge.TYPE_FINANCE,
            Challenge.TYPE_GENERAL,
        }
        and challenge_metadata.get("solo") is True
        and challenge_metadata.get("generated") is True
    ):
        correct_answers = ChallengeAnswer.objects.filter(
            entry=entry,
            is_correct=True,
        ).count()

        return (
            Decimal(correct_answers)
            * POINTS_PER_CORRECT_SELECTION
        )

    # --------------------------------------------------
    # FOOTBALL PREDICTIONS
    # --------------------------------------------------

    if challenge.challenge_type == Challenge.TYPE_FOOTBALL:

        # Only free participation earns football RP.
        # Missing participation_mode defaults to free,
        # matching the existing football service.
        participation_mode = (
            (entry.metadata or {}).get(
                "participation_mode",
                "free",
            )
        )

        if participation_mode != "free":
            return ZERO

        correct_selections = 0

        answers = FootballPredictionAnswer.objects.filter(
            entry=entry,
            prediction__challenge=challenge,
        ).only("metadata")

        for answer in answers:
            answer_metadata = answer.metadata or {}

            evaluation = (
                answer_metadata.get("evaluation") or {}
            )

            correct_selections += sum(
                evaluation.get(selection_type) is True
                for selection_type in FOOTBALL_REPUTATION_SELECTIONS
            )

        return (
            Decimal(correct_selections)
            * POINTS_PER_CORRECT_SELECTION
        )

    # Preserve existing rules for other challenge types.
    if result.result == ChallengeResult.RESULT_WIN:
        if result.rank == 1:
            return 10

        if result.rank <= 3:
            return 5

        return 2

    return 1


@transaction.atomic
def refund_challenge(challenge):
    """
    Refund all active participants because the challenge
    failed its minimum participant requirement.
    """

    challenge = (
        Challenge.objects
        .select_for_update()
        .get(id=challenge.id)
    )

    entries = list(
        ChallengeEntry.objects
        .select_for_update()
        .filter(
            challenge=challenge,
            status=ChallengeEntry.STATUS_ACTIVE,
        )
    )

    refunded_total = ZERO
    completed_at = timezone.now()

    for entry in entries:

        if entry.entry_fee > ZERO:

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
                    f"CHALLENGE-REFUND-"
                    f"{challenge.id}-"
                    f"{entry.id}"
                ),
                source=(
                    TribeCoinTransaction.SOURCE_CHALLENGE
                ),
                source_type="challenge_refund",
                source_id=entry.id,
                description=(
                    f"Refund for {challenge.title}"
                ),
                metadata={
                    "challenge_id": challenge.id,
                    "challenge_entry_id": entry.id,
                    "reason": (
                        "minimum_participants_not_met"
                    ),
                },
            )

            refunded_total += entry.entry_fee

        ChallengeResult.objects.create(
            entry=entry,
            result=ChallengeResult.RESULT_REFUND,
            score=entry.score,
            rank=None,
            prize_amount=entry.entry_fee,
            reputation_points=0,
        )

        entry.status = ChallengeEntry.STATUS_REFUNDED
        entry.completed_at = completed_at

        entry.save(
            update_fields=[
                "status",
                "completed_at",
                "updated_at",
            ]
        )

    # The prize pool was funded by entry fees.
    # Remove refunded fees from the pool.
    challenge.prize_pool = max(
        ZERO,
        challenge.prize_pool - refunded_total,
    )

    challenge.status = Challenge.STATUS_COMPLETED

    challenge.save(
        update_fields=[
            "prize_pool",
            "status",
            "updated_at",
        ]
    )

    return challenge
