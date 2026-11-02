from decimal import Decimal

from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models

from .base import TimeStampedModel


ZERO = Decimal("0.00")


class AudienceReward(TimeStampedModel):
    """
    Money/rewards generated for or by audience engagement.
    """

    TYPE_CHOICES = [
        ("tip", "Tip"),
        ("gift", "Gift"),
        ("paid_like", "Paid Like"),
        ("subscription", "Subscription"),
        ("coin", "Tribe Coin"),
    ]

    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("available", "Available"),
        ("claimed", "Claimed"),
        ("expired", "Expired"),
        ("cancelled", "Cancelled"),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="audience_rewards",
    )

    name = models.CharField(
        max_length=150,
    )

    description = models.TextField(
        blank=True,
    )

    amount = models.DecimalField(
        max_digits=18,
        decimal_places=2,
        default=ZERO,
        validators=[MinValueValidator(ZERO)],
    )

    currency = models.CharField(
        max_length=3,
        default="NGN",
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="pending",
    )

    reward_type = models.CharField(
        max_length=30,
        choices=TYPE_CHOICES,
        default="coin",
    )

    reference = models.CharField(
        max_length=100,
        unique=True,
    )

    metadata = models.JSONField(
        default=dict,
        blank=True,
    )

    available_at = models.DateTimeField(
        blank=True,
        null=True,
    )

    claimed_at = models.DateTimeField(
        blank=True,
        null=True,
    )

    expires_at = models.DateTimeField(
        blank=True,
        null=True,
    )

    class Meta:
        ordering = ["-created_at"]

        indexes = [
            models.Index(
                fields=[
                    "user",
                    "-created_at",
                ],
            ),
            models.Index(
                fields=[
                    "user",
                    "status",
                ],
            ),
            models.Index(
                fields=[
                    "user",
                    "reward_type",
                ],
            ),
        ]

    def __str__(self):
        return (
            f"{self.name} - "
            f"{self.user}"
        )