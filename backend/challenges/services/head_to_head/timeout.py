from datetime import timedelta

from django.core.exceptions import ValidationError
from django.db import transaction
from django.utils import timezone

from challenges.models import (
    HeadToHeadMatch,
    HeadToHeadSeasonFixture,
)

from .engine import HeadToHeadEngine


class HeadToHeadTimeoutService:
    """
    Processes expired live Head-to-Head matches.

    Shared responsibilities:
        - Find overdue live matches.
        - Lock and recheck each match.
        - Finish its active round without creating another.
        - Route public Solo matches to Solo completion.
        - Route Season matches to Season settlement.

    This service does not directly settle TRBC rewards
    or calculate Season points.
    """

    @classmethod
    @transaction.atomic
    def _complete_unstarted_solo_match(cls, *, match_id):
        """
        Close an expired READY public Solo match.
    
        Both players have joined, so neither receives
        an unmatched-room refund.
    
        No gameplay occurred, so neither receives a reward.
        Both entry fees remain spent.
        """
    
        from challenges.models import ChallengeEntry
    
        match = (
            HeadToHeadMatch.objects
            .select_for_update()
            .select_related("challenge")
            .get(pk=match_id)
        )
    
        # Idempotency: another worker may have completed it.
        if match.status == HeadToHeadMatch.STATUS_COMPLETED:
            return match
    
        if match.status != HeadToHeadMatch.STATUS_READY:
            return match
    
        if not match.player_one_id or not match.player_two_id:
            raise ValidationError(
                "An expired READY match must have two players."
            )
    
        now = timezone.now()
    
        # Verify both entries exist, but do not refund them.
        entries = list(
            ChallengeEntry.objects
            .select_for_update()
            .filter(
                challenge_id=match.challenge_id,
                user_id__in=[
                    match.player_one_id,
                    match.player_two_id,
                ],
                status=ChallengeEntry.STATUS_ACTIVE,
            )
        )
    
        entry_user_ids = {entry.user_id for entry in entries}
    
        if entry_user_ids != {
            match.player_one_id,
            match.player_two_id,
        }:
            raise ValidationError(
                "Both players must have active entries "
                "before the unstarted match can be closed."
            )
    
        match.winner = None
        match.status = HeadToHeadMatch.STATUS_COMPLETED
        match.settled_at = now
        match.completed_at = now
    
        match.save(
            update_fields=[
                "winner",
                "status",
                "settled_at",
                "completed_at",
                "updated_at",
            ]
        )
    
        challenge = match.challenge
        challenge.status = challenge.STATUS_COMPLETED
    
        challenge.save(
            update_fields=[
                "status",
                "updated_at",
            ]
        )
    
        # Do not refund either entry.
        # Do not reward either player.
        # Do not reduce the challenge prize pool.
    
        return match

    @classmethod
    @transaction.atomic
    def process_expired_match(cls, *, match_id):
        """
        Process one overdue Head-to-Head match.
    
        READY matches:
            Use the waiting/entry deadline.
    
        LIVE matches:
            Use the gameplay deadline, calculated from
            started_at + duration_seconds.
    
        Settlement:
            Season matches use Season settlement.
            Public matches use Solo settlement.
        """
    
        match = (
            HeadToHeadMatch.objects
            .select_for_update()
            .get(pk=match_id)
        )
    
        # Another worker may already have completed the match.
        if match.status not in (
            HeadToHeadMatch.STATUS_READY,
            HeadToHeadMatch.STATUS_LIVE,
        ):
            return match
    
        now = timezone.now()
    
        # Find the linked Season fixture, if this is a Season match.
        fixture = (
            HeadToHeadSeasonFixture.objects
            .select_for_update()
            .filter(match_id=match.id)
            .first()
        )
    
        # --------------------------------------------------
        # DETERMINE WHETHER THE MATCH HAS EXPIRED
        # --------------------------------------------------
    
        if match.status == HeadToHeadMatch.STATUS_READY:
    
            # READY means gameplay has not started.
            # The match's entry/waiting deadline applies here.
            deadline = (
                fixture.expires_at
                if fixture is not None
                else match.expires_at
            )
    
            if deadline is None:
                raise ValidationError(
                    "A READY match must have an expiration deadline."
                )
    
            if now < deadline:
                return None
    
            # Both players joined but never started playing.
            if fixture is not None:
                return cls._complete_season_fixture(
                    fixture_id=fixture.id,
                )
    
            return cls._complete_unstarted_solo_match(
                match_id=match.id,
            )
    
        # --------------------------------------------------
        # LIVE MATCH: CHECK GAMEPLAY DEADLINE
        # --------------------------------------------------
    
        if not HeadToHeadEngine.is_gameplay_expired(
            match=match,
            now=now,
        ):
            return None
    
        # Finish the active round without creating another round.
        HeadToHeadEngine.finish_match(
            match_id=match.id,
            reason="timeout",
        )
    
        # --------------------------------------------------
        # ROUTE TO THE CORRECT SETTLEMENT SERVICE
        # --------------------------------------------------
    
        if fixture is not None:
            return cls._complete_season_fixture(
                fixture_id=fixture.id,
            )
    
        return cls._complete_solo_match(
            match_id=match.id,
        )

    @classmethod
    def _complete_solo_match(cls, *, match_id):
        """
        Complete a public Solo match using its own workflow.
        """

        from .settlement import settle_match

        return settle_match(
            match_id=match_id,
            timed_out=True,
        )

    @classmethod
    def _complete_season_fixture(cls, *, fixture_id):
        """
        Complete a Season fixture using its own rules.

        The Season settlement service remains responsible for
        determining the fixture outcome and updating Season points.
        """

        from challenges.services.HeadToHeadSeason.settlement import (
            HeadToHeadSeasonSettlement,
        )

        return HeadToHeadSeasonSettlement.settle_fixture(
            fixture_id
        )

    @classmethod
    def process_expired_matches(cls, *, limit=100):
        """
        Process overdue READY and LIVE matches in bounded batches.

        READY matches use their waiting/entry deadline.
        LIVE matches use started_at + duration_seconds.
        """

        now = timezone.now()

        match_ids = list(
            HeadToHeadMatch.objects.filter(
                status__in=[
                    HeadToHeadMatch.STATUS_READY,
                    HeadToHeadMatch.STATUS_LIVE,
                ],
            )
            .order_by("updated_at", "id")
            .values_list("id", flat=True)[:limit]
        )

        processed = 0
        errors = 0

        for match_id in match_ids:
            try:
                result = cls.process_expired_match(
                    match_id=match_id,
                )

            except (
                HeadToHeadMatch.DoesNotExist,
                HeadToHeadSeasonFixture.DoesNotExist,
                ValidationError,
            ) as exc:
                errors += 1

                print(
                    f"Failed to process Head-to-Head match "
                    f"{match_id}: {exc}"
                )
                continue

            if (
                result is not None
                and result.status not in (
                    HeadToHeadMatch.STATUS_READY,
                    HeadToHeadMatch.STATUS_LIVE,
                )
            ):
                processed += 1

        return {
            "processed": processed,
            "errors": errors,
            "checked": len(match_ids),
        }