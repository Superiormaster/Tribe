from django.db import transaction
from django.utils import timezone

from challenges.models import (
    Challenge,
    ChallengeEntry,
    ChallengeAnswer,
    ChallengeQuestion,
)

from challenges.services.settlement import (
    settle_completed_challenge,
)

from .validators import (
    validate_quiz_challenge,
    is_quiz_type,
)


@transaction.atomic
def settle_quiz_challenge(
    *,
    challenge_id,
    completed=False,
):
    challenge = (
        Challenge.objects
        .select_for_update()
        .get(id=challenge_id)
    )

    if not is_quiz_type(challenge.challenge_type):
        raise ValueError(
            "This challenge is not handled by the quiz engine."
        )

    if challenge.status == Challenge.STATUS_COMPLETED:
        return challenge

    if challenge.status == Challenge.STATUS_CANCELLED:
        raise ValueError(
            "Cancelled challenges cannot be settled."
        )

    validate_quiz_challenge(challenge)

    now = timezone.now()

    if not completed:
        if challenge.ends_at and now < challenge.ends_at:
            raise ValueError(
                "This quiz has not ended yet."
            )

    if completed:
        total_questions = ChallengeQuestion.objects.filter(
            challenge=challenge,
        ).count()

        entries = ChallengeEntry.objects.filter(
            challenge=challenge,
            status=ChallengeEntry.STATUS_ACTIVE,
        )

        for entry in entries:
            answered_count = ChallengeAnswer.objects.filter(
                entry=entry,
            ).count()

            if answered_count < total_questions:
                raise ValueError(
                    "Not all quiz questions have been answered."
                )

    return settle_completed_challenge(
        challenge_id=challenge.id,
        award_reputation=challenge.awards_reputation,
        distribute_prizes=False,
    )