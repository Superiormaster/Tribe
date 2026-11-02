from celery import shared_task

from challenges.services.football.settlement import (
    settle_football_challenge,
)


@shared_task(
    autoretry_for=(Exception,),
    retry_backoff=True,
    max_retries=3,
)
def settle_football_match_challenges(
    match_id,
):

    from challenges.models import FootballPrediction

    predictions = (
        FootballPrediction.objects
        .filter(
            match_id=match_id
        )
        .values_list(
            "challenge_id",
            flat=True,
        )
        .distinct()
    )

    processed = 0

    for challenge_id in predictions:

        settle_football_challenge(
            challenge_id=challenge_id
        )

        processed += 1

    return {
        "match_id": match_id,
        "challenges_processed": processed,
    }