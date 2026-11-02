from decimal import Decimal

from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models
from django.utils import timezone

from .base import TimeStampedModel


ZERO = Decimal("0.00")


class MonetizationGoal(TimeStampedModel):
    """
    Creator earnings goal.
    """

    PERIOD_CHOICES = [
        ("monthly", "Monthly"),
        ("quarterly", "Quarterly"),
        ("yearly", "Yearly"),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="monetization_goals",
    )

    title = models.CharField(
        max_length=150,
    )

    period = models.CharField(
        max_length=20,
        choices=PERIOD_CHOICES,
        default="monthly",
    )

    target_amount = models.DecimalField(
        max_digits=18,
        decimal_places=2,
        validators=[
            MinValueValidator(
                Decimal("0.01")
            )
        ],
    )

    current_amount = models.DecimalField(
        max_digits=18,
        decimal_places=2,
        default=ZERO,
        validators=[MinValueValidator(ZERO)],
    )

    currency = models.CharField(
        max_length=3,
        default="NGN",
    )

    start_date = models.DateTimeField(
        default=timezone.now,
    )

    end_date = models.DateTimeField(
        blank=True,
        null=True,
    )

    is_active = models.BooleanField(
        default=True,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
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
                    "user",
                    "is_active",
                ],
            ),
            models.Index(
                fields=[
                    "user",
                    "period",
                ],
            ),
            models.Index(
                fields=[
                    "user",
                    "start_date",
                ],
            ),
        ]

    def __str__(self):
        return (
            f"{self.user} - "
            f"{self.title}"
        )

    @property
    def progress_percentage(self):
        if self.target_amount <= ZERO:
            return Decimal("0")

        percentage = (
            self.current_amount /
            self.target_amount
        ) * Decimal("100")

        return min(
            percentage,
            Decimal("100"),
        )