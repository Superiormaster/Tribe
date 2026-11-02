from decimal import Decimal

from django.core.validators import MinValueValidator
from django.db import models

from .base import TimeStampedModel
from .challenge import Challenge


class ChallengePrizeRule(TimeStampedModel):
    challenge = models.ForeignKey(
        Challenge,
        on_delete=models.CASCADE,
        related_name="prize_rules",
    )

    rank_from = models.PositiveIntegerField()

    rank_to = models.PositiveIntegerField()

    percentage = models.DecimalField(
        max_digits=6,
        decimal_places=3,
        validators=[
            MinValueValidator(Decimal("0"))
        ],
    )

    class Meta:
        ordering = ["rank_from"]

        constraints = [
            models.UniqueConstraint(
                fields=[
                    "challenge",
                    "rank_from",
                    "rank_to",
                ],
                name="unique_challenge_prize_rank",
            )
        ]