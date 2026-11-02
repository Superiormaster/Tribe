from decimal import Decimal

from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models

from wallets.tribe_coins.models import TribeCoinTransaction

from .base import TimeStampedModel
from .result import ChallengeResult


class ChallengeReward(TimeStampedModel):
    REWARD_PRIZE = "prize"
    REWARD_BONUS = "bonus"
    REWARD_REFUND = "refund"

    REWARD_TYPE_CHOICES = [
        (REWARD_PRIZE, "Prize"),
        (REWARD_BONUS, "Bonus"),
        (REWARD_REFUND, "Refund"),
    ]

    result = models.ForeignKey(
        ChallengeResult,
        on_delete=models.PROTECT,
        related_name="rewards",
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="challenge_rewards",
    )

    amount = models.DecimalField(
        max_digits=24,
        decimal_places=8,
        validators=[
            MinValueValidator(
                Decimal("0.00000001")
            )
        ],
    )

    reward_type = models.CharField(
        max_length=20,
        choices=REWARD_TYPE_CHOICES,
    )

    transaction = models.OneToOneField(
        TribeCoinTransaction,
        on_delete=models.PROTECT,
        related_name="challenge_reward",
        null=True,
        blank=True,
    )

    reference = models.CharField(
        max_length=120,
        unique=True,
        db_index=True,
    )

    processed_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    metadata = models.JSONField(
        default=dict,
        blank=True,
    )