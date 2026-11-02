from decimal import Decimal

from django.db import transaction
from django.utils import timezone

from wallets.constants import (
    TRBC_REWARD_EVENTS,
    TRBC_REWARD_RATES,
    TRBC_REWARD_WEIGHTS,
    TRBC_REPUTATION_REWARD_MULTIPLIERS,
    TRBC_MAX_REPUTATION_REWARD_MULTIPLIER,
)
from wallets.models import CreatorMonetizationProfile
from wallets.tribe_coins.models import (
    CoinRewardPool,
    TribeRewardContribution,
)


ZERO = Decimal("0.00000000")


class TribeRewardError(Exception):
    pass


class TribeRewardService:

    @staticmethod
    def get_event_weight(event_type):
        """
        Return the configured analytics/contribution weight.
        """

        if event_type not in TRBC_REWARD_EVENTS:
            raise TribeRewardError(
                f"Unsupported TRBC reward event: {event_type}"
            )

        return Decimal(
            str(TRBC_REWARD_WEIGHTS[event_type])
        )

    @staticmethod
    def get_event_reward_rate(event_type):
        """
        Return the actual TRBC reward rate for an activity.
        """

        if event_type not in TRBC_REWARD_EVENTS:
            raise TribeRewardError(
                f"Unsupported TRBC reward event: {event_type}"
            )

        rate = TRBC_REWARD_RATES.get(event_type)

        if rate is None:
            raise TribeRewardError(
                f"No TRBC reward rate configured for: {event_type}"
            )

        rate = Decimal(str(rate))

        if rate < ZERO:
            raise TribeRewardError(
                f"TRBC reward rate cannot be negative: {event_type}"
            )

        return rate

    @staticmethod
    def get_reputation_multiplier(score):
        """
        Return the reward multiplier for a reputation score.
        """

        score = max(int(score or 0), 0)

        for minimum_score, multiplier in (
            TRBC_REPUTATION_REWARD_MULTIPLIERS
        ):
            if score >= minimum_score:
                return min(
                    Decimal(str(multiplier)),
                    TRBC_MAX_REPUTATION_REWARD_MULTIPLIER,
                )

        return Decimal("1.00")

    @staticmethod
    def creator_can_earn_trbc(creator):
        """
        A creator must have an active account and an activated
        monetization profile.
        """

        if not creator:
            return False

        if not creator.is_active:
            return False

        if getattr(creator, "is_deactivated", False):
            return False

        return CreatorMonetizationProfile.objects.filter(
            user=creator,
            status="active",
            activated_at__isnull=False,
        ).exists()

    @staticmethod
    def get_active_pool():
        """
        Find the currently open reward pool.
        """

        now = timezone.now()

        return (
            CoinRewardPool.objects
            .filter(
                status=CoinRewardPool.STATUS_OPEN,
                starts_at__lte=now,
                ends_at__gt=now,
            )
            .order_by("starts_at")
            .first()
        )

    @classmethod
    @transaction.atomic
    def record(
        cls,
        *,
        creator,
        event_type,
        actor=None,
        post_id=None,
        source_type="",
        source_id="",
        metadata=None,
    ):
        """
        Record one eligible contribution.

        This records a contribution, not a direct wallet credit.
        The creator receives TRBC when the reward pool is
        distributed.
        """

        if not cls.creator_can_earn_trbc(creator):
            return None

        if actor and actor.pk == creator.pk:
            return None

        event_weight = cls.get_event_weight(event_type)
        reward_rate = cls.get_event_reward_rate(event_type)

        if event_weight <= ZERO or reward_rate <= ZERO:
            return None

        pool = cls.get_active_pool()

        if not pool:
            return None

        source_id = str(source_id or "")
        source_type = str(source_type or "")

        # Snapshot the multiplier so later RP changes do not
        # change the reward value of an existing contribution.
        reputation_score = max(
            int(creator.reputation_score or 0),
            0,
        )

        multiplier = cls.get_reputation_multiplier(
            reputation_score
        )

        metadata = dict(metadata or {})

        metadata.update({
            "reward_rate": str(reward_rate),
            "reputation_score_at_event": reputation_score,
            "reputation_multiplier": str(multiplier),
        })

        existing = (
            TribeRewardContribution.objects
            .filter(
                reward_pool=pool,
                creator=creator,
                event_type=event_type,
                actor=actor,
                source_type=source_type,
                source_id=source_id,
            )
            .first()
        )

        if existing:
            return existing

        return TribeRewardContribution.objects.create(
            creator=creator,
            actor=actor,
            event_type=event_type,
            weight=event_weight * multiplier,
            post_id=str(post_id or ""),
            source_type=source_type,
            source_id=source_id,
            reward_pool=pool,
            metadata=metadata,
        )