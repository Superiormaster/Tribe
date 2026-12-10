from django.db import models
from django.conf import settings
from django.contrib.auth import get_user_model
from django.utils import timezone
from django.core.exceptions import ValidationError

User = get_user_model()

class Call(models.Model):

    CALL_TYPE = (
        ("audio", "Audio"),
        ("video", "Video"),
    )

    CALL_SCOPE = (
        ("private", "Private"),
        ("group", "Group"),
    )

    CALL_STATUS = (
        ("ringing", "Ringing"),
        ("ongoing", "Ongoing"),
        ("ended", "Ended"),
        ("missed", "Missed"),
        ("cancelled", "Cancelled"),
        ("rejected", "Rejected"),
        ("busy", "Busy"),
        ("failed", "Failed"),
    )

    END_REASON = (
        ("completed", "Completed"),
        ("declined", "Declined"),
        ("cancelled", "Cancelled"),
        ("timeout", "Timeout"),
        ("busy", "Busy"),
        ("failed", "Failed"),
        ("host_ended", "Host Ended"),
        ("all_left", "All Participants Left"),
    )

    chat = models.ForeignKey(
        "chats.Chat",
        on_delete=models.CASCADE,
        related_name="calls",
        null=True,
        blank=True,
    )

    initiator = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="started_calls",
    )

    room_id = models.CharField(
        max_length=255,
        unique=True,
    )

    call_type = models.CharField(
        max_length=15,
        choices=CALL_TYPE,
    )

    call_scope = models.CharField(
        max_length=15,
        choices=CALL_SCOPE,
        default="private",
    )

    status = models.CharField(
        max_length=15,
        choices=CALL_STATUS,
        default="ringing",
        db_index=True,
    )

    end_reason = models.CharField(
        max_length=20,
        choices=END_REASON,
        blank=True,
        default="",
    )

    # CALL DELETION
    hidden_for = models.ManyToManyField(
        settings.AUTH_USER_MODEL,
        blank=True,
        related_name="hidden_calls",
    )

    is_deleted = models.BooleanField(
        default=False,
        db_index=True,
    )

    deleted_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    deleted_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="deleted_calls",
    )

    started_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    ended_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    ringing_expires_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    duration = models.PositiveIntegerField(
        default=0,
    )

    ended_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="ended_calls",
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
        db_index=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        ordering = ["-created_at"]

        indexes = [
            models.Index(
                fields=["status", "created_at"],
                name="call_status_created_idx",
            ),
            models.Index(
                fields=["initiator", "created_at"],
                name="call_initiator_created_idx",
            ),
        ]

    def __str__(self):
        return (
            f"{self.call_scope} "
            f"{self.call_type} call #{self.pk}"
        )

    @property
    def is_active(self):
        return self.status in ("ringing", "ongoing")

class CallParticipant(models.Model):

    CALL_PARTICIPANT_STATUS = (
        ("invited", "Invited"),
        ("ringing", "Ringing"),
        ("accepted", "Accepted"),
        ("joined", "Joined"),
        ("declined", "Declined"),
        ("missed", "Missed"),
        ("left", "Left"),
        ("removed", "Removed"),
        ("disconnected", "Disconnected"),
    )

    call = models.ForeignKey(
        Call,
        on_delete=models.CASCADE,
        related_name="participants",
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="call_participations",
    )

    status = models.CharField(
        max_length=15,
        choices=CALL_PARTICIPANT_STATUS,
        default="invited",
        db_index=True,
    )

    invited_at = models.DateTimeField(
        auto_now_add=True,
    )

    answered_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    joined_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    left_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    mic_on = models.BooleanField(
        default=True,
    )

    camera_on = models.BooleanField(
        default=False,
    )

    class Meta:
        ordering = ["invited_at"]

        constraints = [
            models.UniqueConstraint(
                fields=["call", "user"],
                name="unique_call_participant",
            ),
        ]

        indexes = [
            models.Index(
                fields=["user", "status"],
                name="call_user_status_idx",
            ),
            models.Index(
                fields=["call", "status"],
                name="call_part_status_idx",
            ),
        ]

    def __str__(self):
        return (
            f"{self.user} - "
            f"{self.call_id} - "
            f"{self.status}"
        )

class VoiceRoom(models.Model):
    ROOM_STATUS = (
        ("live", "Live"),
        ("ended", "Ended"),
        ("scheduled", "Scheduled"),
    )

    community = models.ForeignKey(
        "communities.Community",
        on_delete=models.CASCADE,
        related_name="voice_rooms",
        null=True,
        blank=True,
    )

    title = models.CharField(max_length=255)

    host = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="hosted_voice_rooms"
    )

    room_id = models.CharField(
        max_length=255,
        unique=True
    )

    status = models.CharField(
        max_length=20,
        choices=ROOM_STATUS,
        default="live"
    )

    started_at = models.DateTimeField(auto_now_add=True)

    ended_at = models.DateTimeField(
        null=True,
        blank=True
    )

    def __str__(self):
        return self.title

class VoiceRoomParticipant(models.Model):
    room = models.ForeignKey(
        VoiceRoom,
        on_delete=models.CASCADE,
        related_name="participants"
    )

    user = models.ForeignKey(User, on_delete=models.CASCADE, null=True, blank=True, related_name="voice_room_participations")

    joined_at = models.DateTimeField(auto_now_add=True)
    left_at = models.DateTimeField(
      null=True,
      blank=True
    )

    mic_on = models.BooleanField(default=True)

    speaker = models.BooleanField(default=False)

    class Meta:
        unique_together = ("room", "user")
