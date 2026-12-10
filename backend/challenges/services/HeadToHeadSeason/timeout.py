from django.core.exceptions import ValidationError
from django.db import transaction
from django.utils import timezone

from challenges.models import (
    HeadToHeadSeason,
    HeadToHeadSeasonFixture,
    HeadToHeadMatch,
)

from challenges.services.HeadToHeadSeason.settlement import (
    HeadToHeadSeasonSettlement,
)

from challenges.services.head_to_head.engine import (
    HeadToHeadEngine,
)


class HeadToHeadSeasonTimeoutService:

    @classmethod
    @transaction.atomic
    def process_expired_fixture(cls, *, fixture_id, now=None):

        now = now or timezone.now()

        fixture = (
            HeadToHeadSeasonFixture.objects
            .select_for_update()
            .select_related("season")
            .get(pk=fixture_id)
        )

        if fixture.status not in (
            HeadToHeadSeasonFixture.STATUS_SCHEDULED,
            HeadToHeadSeasonFixture.STATUS_READY,
        ):
            return fixture

        if fixture.season.status != HeadToHeadSeason.STATUS_LIVE:
            return fixture

        if fixture.expires_at > now:
            return fixture

        # --------------------------------------------------
        # CLOSE THE LINKED MATCH IF IT IS STILL UNFINISHED
        # --------------------------------------------------

        if fixture.match_id:

            match = (
                HeadToHeadMatch.objects
                .select_for_update()
                .get(pk=fixture.match_id)
            )

            if match.status == HeadToHeadMatch.STATUS_LIVE:

                HeadToHeadEngine.finish_match(
                    match_id=match.id,
                    reason="timeout",
                )

                # Refresh after finishing the active round.
                match.refresh_from_db()

                match.status = HeadToHeadMatch.STATUS_EXPIRED
                match.completed_at = now
                match.save(
                    update_fields=[
                        "status",
                        "completed_at",
                        "updated_at",
                    ]
                )

                # The match belongs to the season.
                # Do not invoke public TRBC settlement.

            elif match.status in (
                HeadToHeadMatch.STATUS_READY,
                HeadToHeadMatch.STATUS_WAITING,
            ):

                match.status = HeadToHeadMatch.STATUS_EXPIRED
                match.completed_at = now

                match.save(
                    update_fields=[
                        "status",
                        "completed_at",
                        "updated_at",
                    ]
                )

            elif match.status in (
                HeadToHeadMatch.STATUS_COMPLETED,
                HeadToHeadMatch.STATUS_EXPIRED,
                HeadToHeadMatch.STATUS_CANCELLED,
            ):
                pass

        # --------------------------------------------------
        # SETTLE THE SEASON FIXTURE
        # --------------------------------------------------

        return HeadToHeadSeasonSettlement.settle_fixture(
            fixture.id
        )

    @classmethod
    def process_expired_fixtures(cls, *, limit=100):

        now = timezone.now()

        fixture_ids = list(
            HeadToHeadSeasonFixture.objects.filter(
                season__status=HeadToHeadSeason.STATUS_LIVE,
                status__in=[
                    HeadToHeadSeasonFixture.STATUS_SCHEDULED,
                    HeadToHeadSeasonFixture.STATUS_READY,
                ],
                expires_at__lte=now,
            )
            .order_by("expires_at", "id")
            .values_list("id", flat=True)[:limit]
        )

        processed = 0
        errors = 0

        for fixture_id in fixture_ids:

            try:
                fixture = cls.process_expired_fixture(
                    fixture_id=fixture_id,
                    now=now,
                )

                if (
                    fixture.status
                    == HeadToHeadSeasonFixture.STATUS_COMPLETED
                ):
                    processed += 1

            except (
                HeadToHeadSeasonFixture.DoesNotExist,
                HeadToHeadMatch.DoesNotExist,
                ValidationError,
            ) as exc:

                errors += 1

                print(
                    f"Season fixture timeout failed "
                    f"for fixture {fixture_id}: {exc}"
                )

        return {
            "checked": len(fixture_ids),
            "processed": processed,
            "errors": errors,
        }