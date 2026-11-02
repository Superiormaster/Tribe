from django.conf import settings
from django.db import models

from .base import TimeStampedModel


class MonetizationSettings(TimeStampedModel):
    """
    Creator monetization preferences.

    currency:
        Currency used when displaying monetization figures.

    reward_notifications:
        Whether the creator receives reward-related notifications.

    payout_notifications:
        Whether the creator receives payout-related notifications.
    """

    CURRENCY_CHOICES = [
        ("NGN", "Nigerian Naira"),
        ("USD", "US Dollar"),
        ("GBP", "British Pound"),
        ("EUR", "Euro"),
    ]

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="monetization_settings",
    )

    currency = models.CharField(
        max_length=3,
        choices=CURRENCY_CHOICES,
        default="NGN",
    )

    reward_notifications = models.BooleanField(
        default=True,
    )

    payout_notifications = models.BooleanField(
        default=True,
    )

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.user} Monetization Settings"