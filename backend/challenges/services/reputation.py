from users.services.reputation import ReputationService


def award_challenge_reputation(
    *,
    user,
    points,
    challenge,
    result,
    rank=None,
    score=None,
):
    if points == 0:
        return None

    return ReputationService.award(
        user=user,
        event_type="challenge",
        points=points,
        prevent_duplicate=False,
        metadata={
            "challenge_id": challenge.id,
            "challenge_type": challenge.challenge_type,
            "result": result,
            "rank": rank,
            "score": (
                str(score)
                if score is not None
                else None
            ),
        },
    )