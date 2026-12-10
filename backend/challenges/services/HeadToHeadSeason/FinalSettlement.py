from decimal import Decimal

from django.core.exceptions import ValidationError
from django.db import transaction
from django.utils import timezone
from django.db.models import F

from challenges.models import (
    Challenge,
    ChallengeEntry,
    ChallengeStats,
    HeadToHeadSeason,
    HeadToHeadSeasonFixture,
    HeadToHeadSeasonPlayer,
    HeadToHeadSeasonReward,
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
        return list(
            HeadToHeadSeasonPlayer.objects
            .filter(season_id=season_id)
            .select_related("user", "season")
            .annotate(
                score_difference=(
                    F("score_for") - F("score_against")
                )
            )
            .order_by(
                "-points",
                "-score_difference",
                "-score_for",
                "-wins",
                "id",
            )
        )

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
    def settle_season(cls, *, season_id):
    
        season = (
            HeadToHeadSeason.objects
            .select_for_update()
            .get(pk=season_id)
        )
    
        if season.status == HeadToHeadSeason.STATUS_CANCELLED:
            raise ValidationError(
                "Cancelled seasons cannot be settled."
            )
    
        # ----------------------------------------------------------
        # Check timeout eligibility first.
        # ----------------------------------------------------------
    
        completion = (
            (season.metadata or {}).get("completion", {})
        )
    
        if (
            completion.get("reason") == "season_timeout"
            or completion.get("reward_eligible") is False
        ):
            return {
                "season_id": season.id,
                "status": season.status,
                "already_settled": False,
                "rewards_paid": False,
                "reward_eligible": False,
                "reason": "season_timeout",
                "message": completion.get(
                    "notice",
                    "This season is not eligible for TRBC rewards.",
                ),
            }
    
        # ----------------------------------------------------------
        # Lock eligible players and calculate final table.
        # ----------------------------------------------------------
    
        players = list(
            HeadToHeadSeasonPlayer.objects
            .select_for_update()
            .filter(season=season)
            .exclude(
                status=HeadToHeadSeasonPlayer.STATUS_WITHDRAWN
            )
            .select_related("user")
            .annotate(
                score_difference=(
                    F("score_for") - F("score_against")
                )
            )
            .order_by(
                "-points",
                "-score_difference",
                "-score_for",
                "-wins",
                "id",
            )
        )
    
        if not players:
            raise ValidationError(
                "A season with no eligible players cannot be settled."
            )
    
        # ----------------------------------------------------------
        # Validate fixtures and season end.
        # Completed seasons have already passed the end check.
        # ----------------------------------------------------------
    
        if season.status != HeadToHeadSeason.STATUS_COMPLETED:
    
            cls._validate_season_can_finish(
                season=season,
                players=players,
            )
    
        else:
    
            unsettled_fixtures = (
                HeadToHeadSeasonFixture.objects
                .filter(season=season)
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
                    "before rewards can be distributed."
                )
    
        # ----------------------------------------------------------
        # Check whether rewards have already been paid.
        # ----------------------------------------------------------
    
        challenge = (
            Challenge.objects
            .select_for_update()
            .get(pk=season.challenge_id)
        )
    
        prize_pool = challenge.prize_pool or ZERO
    
        if season.status == HeadToHeadSeason.STATUS_COMPLETED:
    
            if prize_pool <= ZERO:
                return {
                    "season_id": season.id,
                    "status": season.status,
                    "already_settled": True,
                    "rewards_paid": False,
                    "message": (
                        "This completed season has no remaining "
                        "prize pool to settle."
                    ),
                }
    
        # ----------------------------------------------------------
        # Calculate qualifying positions.
        # ----------------------------------------------------------
    
        player_count = len(players)
    
        rewarded_positions = cls.get_rewarded_positions(
            player_count
        )
    
        if rewarded_positions == 0:
    
            if season.status != HeadToHeadSeason.STATUS_COMPLETED:
                season.status = HeadToHeadSeason.STATUS_COMPLETED
    
                season.save(
                    update_fields=[
                        "status",
                        "updated_at",
                    ]
                )
    
            return {
                "season_id": season.id,
                "status": season.status,
                "player_count": player_count,
                "rewarded_positions": 0,
                "prize_pool": str(prize_pool),
                "rewards": [],
                "already_settled": False,
                "rewards_paid": False,
            }
    
        if prize_pool <= ZERO:
            raise ValidationError(
                "Season has no TRBC prize pool."
            )
    
        # ----------------------------------------------------------
        # Calculate rewards.
        # ----------------------------------------------------------
    
        rewards = cls._calculate_rewards(
            prize_pool=prize_pool,
            rewarded_positions=rewarded_positions,
        )
    
        now = timezone.now()
    
        reward_results = []
    
        # ----------------------------------------------------------
        # Pay winners and create reward records.
        # ----------------------------------------------------------
    
        for position in range(1, rewarded_positions + 1):
    
            player = players[position - 1]
            amount = rewards[position]
    
            if amount <= ZERO:
                continue
    
            wallet_reference = (
                f"H2H-SEASON-{season.id}-P{position}"
            )
    
            reward_reference = (
                f"HTH-SEASON-{season.id}-PLAYER-{player.id}"
            )
    
            reward_record, created = (
                HeadToHeadSeasonReward.objects.get_or_create(
                    reference=reward_reference,
                    defaults={
                        "season": season,
                        "player": player,
                        "rank": position,
                        "amount": amount,
                        "metadata": {
                            "currency": "TRBC",
                            "rank": position,
                            "season_id": season.id,
                            "player_id": player.user_id,
                            "prize_pool": str(prize_pool),
                            "reward_percentage": str(
                                cls.PRIZE_DISTRIBUTION[position]
                            ),
                        },
                    },
                )
            )
    
            if (
                reward_record.season_id != season.id
                or reward_record.player_id != player.id
                or reward_record.rank != position
                or reward_record.amount != amount
            ):
                raise ValidationError(
                    "An existing season reward conflicts "
                    "with the final settlement."
                )
    
            if reward_record.transaction_id:
    
                transaction_record = reward_record.transaction
    
                if (
                    transaction_record.account.user_id != player.user_id
                    or transaction_record.amount != amount
                ):
                    raise ValidationError(
                        "Existing reward transaction does not match "
                        "the final settlement."
                    )
    
            else:
    
                transaction_record = (
                    TribeCoinService.credit_earnings(
                        user=player.user,
                        amount=amount,
                        source=TribeCoinTransaction.SOURCE_CHALLENGE,
                        source_type="head_to_head_season_reward",
                        source_id=season.id,
                        description=(
                            f"Position {position} reward "
                            f"for {season.title}"
                        ),
                        reference=wallet_reference,
                        metadata={
                            "season_id": season.id,
                            "challenge_id": challenge.id,
                            "position": position,
                            "player_id": player.user_id,
                            "player_count": player_count,
                            "rewarded_positions": rewarded_positions,
                            "prize_pool": str(prize_pool),
                            "reward_percentage": str(
                                cls.PRIZE_DISTRIBUTION[position]
                            ),
                            "reward_amount": str(amount),
                            "season_reward_id": reward_record.id,
                        },
                    )
                )
    
                player.trbc_earned += amount
    
            reward_record.transaction = transaction_record
            reward_record.processed_at = now
    
            reward_record.save(
                update_fields=[
                    "transaction",
                    "processed_at",
                ]
            )
    
            player.rank = position
    
            player.save(
                update_fields=[
                    "rank",
                    "trbc_earned",
                    "updated_at",
                ]
            )
    
            reward_results.append({
                "position": position,
                "player_id": player.user_id,
                "amount": str(amount),
                "reward_id": reward_record.id,
                "transaction_id": transaction_record.id,
                "reference": reward_record.reference,
            })
    
        # ----------------------------------------------------------
        # Clear the prize pool after successful settlement.
        # ----------------------------------------------------------
    
        challenge.prize_pool = ZERO
    
        challenge.save(
            update_fields=[
                "prize_pool",
                "updated_at",
            ]
        )
    
        # ----------------------------------------------------------
        # Complete the season.
        # ----------------------------------------------------------
    
        season.status = HeadToHeadSeason.STATUS_COMPLETED
    
        season.save(
            update_fields=[
                "status",
                "updated_at",
            ]
        )
    
        return {
            "season_id": season.id,
            "status": season.status,
            "player_count": player_count,
            "rewarded_positions": rewarded_positions,
            "prize_pool": str(prize_pool),
            "rewards": reward_results,
            "already_settled": False,
            "rewards_paid": bool(reward_results),
            "reward_eligible": True,
        }