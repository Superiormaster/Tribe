from django.db import transaction
from django.utils import timezone

from challenges.models import (
    HeadToHeadSeason,
    HeadToHeadSeasonFixture,
    HeadToHeadMatch,
)


class HeadToHeadSeasonExpirationService:
    """
    Records overdue season fixture entry windows.

    This service does not settle fixtures or award points.
    """

    @staticmethod
    @transaction.atomic
    def expire_fixture(*, fixture_id):
        fixture = (
            HeadToHeadSeasonFixture.objects
            .select_for_update()
            .select_related("season")
            .get(id=fixture_id)
        )

        if fixture.status not in (
            HeadToHeadSeasonFixture.STATUS_SCHEDULED,
            HeadToHeadSeasonFixture.STATUS_READY,
        ):
            return False

        now = timezone.now()

        # The entry window is still open.
        if fixture.expires_at > now:
            return False

        season = (
            HeadToHeadSeason.objects
            .select_for_update()
            .get(id=fixture.season_id)
        )

        if season.status in (
            HeadToHeadSeason.STATUS_COMPLETED,
            HeadToHeadSeason.STATUS_CANCELLED,
        ):
            return False

        metadata = fixture.metadata or {}

        if metadata.get("expiration_processed"):
            return False

        match = None

        if fixture.match_id:
            match = (
                HeadToHeadMatch.objects
                .select_for_update()
                .get(id=fixture.match_id)
            )

            # A live match uses the gameplay deadline,
            # not the fixture entry deadline.
            if match.status == HeadToHeadMatch.STATUS_LIVE:
                return False

            # Never change a finalized match.
            if match.status in (
                HeadToHeadMatch.STATUS_COMPLETED,
                HeadToHeadMatch.STATUS_CANCELLED,
                HeadToHeadMatch.STATUS_EXPIRED,
            ):
                return False

            # Only matches that never started may expire here.
            if match.status not in (
                HeadToHeadMatch.STATUS_WAITING,
                HeadToHeadMatch.STATUS_READY,
            ):
                return False

        # Record that the entry window has expired.
        #
        # Do not mark the fixture MISSED here.
        # Settlement determines the final outcome.
        fixture.metadata = {
            **metadata,
            "expiration_processed": True,
            "expiration_reason": "fixture_deadline_elapsed",
            "expired_at": now.isoformat(),
        }

        fixture.save(
            update_fields=[
                "metadata",
                "updated_at",
            ]
        )

        return True

    @staticmethod
    def expire_overdue_fixtures():
        """
        Find overdue season fixtures and record their expiration.

        Active gameplay is left untouched.
        """

        now = timezone.now()

        fixture_ids = list(
            HeadToHeadSeasonFixture.objects
            .filter(
                season__status=HeadToHeadSeason.STATUS_LIVE,
                status__in=[
                    HeadToHeadSeasonFixture.STATUS_SCHEDULED,
                    HeadToHeadSeasonFixture.STATUS_READY,
                ],
                expires_at__lte=now,
            )
            .order_by("expires_at")
            .values_list("id", flat=True)
        )

        expired = 0

        for fixture_id in fixture_ids:
            try:
                if (
                    HeadToHeadSeasonExpirationService
                    .expire_fixture(
                        fixture_id=fixture_id,
                    )
                ):
                    expired += 1

            except HeadToHeadSeasonFixture.DoesNotExist:
                continue

        return expired