from decimal import Decimal

from django.core.exceptions import ValidationError
from django.db import transaction
from django.utils import timezone

from challenges.models import (
    HeadToHeadSeason,
    HeadToHeadSeasonPlayer,
    HeadToHeadSeasonReward,
    HeadToHeadSeasonFixture
)
from .leaderboard import HeadToHeadSeasonLeaderboard


class HeadToHeadSeasonRewards:
    """
    Calculates and distributes final rewards for a Head-to-Head season.

    Responsibilities:
        - validate that a season can be rewarded
        - refresh the final leaderboard
        - calculate reward amounts
        - create idempotent season reward records
        - create Tribe Coin transactions
        - record the reward transaction

    This service does NOT:
        - generate fixtures
        - create matches
        - run games
        - settle individual fixtures
        - calculate leaderboard rankings directly
    """

    REWARD_METADATA_KEY = "head_to_head_season_reward"

    @classmethod
    @transaction.atomic
    def distribute(cls, season_id):
        """
        Finalize the leaderboard and distribute season rewards.

        Returns:
            list[HeadToHeadSeasonReward]
        """
        season = (
            HeadToHeadSeason.objects
            .select_for_update()
            .get(pk=season_id)
        )

        cls._validate_season(season)

        completion = (
            (season.metadata or {}).get("completion", {})
        )
        
        if (
            completion.get("reason") == "season_timeout"
            or completion.get("reward_eligible") is False
        ):
            raise ValidationError(
                completion.get(
                    "notice",
                    "This season ended through timeout and is not "
                    "eligible for TRBC rewards. Only season points "
                    "were finalized.",
                )
            )
        
        if not cls._all_fixtures_settled(season):
            raise ValidationError(
                "All season fixtures must be settled before rewards "
                "can be distributed."
            )

        leaderboard = HeadToHeadSeasonLeaderboard.refresh(
            season.id
        )

        reward_structure = cls._get_reward_structure(
            season=season,
        )

        rewards = []

        for player in leaderboard:
            amount = reward_structure.get(player.rank, Decimal("0"))

            if amount <= 0:
                continue

            reward = cls._create_or_get_reward(
                season=season,
                player=player,
                amount=amount,
            )

            rewards.append(reward)

        return rewards

    @classmethod
    def _validate_season(cls, season):
        if season.status != HeadToHeadSeason.STATUS_COMPLETED:
            raise ValidationError(
                "Rewards can only be distributed for a completed season."
            )

    @staticmethod
    def _all_fixtures_settled(season):
        return not (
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

    @classmethod
    def _get_reward_structure(cls, *, season):
        """
        Return the configured reward structure.

        Expected metadata:

            {
                "rewards": {
                    "1": "500",
                    "2": "300",
                    "3": "200"
                }
            }

        Amounts are denominated in TRBC.
        """
        metadata = season.metadata or {}
        configured_rewards = metadata.get("rewards", {})

        if not configured_rewards:
            return {}

        reward_structure = {}

        for rank, amount in configured_rewards.items():
            try:
                rank = int(rank)
                amount = Decimal(str(amount))
            except (TypeError, ValueError, ArithmeticError):
                raise ValidationError(
                    "Invalid season reward configuration."
                )

            if rank < 1:
                raise ValidationError(
                    "Reward ranks must be positive integers."
                )

            if amount < 0:
                raise ValidationError(
                    "Reward amounts cannot be negative."
                )

            reward_structure[rank] = amount

        return reward_structure

    @classmethod
    def _create_or_get_reward(
        cls,
        *,
        season,
        player,
        amount,
    ):
        reference = cls._build_reference(
            season_id=season.id,
            player_id=player.id,
        )

        existing = (
            HeadToHeadSeasonReward.objects
            .select_for_update()
            .filter(reference=reference)
            .first()
        )

        if existing:
            if existing.amount != amount:
                raise ValidationError(
                    "Existing reward amount does not match the "
                    "current season reward configuration."
                )

            if existing.transaction_id:
                return existing

            return cls._process_reward(
                reward=existing,
                season=season,
                player=player,
            )

        reward = HeadToHeadSeasonReward.objects.create(
            season=season,
            player=player,
            rank=player.rank,
            amount=amount,
            reference=reference,
            metadata={
                "currency": "TRBC",
                "rank": player.rank,
                "season_id": season.id,
                "player_id": player.user_id,
            },
        )

        return cls._process_reward(
            reward=reward,
            season=season,
            player=player,
        )

    @classmethod
    def _process_reward(
        cls,
        *,
        reward,
        season,
        player,
    ):
        """
        Create the underlying Tribe Coin transaction.

        The exact TribeCoinTransaction fields should match the
        wallet model used by the project.
        """
        if reward.transaction_id:
            return reward

        transaction_record = cls._create_tribe_coin_transaction(
            reward=reward,
            season=season,
            player=player,
        )

        reward.transaction = transaction_record
        reward.processed_at = timezone.now()
        reward.save(
            update_fields=[
                "transaction",
                "processed_at",
            ]
        )

        player.trbc_earned += reward.amount
        player.save(
            update_fields=[
                "trbc_earned",
                "updated_at",
            ]
        )

        return reward

    @staticmethod
    def _create_tribe_coin_transaction(
        *,
        reward,
        season,
        player,
    ):
        """
        Create the TRBC wallet transaction.

        Adapt the field names here to the existing
        TribeCoinTransaction model.
        """
        from wallets.tribe_coins.models import TribeCoinTransaction

        return TribeCoinTransaction.objects.create(
            user=player.user,
            amount=reward.amount,
            transaction_type="reward",
            reference=reward.reference,
            description=(
                f"Head-to-head season reward "
                f"#{season.id}, rank {reward.rank}"
            ),
            metadata={
                "source": HeadToHeadSeasonRewards.REWARD_METADATA_KEY,
                "season_id": season.id,
                "season_reward_id": reward.id,
                "rank": reward.rank,
            },
        )

    @staticmethod
    def _build_reference(*, season_id, player_id):
        return f"HTH-SEASON-{season_id}-PLAYER-{player_id}"

    @classmethod
    def get_reward(cls, *, season_id, user):
        return (
            HeadToHeadSeasonReward.objects
            .filter(
                season_id=season_id,
                player__user=user,
            )
            .select_related(
                "player__user",
                "transaction",
            )
            .first()
        )

    @classmethod
    def get_rewards(cls, season_id):
        return list(
            HeadToHeadSeasonReward.objects
            .filter(season_id=season_id)
            .select_related(
                "player__user",
                "transaction",
            )
            .order_by("rank")
        )

    @classmethod
    def rewards_distributed(cls, season_id):
        return HeadToHeadSeasonReward.objects.filter(
            season_id=season_id,
            processed_at__isnull=False,
        ).exists()