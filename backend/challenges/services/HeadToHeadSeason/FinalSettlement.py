from decimal import Decimal

from django.core.exceptions import ValidationError
from django.db import transaction
from django.utils import timezone

from challenges.models import (
    Challenge,
    ChallengeEntry,
    ChallengeStats,
    HeadToHeadSeason,
    HeadToHeadSeasonFixture,
    HeadToHeadSeasonPlayer,
)

from wallets.tribe_coins.models import (
    TribeCoinTransaction,
)

from wallets.tribe_coins.services import (
    TribeCoinService,
)


ZERO = Decimal("0")


class HeadToHeadSeasonFinalSettlement:
    """
    Final settlement for a completed Head-to-Head season.

    Season points are accumulated from fixtures:

        Win   = 3 points
        Draw  = 1 point
        Loss  = 0 points

    At season end, the final table is ranked and the available
    season TRBC prize pool is distributed to the highest-ranked
    players.

    Entry fees are NOT charged here.

    Every player already paid the season entry fee through
    enter_challenge(), which also populated the Challenge.prize_pool.

    This service only distributes that accumulated prize pool.
    """

    # --------------------------------------------------------------
    # Prize distribution
    # --------------------------------------------------------------

    PRIZE_DISTRIBUTION = {
        1: Decimal("0.35"),
        2: Decimal("0.22"),
        3: Decimal("0.15"),
        4: Decimal("0.10"),
        5: Decimal("0.07"),
        6: Decimal("0.05"),
        7: Decimal("0.03"),
        8: Decimal("0.03"),
    }

    @classmethod
    def get_rewarded_positions(cls, player_count):
        """
        Determine how many final table positions receive TRBC.

        1 player:
            no competitive reward

        2-3:
            top 2

        4-5:
            top 3

        6-9:
            top 4

        10-12:
            top 5

        13-16:
            top 6

        17-20:
            top 8
        """

        if player_count <= 1:
            return 0

        if player_count <= 3:
            return 2

        if player_count <= 5:
            return 3

        if player_count <= 9:
            return 4

        if player_count <= 12:
            return 5

        if player_count <= 16:
            return 6

        return 8

    # --------------------------------------------------------------
    # Final table ordering
    # --------------------------------------------------------------

    @classmethod
    def get_final_table(cls, season_id):
        """
        Return season players in final league-table order.

        Primary:
            points

        Tiebreaker 1:
            score difference

        Tiebreaker 2:
            score for

        Tiebreaker 3:
            wins

        Tiebreaker 4:
            player id

        The final player-id ordering guarantees deterministic
        ranking if every football-style statistic is identical.
        """

        players = list(
            HeadToHeadSeasonPlayer.objects
            .filter(
                season_id=season_id,
            )
            .select_related(
                "user",
                "season",
            )
            .order_by(
                "-points",
                "-score_difference",
                "-score_for",
                "-wins",
                "id",
            )
        )

        return players

    # --------------------------------------------------------------
    # Season validation
    # --------------------------------------------------------------

    @classmethod
    def _validate_season_can_finish(
        cls,
        *,
        season,
        players,
    ):
        """
        Validate that the season is ready for final settlement.
        """

        if season.status == HeadToHeadSeason.STATUS_COMPLETED:
            return

        if season.status == HeadToHeadSeason.STATUS_CANCELLED:
            raise ValidationError(
                "Cancelled seasons cannot be settled."
            )

        if not players:
            raise ValidationError(
                "A season with no players cannot be settled."
            )

        unsettled_fixtures = (
            HeadToHeadSeasonFixture.objects
            .filter(
                season=season,
            )
            .exclude(
                status__in=[
                    HeadToHeadSeasonFixture.STATUS_COMPLETED,
                    HeadToHeadSeasonFixture.STATUS_CANCELLED,
                ]
            )
            .exists()
        )

        if unsettled_fixtures:
            raise ValidationError(
                "All season fixtures must be settled "
                "before the season can be finalized."
            )

        now = timezone.now()

        if (
            season.ends_at
            and now < season.ends_at
        ):
            raise ValidationError(
                "The season has not ended yet."
            )

    # --------------------------------------------------------------
    # Reward calculation
    # --------------------------------------------------------------

    @classmethod
    def _calculate_rewards(
        cls,
        *,
        prize_pool,
        rewarded_positions,
    ):
        """
        Calculate TRBC reward for each finishing position.

        The configured percentages are applied to the entire
        accumulated prize pool.

        Returns:

            {
                1: Decimal(...),
                2: Decimal(...),
                ...
            }
        """

        rewards = {}

        for position in range(
            1,
            rewarded_positions + 1,
        ):
            percentage = cls.PRIZE_DISTRIBUTION[
                position
            ]

            rewards[position] = (
                prize_pool * percentage
            ).quantize(
                Decimal("0.00000001")
            )

        return rewards

    # --------------------------------------------------------------
    # Final settlement
    # --------------------------------------------------------------

    @classmethod
    @transaction.atomic
    def settle_season(
        cls,
        *,
        season_id,
    ):
        """
        Finalize one Head-to-Head season.

        Responsibilities:

            1. Lock the season.
            2. Verify every fixture is settled.
            3. Lock the final table.
            4. Rank players.
            5. Calculate prize distribution.
            6. Pay qualifying players.
            7. Mark the season completed.

        This operation is idempotent.

        If the season has already been completed, it simply returns
        the existing final state instead of paying rewards again.
        """

        season = (
            HeadToHeadSeason.objects
            .select_for_update()
            .get(pk=season_id)
        )

        if season.status == (
            HeadToHeadSeason.STATUS_COMPLETED
        ):
            return {
                "season_id": season.id,
                "status": season.status,
                "already_settled": True,
                "rewards_paid": False,
            }

        players = list(
            HeadToHeadSeasonPlayer.objects
            .select_for_update()
            .filter(
                season=season,
            )
            .select_related("user")
            .order_by(
                "-points",
                "-score_difference",
                "-score_for",
                "-wins",
                "id",
            )
        )

        cls._validate_season_can_finish(
            season=season,
            players=players,
        )

        player_count = len(players)

        rewarded_positions = (
            cls.get_rewarded_positions(
                player_count
            )
        )

        # ----------------------------------------------------------
        # No competitive reward
        # ----------------------------------------------------------

        if rewarded_positions == 0:
            now = timezone.now()

            season.status = (
                HeadToHeadSeason.STATUS_COMPLETED
            )

            season.completed_at = now

            season.save(
                update_fields=[
                    "status",
                    "completed_at",
                    "updated_at",
                ]
            )

            return {
                "season_id": season.id,
                "status": season.status,
                "player_count": player_count,
                "rewarded_positions": 0,
                "prize_pool": ZERO,
                "rewards": [],
                "already_settled": False,
                "rewards_paid": False,
            }

        # ----------------------------------------------------------
        # Obtain the season challenge
        # ----------------------------------------------------------

        challenge = (
            Challenge.objects
            .select_for_update()
            .get(
                pk=season.challenge_id,
            )
        )

        prize_pool = (
            challenge.prize_pool or ZERO
        )

        if prize_pool <= ZERO:
            raise ValidationError(
                "Season has no TRBC prize pool."
            )

        # ----------------------------------------------------------
        # Calculate rewards
        # ----------------------------------------------------------

        rewards = cls._calculate_rewards(
            prize_pool=prize_pool,
            rewarded_positions=rewarded_positions,
        )

        now = timezone.now()

        reward_results = []

        # ----------------------------------------------------------
        # Pay winners
        # ----------------------------------------------------------

        for position in range(
            1,
            rewarded_positions + 1,
        ):
            player = players[position - 1]

            amount = rewards[position]

            if amount <= ZERO:
                continue

            reference = (
                f"H2H-SEASON-{season.id}"
                f"-P{position}"
            )

            TribeCoinService.credit_earnings(
                user=player.user,
                amount=amount,
                source=(
                    TribeCoinTransaction.SOURCE_CHALLENGE
                ),
                source_type=(
                    "head_to_head_season_reward"
                ),
                source_id=season.id,
                description=(
                    f"Position {position} reward "
                    f"for {season.title}"
                ),
                reference=reference,
                metadata={
                    "season_id": season.id,
                    "challenge_id": challenge.id,
                    "position": position,
                    "player_id": player.user_id,
                    "player_count": player_count,
                    "rewarded_positions": (
                        rewarded_positions
                    ),
                    "prize_pool": str(prize_pool),
                    "reward_percentage": str(
                        cls.PRIZE_DISTRIBUTION[
                            position
                        ]
                    ),
                    "reward_amount": str(amount),
                },
            )

            reward_results.append(
                {
                    "position": position,
                    "player_id": player.user_id,
                    "amount": amount,
                }
            )

        # ----------------------------------------------------------
        # Prize pool has now been distributed.
        # ----------------------------------------------------------

        challenge.prize_pool = ZERO

        challenge.save(
            update_fields=[
                "prize_pool",
                "updated_at",
            ]
        )

        # ----------------------------------------------------------
        # Finalize season
        # ----------------------------------------------------------

        season.status = (
            HeadToHeadSeason.STATUS_COMPLETED
        )

        season.completed_at = now

        season.save(
            update_fields=[
                "status",
                "completed_at",
                "updated_at",
            ]
        )

        return {
            "season_id": season.id,
            "status": season.status,
            "player_count": player_count,
            "rewarded_positions": rewarded_positions,
            "prize_pool": prize_pool,
            "rewards": reward_results,
            "already_settled": False,
            "rewards_paid": True,
        }