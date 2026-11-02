from django.conf import settings
from django.db import models


class CreatorMonetizationProfile(models.Model):
    STATUS_CHOICES = (
        ("not_eligible", "Not Eligible"),
        ("eligible", "Eligible"),
        ("pending_review", "Pending Review"),
        ("approved", "Approved"),
        ("active", "Active"),
        ("suspended", "Suspended"),
    )

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="creator_monetization",
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="not_eligible",
        db_index=True,
    )

    eligible_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    activated_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    suspended_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    suspension_reason = models.TextField(
        blank=True,
    )

    application_submitted_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    reviewed_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    review_note = models.TextField(
        blank=True,
    )