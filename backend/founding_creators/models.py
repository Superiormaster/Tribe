from django.conf import settings
from django.db import models
from django.db.models import Q
from django.utils import timezone


class FoundingCreatorApplication(models.Model):

    CATEGORY_CHOICES = [
        ("lifestyle", "Lifestyle"),
        ("fashion", "Fashion"),
        ("beauty", "Beauty"),
        ("comedy", "Comedy"),
        ("entertainment", "Entertainment"),
        ("football", "Football"),
        ("sports", "Sports"),
        ("gaming", "Gaming"),
        ("music", "Music"),
        ("education", "Education"),
        ("technology", "Technology"),
        ("influencer", "Influencer"),
        ("other", "Other"),
    ]

    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("approved", "Approved"),
        ("rejected", "Rejected"),
        ("withdrawn", "Withdrawn"),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="founding_creator_applications",
    )

    creator_category = models.CharField(
        max_length=30,
        choices=CATEGORY_CHOICES,
    )

    social_media_handle = models.CharField(
        max_length=255,
        blank=True,
    )

    audience_size = models.PositiveIntegerField(
        default=0,
    )

    introduction = models.TextField(
        max_length=1500,
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="pending",
        db_index=True,
    )

    review_note = models.TextField(
        blank=True,
    )

    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="reviewed_founding_applications",
    )

    reviewed_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        ordering = ["-created_at"]

        constraints = [
            models.UniqueConstraint(
                fields=["user"],
                condition=Q(status="pending"),
                name="unique_pending_founding_application",
            ),
        ]

        indexes = [
            models.Index(
                fields=["status", "-created_at"],
            ),
        ]

    def __str__(self):
        return (
            f"{self.user.username} - "
            f"{self.get_status_display()}"
        )


class FoundingCreator(models.Model):

    STATUS_CHOICES = [
        ("active", "Active"),
        ("inactive", "Inactive"),
        ("suspended", "Suspended"),
    ]

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="founding_creator_membership",
    )

    creator_number = models.CharField(
        max_length=30,
        unique=True,
        blank=True,
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="active",
        db_index=True,
    )

    approved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="approved_founding_creators",
    )

    approved_at = models.DateTimeField(
        default=timezone.now,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    class Meta:
        ordering = ["created_at"]

    def save(self, *args, **kwargs):

        is_new = self.pk is None

        super().save(*args, **kwargs)

        if is_new and not self.creator_number:

            self.creator_number = (
                f"TRIBE-FC-{self.pk:05d}"
            )

            super().save(
                update_fields=["creator_number"]
            )

    def __str__(self):
        return (
            f"{self.creator_number} - "
            f"{self.user.username}"
        )

    @property
    def is_active_member(self):
        return self.status == "active"