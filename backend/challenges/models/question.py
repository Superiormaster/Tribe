from decimal import Decimal

from django.db import models
from django.db.models import UniqueConstraint, Index
from django.utils import timezone

from .base import TimeStampedModel, ZERO
from .challenge import Challenge


class ChallengeQuestion(TimeStampedModel):
    challenge = models.ForeignKey(
        Challenge,
        on_delete=models.CASCADE,
        related_name="questions",
    )

    question = models.TextField()

    order = models.PositiveIntegerField(
        default=0,
    )

    points = models.DecimalField(
        max_digits=10,
        decimal_places=4,
        default=Decimal("1.0000"),
    )

    time_limit_seconds = models.PositiveIntegerField(
        null=True,
        blank=True,
    )

    metadata = models.JSONField(
        default=dict,
        blank=True,
    )

    class Meta:
        ordering = ["order"]

        constraints = [
            models.UniqueConstraint(
                fields=["challenge", "order"],
                name="unique_question_order_per_challenge",
            )
        ]

    def __str__(self):
        return self.question[:80]


class ChallengeOption(TimeStampedModel):
    question = models.ForeignKey(
        ChallengeQuestion,
        on_delete=models.CASCADE,
        related_name="options",
    )

    text = models.TextField()

    order = models.PositiveIntegerField(
        default=0,
    )

    is_correct = models.BooleanField(
        default=False,
    )

    metadata = models.JSONField(
        default=dict,
        blank=True,
    )

    class Meta:
        ordering = ["order"]

        constraints = [
            models.UniqueConstraint(
                fields=["question", "order"],
                name="unique_option_order_per_question",
            )
        ]

    def __str__(self):
        return self.text[:80]


class ChallengeAnswer(TimeStampedModel):
    entry = models.ForeignKey(
        "challenges.ChallengeEntry",
        on_delete=models.CASCADE,
        related_name="answers",
    )

    question = models.ForeignKey(
        ChallengeQuestion,
        on_delete=models.PROTECT,
        related_name="answers",
    )

    selected_option = models.ForeignKey(
        ChallengeOption,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="selected_answers",
    )

    answer_text = models.TextField(
        blank=True,
    )

    is_correct = models.BooleanField(
        default=False,
    )

    points_awarded = models.DecimalField(
        max_digits=18,
        decimal_places=4,
        default=ZERO,
    )

    response_time_ms = models.PositiveIntegerField(
        null=True,
        blank=True,
    )

    answered_at = models.DateTimeField(
        auto_now_add=True,
    )

    metadata = models.JSONField(
        default=dict,
        blank=True,
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["entry", "question"],
                name="unique_answer_per_entry_question",
            )
        ]

        indexes = [
            models.Index(
                fields=["entry", "answered_at"]
            ),
            models.Index(
                fields=["question", "is_correct"]
            ),
        ]

class QuizQuestionAttempt(TimeStampedModel):
    """
    Server-authoritative timing for a single quiz question.

    One entry gets one attempt per question. Refreshing the page
    must never reset the deadline.
    """

    entry = models.ForeignKey(
        "challenges.ChallengeEntry",
        on_delete=models.CASCADE,
        related_name="question_attempts",
    )

    question = models.ForeignKey(
        ChallengeQuestion,
        on_delete=models.CASCADE,
        related_name="attempts",
    )

    started_at = models.DateTimeField()

    deadline_at = models.DateTimeField()

    answered_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    class Meta:
        constraints = [
            UniqueConstraint(
                fields=["entry", "question"],
                name="unique_quiz_attempt_per_entry_question",
            ),
        ]

        indexes = [
            Index(
                fields=["entry", "deadline_at"],
                name="quiz_att_deadline_idx",
            ),
        ]

    @property
    def is_expired(self):
        return timezone.now() >= self.deadline_at