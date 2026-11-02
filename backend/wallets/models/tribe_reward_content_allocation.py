from decimal import Decimal

from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models

from wallets.tribe_coins.models import CoinRewardPool


class TribeRewardContentAllocation(models.Model):
    """
    Records the actual TRBC reward allocated to a piece
    of content from a distributed reward pool.

    This is an attribution ledger for monetization reporting.
    It does not credit the wallet.
    """

    reward_pool = models.ForeignKey(
        CoinRewardPool,
        on_delete=models.PROTECT,
        related_name="content_allocations",
    )

    creator = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="content_reward_allocations",
    )

    content_type = models.CharField(
        max_length=50,
        default="post",
        db_index=True,
    )

    content_id = models.CharField(
        max_length=100,
        db_index=True,
    )

    allocated_trbc = models.DecimalField(
        max_digits=18,
        decimal_places=2,
        validators=[
            MinValueValidator(Decimal("0.00")),
        ],
    )

    # The gross contribution-based reward before the pool's
    # budget adjustment. Useful for auditing.
    gross_trbc = models.DecimalField(
        max_digits=24,
        decimal_places=8,
        default=Decimal("0"),
    )

    # The amount credited to the creator for the whole pool.
    # Repeated on each allocation for audit purposes.
    creator_pool_credit = models.DecimalField(
        max_digits=18,
        decimal_places=2,
        default=Decimal("0.00"),
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=[
                    "reward_pool",
                    "creator",
                    "content_type",
                    "content_id",
                ],
                name="unique_pool_creator_content_allocation",
            ),
        ]

        indexes = [
            models.Index(
                fields=[
                    "creator",
                    "content_type",
                    "content_id",
                ],
            ),
            models.Index(
                fields=[
                    "creator",
                    "created_at",
                ],
            ),
        ]

    def __str__(self):
        return (
            f"{self.creator_id}: "
            f"{self.content_type} #{self.content_id} "
            f"- {self.allocated_trbc} TRBC"
        )