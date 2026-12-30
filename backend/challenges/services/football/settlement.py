from decimal import Decimal

from django.db import transaction
from django.utils import timezone

from challenges.models import (
    Challenge,
    ChallengeEntry,
    ChallengeReward,
    ChallengeResult,
    ChallengeStats,
    FootballPrediction,
    FootballPredictionAnswer,
)

from challenges.services.football.service import (
    FootballChallengeService,
)

from challenges.services.settlement import (
    settle_completed_challenge,
)
from wallets.services.tribe_coins import (
    credit_tribe_coin_earnings,
)
from wallets.tribe_coins.models import (
    TribeCoinTransaction,
)

from challenges.services.football.config import (
    calculate_trbc_reward,
    get_effective_multiplier,
)


FOOTBALL_SELECTION_TYPES = {
    "result",
    "exact_score",
    "total_goals",
    "both_teams_score",
}


@transaction.atomic
def settle_football_prediction(*, prediction_id):
    """
    Evaluate one football prediction.

    Points are awarded independently of TRBC eligibility.
    TRBC rewards are handled separately during challenge finalization.
    """

    prediction = (
        FootballPrediction.objects
        .select_for_update(of=("self",))
        .select_related("challenge", "match")
        .get(id=prediction_id)
    )

    # Idempotency: never score the same prediction twice.
    if prediction.result_confirmed:
        return prediction

    match = prediction.match

    if not (
        match.is_finished
        or match.status == match.Status.FINISHED
    ):
        raise ValueError("Match has not finished.")

    if match.home_score is None:
        raise ValueError("Home score is not available.")

    if match.away_score is None:
        raise ValueError("Away score is not available.")

    answers = (
        FootballPredictionAnswer.objects
        .select_for_update()
        .select_related("entry")
        .filter(
            prediction=prediction,
            entry__status=ChallengeEntry.STATUS_ACTIVE,
        )
        .order_by("id")
    )

    for answer in answers:
        entry = answer.entry

        evaluated = (
            FootballChallengeService.evaluate_prediction_answer(
                answer=answer,
                match=match,
            )
        )

        if not evaluated["evaluated"]:
            raise ValueError(
                f"Football answer {answer.id} could not be evaluated."
            )

        points = Decimal(str(evaluated["points"] or 0))

        correct_count = sum(
            evaluated.get(selection_type) is True
            for selection_type in FOOTBALL_SELECTION_TYPES
        )

        # Store the evaluation for auditing and future display.
        answer.result_correct = (
            evaluated.get("result") is True
        )

        answer.exact_score_correct = (
            evaluated.get("exact_score") is True
        )

        answer.points_awarded = points

        metadata = answer.metadata or {}

        metadata["evaluation"] = {
            "result": evaluated.get("result"),
            "exact_score": evaluated.get("exact_score"),
            "total_goals": evaluated.get("total_goals"),
            "both_teams_score": evaluated.get(
                "both_teams_score"
            ),
            "all_correct": bool(evaluated["all_correct"]),
            "evaluated": bool(evaluated["evaluated"]),
            "points": str(points),
            "correct_count": correct_count,
        }

        answer.metadata = metadata

        answer.save(
            update_fields=[
                "result_correct",
                "exact_score_correct",
                "points_awarded",
                "metadata",
                "updated_at",
            ]
        )

        # Points are awarded even for free entries.
        entry.score = (
            Decimal(str(entry.score or 0)) + points
        )

        entry.correct_answers = (
            (entry.correct_answers or 0) + correct_count
        )

        entry.total_answers = (
            (entry.total_answers or 0) + 1
        )

        entry.save(
            update_fields=[
                "score",
                "correct_answers",
                "total_answers",
                "updated_at",
            ]
        )

    # Set this only after every answer has been processed.
    # The transaction rolls back if any answer fails.
    prediction.result_confirmed = True

    prediction.save(
        update_fields=[
            "result_confirmed",
            "updated_at",
        ]
    )

    return prediction


def _get_participation_mode(entry):
    """
    Read the mode recorded for this entry.

    Do not infer TRBC eligibility from entry_fee alone.
    """
    metadata = entry.metadata or {}

    return metadata.get("participation_mode", "free")


def _get_reward_selections(answer):
    """
    Return all valid selection types associated with an answer.

    The combined reward must use every selected prediction type,
    matching the calculation shown during challenge creation.
    """
    metadata = answer.metadata or {}

    selection_types = metadata.get("selection_types") or []

    valid_types = [
        selection_type
        for selection_type in selection_types
        if selection_type in FOOTBALL_SELECTION_TYPES
    ]

    if not valid_types:
        return []

    # Avoid silently calculating a reward using incomplete metadata.
    if len(valid_types) != len(selection_types):
        return []

    if len(valid_types) != len(set(valid_types)):
        return []

    return valid_types


@transaction.atomic
def _credit_football_reward(
    *,
    entry,
    result,
    answer,
    prediction,
):
    """
    Credit a football-specific TRBC reward for a correctly
    predicted answer.
    
    Uses all selected prediction types to calculate the
    combined reward. Wallet credit, reward record, entry/result
    updates, and statistics are committed atomically.
    """
    
    # 1. Free entries cannot earn TRBC rewards.
    if _get_participation_mode(entry) != "trbc":
        return None
    
    # 2. Every selected prediction must be correct.
    evaluation = (
        (answer.metadata or {}).get("evaluation") or {}
    )
    
    if evaluation.get("all_correct") is not True:
        return None
    
    # 3. Retrieve all selected prediction types.
    reward_selections = _get_reward_selections(answer)
    
    if not reward_selections:
        return None
    
    # 4. Lock the entry before checking or crediting a reward.
    locked_entry = (
        ChallengeEntry.objects
        .select_for_update()
        .select_related("user", "challenge")
        .get(id=entry.id)
    )
    
    if _get_participation_mode(locked_entry) != "trbc":
        return None
    
    # 5. Calculate the reward using every selected prediction.
    entry_amount = Decimal(str(locked_entry.entry_fee or 0))
    
    reward_details = calculate_trbc_reward(
        entry_amount=entry_amount,
        selection_type=reward_selections,
    )
    
    reward_amount = reward_details["potential_reward"]
    
    if reward_amount <= 0:
        return None
    
    # 6. Prevent duplicate rewards for this result.
    existing_reward = (
        ChallengeReward.objects
        .select_for_update()
        .filter(
            result=result,
            user=locked_entry.user,
            reward_type=ChallengeReward.REWARD_PRIZE,
            metadata__source="football",
        )
        .first()
    )
    
    if existing_reward:
        return existing_reward
    
    # 7. Store the complete reward calculation for auditing.
    reward_metadata = {
        "source": "football",
        "participation_mode": "trbc",
        "challenge_id": locked_entry.challenge_id,
        "challenge_entry_id": locked_entry.id,
        "challenge_result_id": result.id,
        "football_prediction_id": prediction.id,
        "football_answer_id": answer.id,
        "selection_types": reward_details["selections"],
        "all_correct": True,
        "entry_amount": str(reward_details["entry_amount"]),
        "reward_amount": str(reward_amount),
        "potential_gain": str(reward_details["potential_gain"]),
        "combined_multiplier": str(
            reward_details["combined_multiplier"]
        ),
        "reward_was_capped": reward_details["reward_was_capped"],
        "requires_all_correct": reward_details["requires_all_correct"],
    }
    
    # 8. Credit the user's earned TRBC wallet balance.
    wallet_result = credit_tribe_coin_earnings(
        user=locked_entry.user,
        amount=reward_amount,
        source=TribeCoinTransaction.SOURCE_CHALLENGE,
        source_type="football_challenge_earnings",
        source_id=result.id,
        description=(
            f"Football prediction earnings for "
            f"{locked_entry.challenge.title}"
        ),
        reference=(
            f"FOOTBALL-EARNINGS-{result.id}-"
            f"{locked_entry.id}-{answer.id}"
        ),
        metadata=reward_metadata,
    )
    
    # reward_tribe_coins returns a dictionary containing
    # the created TribeCoinTransaction under "transaction".
    transaction_record = wallet_result["transaction"]
    
    # 9. Create the football reward record.
    reward = ChallengeReward.objects.create(
        result=result,
        user=locked_entry.user,
        amount=reward_amount,
        reward_type=ChallengeReward.REWARD_PRIZE,
        transaction=transaction_record,
        reference=transaction_record.reference,
        processed_at=timezone.now(),
        metadata=reward_metadata,
    )
    
    # 10. Record the reward on the entry and its result.
    locked_entry.prize_amount = reward_amount
    
    locked_entry.save(
        update_fields=[
            "prize_amount",
            "updated_at",
        ]
    )
    
    result.prize_amount = reward_amount
    
    result.save(
        update_fields=[
            "prize_amount",
            "updated_at",
        ]
    )
    
    # 11. Update football TRBC winnings statistics.
    stats, _ = (
        ChallengeStats.objects
        .select_for_update()
        .get_or_create(
            user=locked_entry.user,
            game_type=ChallengeStats.GAME_FOOTBALL,
        )
    )
    
    stats.total_trbc_won += reward_amount
    
    stats.save(
        update_fields=[
            "total_trbc_won",
            "updated_at",
        ]
    )
    
    return reward


@transaction.atomic
def settle_football_challenge(*, challenge_id):
    """
    Settle a football challenge after all associated matches finish.

    Responsibilities:
    - Evaluate football predictions exactly once.
    - Award points in both free and TRBC modes.
    - Finalize rankings and results.
    - Award football-specific TRBC rewards only to eligible entries.
    - Never distribute the shared prize pool.
    - Leave the challenge completed after successful settlement.
    """

    challenge = (
        Challenge.objects
        .select_for_update()
        .get(
            id=challenge_id,
            challenge_type=Challenge.TYPE_FOOTBALL,
        )
    )

    if challenge.status == Challenge.STATUS_CANCELLED:
        raise ValueError(
            "A cancelled football challenge cannot be settled."
        )

    # A completed challenge has already passed through finalization.
    # Do not reopen it or award points/rewards again.
    if challenge.status == Challenge.STATUS_COMPLETED:
        return challenge

    predictions = list(
        FootballPrediction.objects
        .select_for_update(of=("self",))
        .select_related("match")
        .filter(challenge=challenge)
        .order_by("id")
    )

    # A football challenge must have a prediction record to settle.
    if not predictions:
        raise ValueError(
            "This football challenge has no prediction record."
        )

    # Check every associated match before modifying any results.
    for prediction in predictions:
        match = prediction.match

        match_finished = (
            match.is_finished
            or match.status == match.Status.FINISHED
        )

        if not match_finished:
            return challenge

        if (
            match.home_score is None
            or match.away_score is None
        ):
            raise ValueError(
                f"Match {match.id} has no complete final score."
            )

    # Evaluate predictions. The function is idempotent through
    # prediction.result_confirmed.
    for prediction in predictions:
        if not prediction.result_confirmed:
            settle_football_prediction(
                prediction_id=prediction.id,
            )

    # Do not finalize unless every prediction was evaluated.
    if FootballPrediction.objects.filter(
        challenge=challenge,
        result_confirmed=False,
    ).exists():
        return challenge

    # The shared finalizer must see a non-completed challenge.
    # This also recovers challenges prematurely marked completed
    # by older versions of the football status synchronization code.
    if challenge.status == Challenge.STATUS_COMPLETED:
        challenge.status = Challenge.STATUS_ACTIVE

        challenge.save(
            update_fields=[
                "status",
                "updated_at",
            ]
        )

    # Create results, calculate ranks, award configured reputation,
    # and update general statistics. Do not distribute shared prizes.
    challenge = settle_completed_challenge(
        challenge_id=challenge.id,
        award_reputation=challenge.awards_reputation,
        distribute_prizes=False,
    )

    challenge.refresh_from_db()

    # A participant shortfall may cause the shared finalizer to
    # refund entries instead of producing normal completed entries.
    # Do not issue football-specific rewards for refunded entries.
    if challenge.status != Challenge.STATUS_COMPLETED:
        return challenge

    # Get completed entries and their corresponding results.
    entries = list(
        ChallengeEntry.objects
        .select_for_update()
        .filter(
            challenge=challenge,
            status=ChallengeEntry.STATUS_COMPLETED,
        )
        .order_by("id")
    )

    results_by_entry = {
        result.entry_id: result
        for result in ChallengeResult.objects.filter(
            entry__challenge=challenge,
            entry__in=entries,
        )
    }

    answers = (
        FootballPredictionAnswer.objects
        .select_related("entry", "prediction")
        .filter(
            prediction__challenge=challenge,
            entry__status=ChallengeEntry.STATUS_COMPLETED,
        )
        .order_by("id")
    )

    answers_by_entry = {}

    for answer in answers:
        answers_by_entry.setdefault(
            answer.entry_id,
            [],
        ).append(answer)

    # Free-mode entries are explicitly excluded here.
    # Only TRBC entries can enter the reward-processing path.
    for entry in entries:

        if _get_participation_mode(entry) != "trbc":
            continue

        result = results_by_entry.get(entry.id)

        if result is None:
            continue

        for answer in answers_by_entry.get(entry.id, []):

            _credit_football_reward(
                entry=entry,
                result=result,
                answer=answer,
                prediction=answer.prediction,
            )

    return challenge