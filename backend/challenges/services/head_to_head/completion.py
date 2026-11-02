from django.db import transaction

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

        return settle_match(
            match_id=match.id,
            timed_out=timed_out,
        )