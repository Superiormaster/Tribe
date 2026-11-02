from django.utils import timezone

from challenges.models import Challenge


def start_upcoming_challenges():
    """
    Start all upcoming challenges whose start time has arrived.
    """

    now = timezone.now()

    challenges = Challenge.objects.filter(
        status=Challenge.STATUS_UPCOMING,
        starts_at__lte=now,
        ends_at__gt=now,
    )

    updated = challenges.update(
        status=Challenge.STATUS_LIVE,
    )

    return updated