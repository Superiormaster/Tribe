from django.db import models

from .base import TimeStampedModel

class ChallengeGeneration(TimeStampedModel):
    STATUS_PENDING = "pending"
    STATUS_GENERATING = "generating"
    STATUS_REVIEW = "review"
    STATUS_APPROVED = "approved"
    STATUS_REJECTED = "rejected"
    STATUS_FAILED = "failed"

    challenge = models.OneToOneField(
        "challenges.Challenge",
        on_delete=models.CASCADE,
        related_name="generation",
    )

    provider = models.CharField(
        max_length=50,
        default="openai",
    )

    model = models.CharField(
        max_length=100,
        blank=True,
    )

    status = models.CharField(
        max_length=20,
        choices=[
            (STATUS_PENDING, "Pending"),
            (STATUS_GENERATING, "Generating"),
            (STATUS_REVIEW, "Review"),
            (STATUS_APPROVED, "Approved"),
            (STATUS_REJECTED, "Rejected"),
            (STATUS_FAILED, "Failed"),
        ],
        default=STATUS_PENDING,
    )

    prompt = models.TextField(
        blank=True,
    )

    source_data = models.JSONField(
        default=dict,
        blank=True,
    )

    generated_data = models.JSONField(
        default=dict,
        blank=True,
    )

    error_message = models.TextField(
        blank=True,
    )

    generated_at = models.DateTimeField(
        null=True,
        blank=True,
    )