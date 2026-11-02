from dataclasses import dataclass, field

from django.db import transaction
from django.utils import timezone

from challenges.models import (
    HeadToHeadMatch,
    HeadToHeadRound,
)

from challenges.services.head_to_head.engine import (
    HeadToHeadEngine,
)


@dataclass
class ExpirationReport:
    rounds_processed: int = 0
    rounds_skipped: int = 0
    public_matches_completed: int = 0
    season_matches_pending: int = 0
    errors: int = 0

    details: list = field(default_factory=list)

    def add(self, message):
        self.details.append(message)


class HeadToHeadExpirationService:
    """
    Processes expired Head-to-Head rounds and matches.

    Responsibilities:
    - Complete expired active rounds.
    - Let the engine create the next round when appropriate.
    - Detect overall match deadline expiration.
    - Delegate public-match completion to the existing
      public completion service.
    - Leave season settlement to the season subsystem.

    This service does not implement financial settlement.
    """

    @staticmethod
    def process_expired_rounds(*, limit=100):
        """
        Process rounds whose individual deadlines have passed.

        Returns a structured report.
        """

        report = ExpirationReport()

        now = timezone.now()

        round_ids = list(
            HeadToHeadRound.objects.filter(
                status=HeadToHeadRound.STATUS_ACTIVE,
                match__status=HeadToHeadMatch.STATUS_LIVE,
                ends_at__lte=now,
            )
            .order_by("ends_at", "id")
            .values_list("id", flat=True)[:limit]
        )

        for round_id in round_ids:
            try:
                result = (
                    HeadToHeadEngine.expire_active_round(
                        round_id=round_id,
                        now=now,
                    )
                )

                if result.get("expired"):
                    report.rounds_processed += 1

                    report.add(
                        f"Round {round_id} expired."
                    )
                else:
                    report.rounds_skipped += 1

            except Exception as exc:
                report.errors += 1

                report.add(
                    f"Round {round_id} failed: {exc}"
                )

        return report

    @staticmethod
    def process_overall_expired_matches(*, limit=100):
        """
        Process matches whose overall deadline has passed.

        Public matches are delegated to the existing public
        completion service.

        Season matches are reported but are not settled here,
        because their settlement must use the existing season
        fixture settlement service.
        """

        report = ExpirationReport()

        now = timezone.now()

        match_ids = list(
            HeadToHeadMatch.objects.filter(
                status=HeadToHeadMatch.STATUS_LIVE,
                started_at__isnull=False,
                duration_seconds__gt=0,
                started_at__lte=now,
            )
            .order_by("started_at", "id")
            .values_list("id", flat=True)[:limit]
        )

        for match_id in match_ids:
            try:
                with transaction.atomic():
                    match = (
                        HeadToHeadMatch.objects
                        .select_for_update()
                        .get(id=match_id)
                    )

                    if (
                        match.status
                        != HeadToHeadMatch.STATUS_LIVE
                    ):
                        continue

                    if not (
                        HeadToHeadEngine.is_gameplay_expired(
                            match=match,
                            now=now,
                        )
                    ):
                        continue

                    # Finish the active round first.
                    active_round = (
                        HeadToHeadRound.objects
                        .select_for_update()
                        .filter(
                            match=match,
                            status=(
                                HeadToHeadRound.STATUS_ACTIVE
                            ),
                        )
                        .order_by("-round_number")
                        .first()
                    )

                    if active_round:
                        HeadToHeadEngine.complete_round(
                            match=match,
                            round_obj=active_round,
                            reason="duration_elapsed",
                        )

                    is_season_match = bool(
                        getattr(match, "season_id", None)
                    )

                    if is_season_match:
                        report.season_matches_pending += 1

                        report.add(
                            f"Season match {match.id} has expired "
                            "and requires the season settlement "
                            "service."
                        )

                        continue

                from challenges.services.head_to_head.completion import (
                    HeadToHeadCompletionService,
                )

                HeadToHeadCompletionService.complete_public_match(
                    match_id=match_id,
                    reason="duration_elapsed",
                )

                report.public_matches_completed += 1

                report.add(
                    f"Public match {match_id} completed."
                )

            except Exception as exc:
                report.errors += 1

                report.add(
                    f"Match {match_id} failed: {exc}"
                )

        return report

    @staticmethod
    def run(*, limit=100):
        """
        Run the complete expiration pass.
        """

        round_report = (
            HeadToHeadExpirationService.process_expired_rounds(
                limit=limit,
            )
        )

        match_report = (
            HeadToHeadExpirationService.process_overall_expired_matches(
                limit=limit,
            )
        )

        combined = ExpirationReport(
            rounds_processed=round_report.rounds_processed,
            rounds_skipped=round_report.rounds_skipped,
            public_matches_completed=(
                match_report.public_matches_completed
            ),
            season_matches_pending=(
                match_report.season_matches_pending
            ),
            errors=round_report.errors + match_report.errors,
            details=(
                round_report.details + match_report.details
            ),
        )

        return combined