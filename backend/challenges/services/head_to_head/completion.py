from django.db import transaction
from django.db.models import Sum
from decimal import Decimal

from challenges.models import (
    HeadToHeadMatch,
    HeadToHeadRound,
)

from .engine import HeadToHeadEngine
from .settlement import settle_match


class HeadToHeadCompletionService:
    """
    Completes and settles public Solo Head-to-Head matches.

    Season fixtures must use HeadToHeadSeasonSettlement.
    """

    @staticmethod
    @transaction.atomic
    def complete_public_match(
        *,
        match_id,
        reason,
        timed_out=False,
    ):
        """
        Finish an active round, then settle the public match.

        Normal completion requires all planned rounds to finish.
        Timeout completion uses the existing timeout rules.
        """

        match = HeadToHeadEngine.finish_match(
            match_id=match_id,
            reason=reason,
        )

        # Calculate the final match scores before settlement.
        HeadToHeadCompletionService.sync_match_scores(
            match_id=match_id,
        )

        return settle_match(
            match_id=match.id,
            timed_out=timed_out,
        )

    @staticmethod
    def sync_match_scores(match_id):
        """
        Calculate final match scores from all completed rounds.
    
        This updates the match-level score fields used by
        HeadToHeadMatchSerializer and the frontend scoreboard.
        """
    
        match = (
            HeadToHeadMatch.objects
            .select_for_update()
            .get(id=match_id)
        )
    
        totals = (
            HeadToHeadRound.objects
            .filter(
                match_id=match_id,
                status=HeadToHeadRound.STATUS_COMPLETED,
            )
            .aggregate(
                player_one_total=Sum("player_one_score"),
                player_two_total=Sum("player_two_score"),
            )
        )
    
        match.player_one_score = (
            totals["player_one_total"] or Decimal("0")
        )
    
        match.player_two_score = (
            totals["player_two_total"] or Decimal("0")
        )
    
        match.save(
            update_fields=[
                "player_one_score",
                "player_two_score",
                "updated_at",
            ]
        )
    
        return match