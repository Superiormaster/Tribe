from django.db import models

from sports.models import Match

from .base import TimeStampedModel, ZERO
from .challenge import Challenge
from .entry import ChallengeEntry


class FootballPrediction(TimeStampedModel):
    challenge = models.ForeignKey(
        Challenge,
        on_delete=models.CASCADE,
        related_name="football_predictions",
        null=True,
        blank=True,
    )

    match = models.ForeignKey(
        Match,
        on_delete=models.PROTECT,
        related_name="football_predictions",
        null=True,
        blank=True,
    )

    allow_result = models.BooleanField(default=True)
    allow_exact_score = models.BooleanField(default=True)
    allow_both_teams_score = models.BooleanField(
        default=False,
    )
    allow_total_goals = models.BooleanField(default=False)

    result_confirmed = models.BooleanField(default=False)

    metadata = models.JSONField(
        default=dict,
        blank=True,
    )

    class Meta:
        ordering = ["match__kickoff_at"]

        constraints = [
            models.UniqueConstraint(
                fields=["challenge", "match"],
                name="unique_football_prediction_per_challenge_match",
            )
        ]

    @property
    def result(self):
        if (
            self.match.home_score is None
            or self.match.away_score is None
        ):
            return None

        if self.match.home_score > self.match.away_score:
            return "home"

        if self.match.home_score < self.match.away_score:
            return "away"

        return "draw"

    def __str__(self):
        return str(self.match)


class FootballPredictionAnswer(TimeStampedModel):
    RESULT_HOME = "home"
    RESULT_DRAW = "draw"
    RESULT_AWAY = "away"

    RESULT_CHOICES = [
        (RESULT_HOME, "Home Win"),
        (RESULT_DRAW, "Draw"),
        (RESULT_AWAY, "Away Win"),
    ]

    entry = models.ForeignKey(
        ChallengeEntry,
        on_delete=models.CASCADE,
        related_name="football_answers",
    )

    prediction = models.ForeignKey(
        FootballPrediction,
        on_delete=models.PROTECT,
        related_name="answers",
    )

    predicted_result = models.CharField(
        max_length=10,
        choices=RESULT_CHOICES,
        null=True,
        blank=True,
    )

    predicted_both_teams_score = models.BooleanField(
        null=True,
        blank=True,
    )

    predicted_total_goals = models.PositiveIntegerField(
        null=True,
        blank=True,
    )

    predicted_home_score = models.PositiveIntegerField(
        null=True,
        blank=True,
    )

    predicted_away_score = models.PositiveIntegerField(
        null=True,
        blank=True,
    )

    points_awarded = models.DecimalField(
        max_digits=18,
        decimal_places=4,
        default=ZERO,
    )

    result_correct = models.BooleanField(
        default=False,
    )

    exact_score_correct = models.BooleanField(
        default=False,
    )

    submitted_at = models.DateTimeField(
        auto_now_add=True,
    )

    metadata = models.JSONField(
        default=dict,
        blank=True,
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["entry", "prediction"],
                name="unique_prediction_per_entry_match",
            )
        ]