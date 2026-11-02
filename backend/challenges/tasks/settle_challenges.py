from django.utils import timezone

from challenges.models import Challenge
from challenges.services.settlement import settle_completed_challenge


def settle_completed_challenges():
    """
    Settle all live challenges whose end time has passed.
    """

    now = timezone.now()

    challenges = Challenge.objects.filter(
        status=Challenge.STATUS_LIVE,
        ends_at__lte=now,
    )

    settled = 0

    for challenge in challenges:
        settle_completed_challenge(challenge_id=challenge.id)
        settled += 1

    return settled