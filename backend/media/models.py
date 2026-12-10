import uuid
import os

from django.db import models
from django.conf import settings

class MediaAsset(models.Model):

    MEDIA_TYPES = (
        ("image", "Image"),
        ("video", "Video"),
        ("audio", "Audio"),
        ("gif", "GIF"),
        ("sticker", "Sticker"),
    )

    STATUS_CHOICES = (
        ("uploaded", "Uploaded"),
        ("processing", "Processing"),
        ("ready", "Ready"),
        ("failed", "Failed"),
        ("cancelled", "Cancelled"),
    )
  
    THUMBNAIL_STATUS = (
        ("none", "None"),
        ("processing", "Processing"),
        ("ready", "Ready"),
        ("failed", "Failed"),
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="media_assets",
    )

    media_id = models.CharField(
        max_length=1000,
        unique=True,
        db_index=True,
    )
  
    multipart_upload_id = models.CharField(
        max_length=1000,
        blank=True,
        null=True,
        db_index=True,
    )
  
    multipart_part_size = models.PositiveBigIntegerField(
        default=0,
    )

    object_key = models.CharField(
        max_length=1000,
        unique=True,
    )

    original_url = models.JSONField(
        default=list,
        blank=True,
    )

    thumbnail_key = models.CharField(
        max_length=1000,
        blank=True,
        null=True,
    )

    thumbnail_url = models.JSONField(
        default=list,
        blank=True,
    )

    thumbnail_status = models.CharField(
        max_length=100,
        choices=THUMBNAIL_STATUS,
        default="none",
    )

    media_type = models.CharField(
        max_length=100,
        choices=MEDIA_TYPES,
    )

    content_type = models.CharField(
        max_length=100,
    )

    size = models.BigIntegerField(
        default=0,
    )

    width = models.PositiveIntegerField(
        null=True,
        blank=True,
    )

    height = models.PositiveIntegerField(
        null=True,
        blank=True,
    )

    duration = models.FloatField(
        null=True,
        blank=True,
    )

    status = models.CharField(
        max_length=100,
        choices=STATUS_CHOICES,
        default="uploaded",
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.media_id} - {self.media_type}"

def document_upload_path(instance, filename):

    extension = os.path.splitext(filename)[1].lower()

    return (
        f"users/{instance.user_id}/documents/"
        f"{instance.document_id}{extension}"
    )


class DocumentAsset(models.Model):

    DOCUMENT_TYPES = (
        ("document", "Document"),
        ("spreadsheet", "Spreadsheet"),
        ("presentation", "Presentation"),
        ("archive", "Archive"),
        ("text", "Text"),
        ("other", "Other"),
    )

    STATUS_CHOICES = (
        ("ready", "Ready"),
        ("failed", "Failed"),
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="documents",
    )

    document_id = models.CharField(
        max_length=100,
        unique=True,
        db_index=True,
        default=uuid.uuid4,
    )

    file = models.FileField(
        upload_to=document_upload_path,
    )

    original_name = models.CharField(
        max_length=255,
    )

    extension = models.CharField(
        max_length=20,
    )

    content_type = models.CharField(
        max_length=150,
    )

    document_type = models.CharField(
        max_length=30,
        choices=DOCUMENT_TYPES,
        default="other",
    )

    size = models.BigIntegerField(
        default=0,
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="ready",
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.original_name

    @property
    def url(self):
        return self.file.url if self.file else None