from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models

from .base import TimeStampedModel, ZERO
from .challenge import Challenge


class ChallengeEntry(TimeStampedModel):
    STATUS_ACTIVE = "active"
    STATUS_COMPLETED = "completed"
    STATUS_WITHDRAWN = "withdrawn"
    STATUS_DISQUALIFIED = "disqualified"
    STATUS_REFUNDED = "refunded"

    STATUS_CHOICES = [
        (STATUS_ACTIVE, "Active"),
        (STATUS_COMPLETED, "Completed"),
        (STATUS_WITHDRAWN, "Withdrawn"),
        (STATUS_DISQUALIFIED, "Disqualified"),
        (STATUS_REFUNDED, "Refunded"),
    ]

    challenge = models.ForeignKey(
        Challenge,
        on_delete=models.PROTECT,
        related_name="entries",
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="challenge_entries",
    )

    entry_fee = models.DecimalField(
        max_digits=24,
        decimal_places=8,
        validators=[
            MinValueValidator(ZERO)
        ],
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default=STATUS_ACTIVE,
        db_index=True,
    )

    score = models.DecimalField(
        max_digits=18,
        decimal_places=4,
        default=ZERO,
    )

    rank = models.PositiveIntegerField(
        null=True,
        blank=True,
    )

    correct_answers = models.PositiveIntegerField(
        default=0,
    )

    entry_spend_reference = models.CharField(
        max_length=150,
        blank=True,
        db_index=True,
    )

    total_answers = models.PositiveIntegerField(
        default=0,
    )

    prize_amount = models.DecimalField(
        max_digits=24,
        decimal_places=8,
        default=ZERO,
    )

    joined_at = models.DateTimeField(
        auto_now_add=True,
    )

    completed_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    metadata = models.JSONField(
        default=dict,
        blank=True,
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["challenge", "user"],
                name="unique_user_challenge_entry",
            )
        ]

        indexes = [
            models.Index(
                fields=["challenge", "status"]
            ),
            models.Index(
                fields=["user", "-created_at"]
            ),
            models.Index(
                fields=["challenge", "-score"]
            ),
        ]

    def __str__(self):
        return (
            f"{self.user_id} - "
            f"{self.challenge.title}"
        )