from decimal import Decimal

from django.core.validators import MinValueValidator
from django.db import models
from .base import TimeStampedModel


class WalletTransaction(TimeStampedModel):
    """
    Immutable financial ledger entry.

    Every movement of money through the wallet should have
    a corresponding transaction.
    """

    TYPE_CHOICES = [
        ("earning", "Earning"),
        ("reward", "Reward"),
        ("withdrawal", "Withdrawal"),
        ("refund", "Refund"),
        ("adjustment", "Adjustment"),
    ]

    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("completed", "Completed"),
        ("failed", "Failed"),
        ("cancelled", "Cancelled"),
        ("reversed", "Reversed"),
    ]

    DIRECTION_CHOICES = [
        ("credit", "Credit"),
        ("debit", "Debit"),
    ]

    wallet = models.ForeignKey(
        "wallets.Wallet",
        on_delete=models.PROTECT,
        related_name="transactions",
    )

    reward = models.ForeignKey(
        "wallets.AudienceReward",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="wallet_transactions",
    )

    transaction_type = models.CharField(
        max_length=30,
        choices=TYPE_CHOICES,
    )

    direction = models.CharField(
        max_length=10,
        choices=DIRECTION_CHOICES,
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="pending",
    )

    amount = models.DecimalField(
        max_digits=18,
        decimal_places=2,
        validators=[
            MinValueValidator(
                Decimal("0.01")
            )
        ],
    )

    currency = models.CharField(
        max_length=3,
        default="NGN",
    )

    description = models.CharField(
        max_length=255,
    )

    reference = models.CharField(
        max_length=100,
        unique=True,
        db_index=True,
    )

    # Optional link to the source revenue.
    revenue = models.ForeignKey(
        "wallets.Revenue",
        on_delete=models.PROTECT,
        related_name="transactions",
        blank=True,
        null=True,
    )

    # Optional link to withdrawal.
    withdrawal = models.ForeignKey(
        "wallets.Withdrawal",
        on_delete=models.PROTECT,
        related_name="transactions",
        blank=True,
        null=True,
    )

    metadata = models.JSONField(
        default=dict,
        blank=True,
    )

    completed_at = models.DateTimeField(
        blank=True,
        null=True,
    )

    class Meta:
        ordering = ["-created_at"]

        indexes = [
            models.Index(
                fields=[
                    "wallet",
                    "-created_at",
                ],
            ),
            models.Index(
                fields=[
                    "wallet",
                    "status",
                ],
            ),
            models.Index(
                fields=[
                    "wallet",
                    "transaction_type",
                ],
            ),
            models.Index(
                fields=[
                    "transaction_type",
                    "status",
                ]
            ),
            models.Index(
                fields=[
                    "reference",
                ]
            ),
        ]

    def __str__(self):
        return (
            f"{self.reference} - "
            f"{self.amount} {self.currency}"
        )