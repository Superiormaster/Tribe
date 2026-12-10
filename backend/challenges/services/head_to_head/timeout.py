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
    
        # Practice matches have their own timeout workflow.
        # Never route them into competitive settlement.
        if (match.metadata or {}).get("practice_mode") is True:
            return cls._complete_practice_match(
                match_id=match.id,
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
    
        if fixture is not None:
            return cls._complete_season_fixture(
                fixture_id=fixture.id,
                now=now,
            )
        
        # Public Solo match.
        HeadToHeadEngine.finish_match(
            match_id=match.id,
            reason="timeout",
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
    def _complete_season_fixture(
        cls,
        *,
        fixture_id,
        now=None,
    ):
        """
        Complete an individually timed-out Season match.
    
        The match deadline takes priority over the fixture
        deadline for gameplay completion.
    
        Season settlement remains responsible for points
        and fixture statistics.
        """
    
        from challenges.services.HeadToHeadSeason.settlement import (
            HeadToHeadSeasonSettlement,
        )
    
        now = now or timezone.now()
    
        fixture = (
            HeadToHeadSeasonFixture.objects
            .select_for_update()
            .get(pk=fixture_id)
        )
    
        if fixture.match_id:
            match = (
                HeadToHeadMatch.objects
                .select_for_update()
                .get(pk=fixture.match_id)
            )
    
            if match.status == HeadToHeadMatch.STATUS_LIVE:
    
                # Finish the active round without creating
                # another round.
                HeadToHeadEngine.finish_match(
                    match_id=match.id,
                    reason="timeout",
                )
    
                match.refresh_from_db()
    
                # Close the individual gameplay lifecycle.
                match.status = HeadToHeadMatch.STATUS_EXPIRED
                match.completed_at = now
    
                metadata = dict(match.metadata or {})
                metadata["timeout_processed"] = True
                metadata["timeout_reason"] = "gameplay_deadline"
                metadata["timeout_processed_at"] = now.isoformat()
    
                match.metadata = metadata
    
                match.save(
                    update_fields=[
                        "status",
                        "completed_at",
                        "metadata",
                        "updated_at",
                    ]
                )
    
        # Bypass the 24-hour fixture deadline because
        # the individual match has already timed out.
        return HeadToHeadSeasonSettlement.settle_fixture(
            fixture_id=fixture.id,
            now=now,
            force=True,
        )

    @classmethod
    @transaction.atomic
    def _complete_practice_match(cls, *, match_id):
        """
        Complete an expired Practice match without
        competitive settlement.

        LIVE:
            Finish the active round, then close the match.

        READY:
            Close the match without starting gameplay.

        No TRBC rewards.
        No refunds.
        No competitive statistics.
        No Solo or Season settlement.
        """

        match = (
            HeadToHeadMatch.objects
            .select_for_update()
            .get(pk=match_id)
        )

        if match.status == HeadToHeadMatch.STATUS_COMPLETED:
            return match

        if not (match.metadata or {}).get("practice_mode"):
            raise ValidationError(
                "This is not a Practice match."
            )

        now = timezone.now()

        if match.status == HeadToHeadMatch.STATUS_READY:

            if not match.expires_at:
                raise ValidationError(
                    "A READY Practice match must have "
                    "an expiration deadline."
                )

            if now < match.expires_at:
                return None

        elif match.status == HeadToHeadMatch.STATUS_LIVE:

            if not HeadToHeadEngine.is_gameplay_expired(
                match=match,
                now=now,
            ):
                return None

            # Finish the active round without creating
            # another round.
            HeadToHeadEngine.finish_match(
                match_id=match.id,
                reason="timeout",
            )

        else:
            return match

        # Reload in case the engine changed the match.
        match = (
            HeadToHeadMatch.objects
            .select_for_update()
            .get(pk=match_id)
        )

        # Close the Practice match without settlement.
        match.winner = None
        match.status = HeadToHeadMatch.STATUS_COMPLETED
        match.completed_at = now

        metadata = dict(match.metadata or {})
        metadata["timeout_processed"] = True
        metadata["timeout_reason"] = "practice_timeout"
        metadata["timeout_processed_at"] = now.isoformat()

        match.metadata = metadata

        match.save(
            update_fields=[
                "winner",
                "status",
                "completed_at",
                "metadata",
                "updated_at",
            ]
        )

        return match

    @classmethod
    def process_expired_matches(cls, *, limit=100):
        """
        Process overdue competitive READY and LIVE matches.

        Practice matches are deliberately excluded.
        They must use their own timeout/completion workflow.

        Season fixtures and public Solo matches retain
        their separate settlement paths.
        """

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