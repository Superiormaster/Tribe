from decimal import Decimal

from django.conf import settings
from django.db import models

from .base import TimeStampedModel, ZERO


class ChallengeStats(TimeStampedModel):
    GAME_FOOTBALL = "football"
    GAME_QUIZ = "quiz"
    GAME_HEAD_TO_HEAD = "head_to_head"

    GAME_CHOICES = (
        (GAME_FOOTBALL, "Football"),
        (GAME_QUIZ, "Quiz"),
        (GAME_HEAD_TO_HEAD, "Head to Head"),
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="challenge_stats",
    )

    game_type = models.CharField(
        max_length=30,
        choices=GAME_CHOICES,
        db_index=True,
        null=True,
    )

    total_challenges = models.PositiveIntegerField(
        default=0,
    )

    completed_challenges = models.PositiveIntegerField(
        default=0,
    )

    wins = models.PositiveIntegerField(
        default=0,
    )

    losses = models.PositiveIntegerField(
        default=0,
    )

    draws = models.PositiveIntegerField(
        default=0,
    )

    total_points = models.DecimalField(
        max_digits=24,
        decimal_places=4,
        default=ZERO,
    )

    total_trbc_won = models.DecimalField(
        max_digits=24,
        decimal_places=8,
        default=ZERO,
    )

    total_trbc_spent = models.DecimalField(
        max_digits=24,
        decimal_places=8,
        default=ZERO,
    )

    current_streak = models.PositiveIntegerField(
        default=0,
    )

    best_streak = models.PositiveIntegerField(
        default=0,
    )

    prediction_attempts = models.PositiveIntegerField(
        default=0,
    )

    prediction_correct = models.PositiveIntegerField(
        default=0,
    )

    last_challenge_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    class Meta:
        ordering = [
            "-total_points",
            "-wins",
        ]

        constraints = [
            models.UniqueConstraint(
                fields=[
                    "user",
                    "game_type",
                ],
                name="unique_user_challenge_game_stats",
            ),
        ]

        indexes = [
            models.Index(
                fields=[
                    "game_type",
                    "-total_points",
                ],
            ),
            models.Index(
                fields=[
                    "user",
                    "game_type",
                ],
            ),
        ]

    def __str__(self):
        return (
            f"{self.user_id} - "
            f"{self.game_type}"
        )

    @property
    def win_rate(self):
        completed = self.completed_challenges

        if not completed:
            return Decimal("0")

        return (
            Decimal(self.wins)
            / Decimal(completed)
            * Decimal("100")
        )

    @property
    def prediction_accuracy(self):
        if not self.prediction_attempts:
            return Decimal("0")

        return (
            Decimal(self.prediction_correct)
            / Decimal(self.prediction_attempts)
            * Decimal("100")
        )