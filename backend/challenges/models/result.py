from django.db import models

from .base import TimeStampedModel, ZERO
from .entry import ChallengeEntry


class ChallengeResult(TimeStampedModel):
    RESULT_WIN = "win"
    RESULT_LOSS = "loss"
    RESULT_DRAW = "draw"
    RESULT_REFUND = "refund"
    RESULT_DISQUALIFIED = "disqualified"

    RESULT_CHOICES = [
        (RESULT_WIN, "Win"),
        (RESULT_LOSS, "Loss"),
        (RESULT_DRAW, "Draw"),
        (RESULT_REFUND, "Refund"),
        (RESULT_DISQUALIFIED, "Disqualified"),
    ]

    entry = models.OneToOneField(
        ChallengeEntry,
        on_delete=models.PROTECT,
        related_name="result",
    )

    result = models.CharField(
        max_length=20,
        choices=RESULT_CHOICES,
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

    prize_amount = models.DecimalField(
        max_digits=24,
        decimal_places=8,
        default=ZERO,
    )

    reputation_points = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=ZERO,
    )

    settled_at = models.DateTimeField(
        auto_now_add=True,
    )

    metadata = models.JSONField(
        default=dict,
        blank=True,
    )