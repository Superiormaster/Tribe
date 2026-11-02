from decimal import Decimal

from django.db import transaction

from challenges.models import (
    ChallengeAnswer,
    ChallengeEntry,
    ChallengeOption,
)

from django.db import transaction

from challenges.models import FootballPredictionAnswer


@transaction.atomic
def submit_answer(
    *,
    user,
    entry_id,
    question_id,
    option_id,
    response_time_ms=None,
):
    entry = (
        ChallengeEntry.objects
        .select_for_update()
        .select_related("challenge")
        .get(
            id=entry_id,
            user=user,
        )
    )

    if entry.status != ChallengeEntry.STATUS_ACTIVE:
        raise ValueError(
            "This challenge entry is no longer active."
        )

    question = entry.challenge.questions.get(
        id=question_id
    )

    if ChallengeAnswer.objects.filter(
        entry=entry,
        question=question,
    ).exists():
        raise ValueError(
            "You have already answered this question."
        )

    option = (
        ChallengeOption.objects
        .filter(
            id=option_id,
            question=question,
        )
        .first()
    )

    if not option:
        raise ValueError(
            "Invalid answer option."
        )

    is_correct = option.is_correct

    points = (
        question.points
        if is_correct
        else Decimal("0")
    )

    answer = ChallengeAnswer.objects.create(
        entry=entry,
        question=question,
        selected_option=option,
        is_correct=is_correct,
        points_awarded=points,
        response_time_ms=response_time_ms,
    )

    entry.score += points
    entry.total_answers += 1

    if is_correct:
        entry.correct_answers += 1

    entry.save(
        update_fields=[
            "score",
            "total_answers",
            "correct_answers",
            "updated_at",
        ]
    )

    return answer