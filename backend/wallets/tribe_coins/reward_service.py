from collections import defaultdict
from decimal import Decimal, ROUND_DOWN

from django.contrib.auth import get_user_model
from django.db import transaction
from django.utils import timezone

from wallets.constants import (
    TRBC_REWARD_RATES,
    TRBC_REWARD_DECIMAL_PLACES,
)
from post.utils.content_types import normalize_content_type
from wallets.models import CreatorMonetizationProfile, TribeRewardContentAllocation
from wallets.tribe_coins.models import (
    CoinRewardPool,
    TribeCoinTransaction,
    TribeRewardContribution,
)
from wallets.tribe_coins.services import TribeCoinService


ZERO = Decimal("0.00000000")

TRBC_QUANTUM = Decimal("1").scaleb(
    -TRBC_REWARD_DECIMAL_PLACES
)

POST_REWARD_EVENTS = {
    "post_created",
    "like_received",
    "comment_received",
    "repost_received",
    "share_received",
    "qualified_view",
}


def get_content_gross_rewards(reward_pool, creator):
    """
    Return gross rewards grouped by content.

    Only explicitly eligible post-related events are included.
    Non-content rewards remain unattributed.
    """

    contributions = (
        TribeRewardContribution.objects
        .filter(
            reward_pool=reward_pool,
            creator=creator,
            event_type__in=POST_REWARD_EVENTS,
        )
        .exclude(post_id="")
        .order_by("id")
    )

    content_rewards = defaultdict(
        lambda: Decimal("0")
    )

    for contribution in contributions:
        metadata = contribution.metadata or {}

        rate = Decimal(
            str(
                metadata.get(
                    "reward_rate",
                    TRBC_REWARD_RATES.get(
                        contribution.event_type,
                        ZERO,
                    ),
                )
            )
        )

        multiplier = Decimal(
            str(
                metadata.get(
                    "reputation_multiplier",
                    "1.00",
                )
            )
        )

        if rate <= 0 or multiplier <= 0:
            continue

        content_type = metadata.get(
            "content_type",
            "post",
        )

        content_id = str(contribution.post_id)

        content_rewards[
            (content_type, content_id)
        ] += rate * multiplier

    return dict(content_rewards)


def allocate_creator_reward_to_content(
    content_rewards,
    actual_creator_credit,
    total_creator_gross_reward,
):
    """
    Allocate only the post-attributable fraction of the
    creator's actual pool credit.

    The allocation total cannot exceed actual_creator_credit.
    """

    actual_credit = Decimal(
        str(actual_creator_credit)
    ).quantize(TRBC_QUANTUM)

    total_gross = Decimal(
        str(total_creator_gross_reward)
    )

    positive_rewards = {
        key: Decimal(str(amount))
        for key, amount in content_rewards.items()
        if Decimal(str(amount)) > 0
    }

    content_gross_total = sum(
        positive_rewards.values(),
        Decimal("0"),
    )

    if (
        actual_credit <= 0
        or total_gross <= 0
        or content_gross_total <= 0
    ):
        return {}

    if content_gross_total > total_gross:
        raise ValueError(
            "Post gross rewards exceed total creator gross rewards."
        )

    content_budget = (
        actual_credit
        * content_gross_total
        / total_gross
    ).quantize(
        TRBC_QUANTUM,
        rounding=ROUND_DOWN,
    )

    if content_budget <= 0:
        return {}

    ordered_items = sorted(
        positive_rewards.items(),
        key=lambda item: (
            item[0][0],
            item[0][1],
        ),
    )

    allocations = {}
    allocated_total = Decimal("0")

    for index, (content_key, gross_amount) in enumerate(
        ordered_items
    ):
        if index == len(ordered_items) - 1:
            allocation = content_budget - allocated_total
        else:
            allocation = (
                content_budget
                * gross_amount
                / content_gross_total
            ).quantize(
                TRBC_QUANTUM,
                rounding=ROUND_DOWN,
            )

        if allocation > 0:
            allocations[content_key] = allocation

        allocated_total += allocation

    return allocations


class RewardPoolService:

    @staticmethod
    def creator_can_receive_reward(creator):
        if not creator or not creator.is_active:
            return False

        if getattr(creator, "is_deactivated", False):
            return False

        return CreatorMonetizationProfile.objects.filter(
            user=creator,
            status="active",
            activated_at__isnull=False,
        ).exists()

    @staticmethod
    def get_creator_rewards(reward_pool):
        """
        Gross rewards grouped by creator, before pool budgeting.
        """

        rows = (
            TribeRewardContribution.objects
            .filter(reward_pool=reward_pool)
            .select_related("creator")
            .order_by("id")
        )

        creator_rewards = {}

        for contribution in rows:
            creator = contribution.creator

            if not RewardPoolService.creator_can_receive_reward(
                creator
            ):
                continue

            metadata = contribution.metadata or {}

            rate = Decimal(
                str(
                    metadata.get(
                        "reward_rate",
                        TRBC_REWARD_RATES.get(
                            contribution.event_type,
                            ZERO,
                        ),
                    )
                )
            )

            multiplier = Decimal(
                str(
                    metadata.get(
                        "reputation_multiplier",
                        "1.00",
                    )
                )
            )

            if rate <= 0 or multiplier <= 0:
                continue

            amount = rate * multiplier

            creator_rewards[creator.pk] = (
                creator_rewards.get(
                    creator.pk,
                    Decimal("0"),
                )
                + amount
            )

        return creator_rewards

    @staticmethod
    def calculate_budget_limited_rewards(
        creator_rewards,
        available_budget,
    ):
        available_budget = max(
            Decimal(str(available_budget)),
            ZERO,
        )

        if available_budget < TRBC_QUANTUM:
            return {}

        positive_rewards = {
            user_id: Decimal(str(amount))
            for user_id, amount in creator_rewards.items()
            if Decimal(str(amount)) > 0
        }

        gross_total = sum(
            positive_rewards.values(),
            Decimal("0"),
        )

        if gross_total <= 0:
            return {}

        if gross_total <= available_budget:
            limited = {
                user_id: amount.quantize(
                    TRBC_QUANTUM,
                    rounding=ROUND_DOWN,
                )
                for user_id, amount in positive_rewards.items()
            }
        else:
            ratio = available_budget / gross_total

            limited = {
                user_id: (
                    amount * ratio
                ).quantize(
                    TRBC_QUANTUM,
                    rounding=ROUND_DOWN,
                )
                for user_id, amount in positive_rewards.items()
            }

        return {
            user_id: amount
            for user_id, amount in limited.items()
            if amount >= TRBC_QUANTUM
        }

    @classmethod
    def _save_content_allocations(
        cls,
        *,
        pool,
        creator,
        creator_pool_credit,
        total_creator_gross_reward,
    ):
        """
        Save reporting allocations without crediting the wallet.
        """

        content_rewards = get_content_gross_rewards(
            reward_pool=pool,
            creator=creator,
        )

        allocations = allocate_creator_reward_to_content(
            content_rewards=content_rewards,
            actual_creator_credit=creator_pool_credit,
            total_creator_gross_reward=total_creator_gross_reward,
        )
  
        reporting_content_type = normalize_content_type(
            content_type
        )

        for (content_type, content_id), allocated_amount in (
            allocations.items()
        ):
            if allocated_amount <= 0:
                continue

            TribeRewardContentAllocation.objects.update_or_create(
                reward_pool=pool,
                creator=creator,
                content_type=reporting_content_type,
                content_id=content_id,
                defaults={
                    "allocated_trbc": allocated_amount,
                    "gross_trbc": content_rewards[
                        (content_type, content_id)
                    ],
                    "creator_pool_credit": creator_pool_credit,
                },
            )

    @classmethod
    @transaction.atomic
    def distribute(cls, reward_pool, creator_rewards=None):
        """
        Distribute an ended pool and record post allocations.

        A repeated reference must never be counted as a new
        wallet credit.
        """

        pool = (
            CoinRewardPool.objects
            .select_for_update()
            .get(pk=reward_pool.pk)
        )

        if pool.status != CoinRewardPool.STATUS_OPEN:
            return []

        if pool.ends_at > timezone.now():
            return []

        creator_rewards = cls.get_creator_rewards(pool)

        available_budget = max(
            pool.total_coins - pool.distributed_coins,
            ZERO,
        )

        final_rewards = cls.calculate_budget_limited_rewards(
            creator_rewards,
            available_budget,
        )

        User = get_user_model()

        results = []
        newly_credited_total = Decimal("0")

        for user_id, amount in final_rewards.items():
            user = User.objects.get(pk=user_id)

            if not cls.creator_can_receive_reward(user):
                continue

            reference = f"POOL_{pool.pk}_USER_{user_id}"

            existing = (
                TribeCoinTransaction.objects
                .filter(reference=reference)
                .first()
            )

            result = TribeCoinService.credit_reward(
                user,
                amount,
                source=TribeCoinTransaction.SOURCE_REWARD,
                description=f"Reward from {pool.name}",
                reference=reference,
                source_type="reward_pool",
                source_id=str(pool.pk),
                metadata={
                    "reward_pool_id": pool.pk,
                    "calculated_reward": str(
                        creator_rewards[user_id]
                    ),
                    "credited_reward": str(amount),
                    "budget": str(pool.total_coins),
                },
            )

            results.append(result)

            # Only count genuinely new transactions toward the
            # pool total. Existing transactions are not new credits.
            if existing is None:
                newly_credited_total += Decimal(
                    str(result.amount)
                )

            # Only allocate after confirming that the transaction
            # represents the expected reward.
            self_creator_gross = creator_rewards[user_id]

            cls._save_content_allocations(
                pool=pool,
                creator=user,
                creator_pool_credit=Decimal(
                    str(result.amount)
                ),
                total_creator_gross_reward=self_creator_gross,
            )

        if newly_credited_total > available_budget:
            raise ValueError(
                "Actual TRBC credits exceed the remaining pool budget."
            )

        pool.distributed_coins += newly_credited_total
        pool.status = CoinRewardPool.STATUS_DISTRIBUTED
        pool.distributed_at = timezone.now()

        pool.save(
            update_fields=[
                "distributed_coins",
                "status",
                "distributed_at",
                "updated_at",
            ]
        )

        return results

    @classmethod
    @transaction.atomic
    def distribute_pool(cls, reward_pool):
        return cls.distribute(reward_pool)

def user_id_to_user(user_id):
    """
    Resolve a user without importing the user model at module
    import time.
    """

    from django.contrib.auth import get_user_model

    User = get_user_model()

    return User.objects.get(pk=user_id)