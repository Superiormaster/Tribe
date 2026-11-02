from decimal import Decimal

from django.conf import settings
from django.core.validators import MinValueValidator, MaxValueValidator
from django.db import models


ZERO = Decimal("0.00000000")


class HeadToHeadMatch(models.Model):
    STATUS_WAITING = "waiting"
    STATUS_READY = "ready"
    STATUS_LIVE = "live"
    STATUS_COMPLETED = "completed"
    STATUS_CANCELLED = "cancelled"
    STATUS_EXPIRED = "expired"

    STATUS_CHOICES = (
        (STATUS_WAITING, "Waiting"),
        (STATUS_READY, "Ready"),
        (STATUS_LIVE, "Live"),
        (STATUS_COMPLETED, "Completed"),
        (STATUS_CANCELLED, "Cancelled"),
        (STATUS_EXPIRED, "Expired"),
    )

    MODE_INSTANT = "instant"
    MODE_ASYNC = "async"

    MODE_CHOICES = (
        (MODE_INSTANT, "Instant"),
        (MODE_ASYNC, "Async"),
    )

    challenge = models.ForeignKey(
        "challenges.Challenge",
        on_delete=models.CASCADE,
        related_name="head_to_head_matches",
    )

    player_one = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="head_to_head_matches_as_player_one",
    )

    player_two = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="head_to_head_matches_as_player_two",
        null=True,
        blank=True,
    )

    season = models.ForeignKey(
        "challenges.HeadToHeadSeason",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="matches",
    )

    mode = models.CharField(
        max_length=20,
        choices=MODE_CHOICES,
        default=MODE_INSTANT,
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default=STATUS_WAITING,
        db_index=True,
    )

    entry_fee = models.DecimalField(
        max_digits=24,
        decimal_places=8,
        default=ZERO,
        validators=[
            MinValueValidator(Decimal("0"))
        ],
    )

    player_one_score = models.DecimalField(
        max_digits=24,
        decimal_places=4,
        default=ZERO,
    )

    player_two_score = models.DecimalField(
        max_digits=24,
        decimal_places=4,
        default=ZERO,
    )

    current_round = models.PositiveIntegerField(
        default=0,
    )

    total_rounds = models.PositiveIntegerField(
        default=3,
    )

    winner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="head_to_head_wins",
        null=True,
        blank=True,
    )

    player_one_entry = models.ForeignKey(
        "challenges.ChallengeEntry",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="head_to_head_player_one_matches",
    )

    player_two_entry = models.ForeignKey(
        "challenges.ChallengeEntry",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="head_to_head_player_two_matches",
    )

    scheduled_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    settled_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    duration_seconds = models.PositiveIntegerField(
        default=180,
        validators=[
            MinValueValidator(60),
            MaxValueValidator(3600),
        ],
    )

    season_day = models.PositiveIntegerField(
        null=True,
        blank=True,
    )

    started_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    completed_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    expires_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    metadata = models.JSONField(
        default=dict,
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
        indexes = [
            models.Index(
                fields=["status", "-created_at"],
            ),
            models.Index(
                fields=["player_one", "-created_at"],
            ),
            models.Index(
                fields=["player_two", "-created_at"],
            ),
        ]

    def __str__(self):
        return (
            f"HeadToHeadMatch("
            f"{self.player_one_id} vs "
            f"{self.player_two_id})"
        )

    @property
    def is_finished(self):
        return self.status in (
            self.STATUS_COMPLETED,
            self.STATUS_CANCELLED,
            self.STATUS_EXPIRED,
        )

    def get_player_score(self, user_id):
        if user_id == self.player_one_id:
            return self.player_one_score

        if user_id == self.player_two_id:
            return self.player_two_score

        return None

    def add_score(self, user_id, points):
        points = Decimal(points)

        if user_id == self.player_one_id:
            self.player_one_score += points
            return

        if user_id == self.player_two_id:
            self.player_two_score += points
            return

        raise ValueError(
            "User is not a participant in this match."
        )


class HeadToHeadRound(models.Model):
    TYPE_SIGNAL = "signal"
    TYPE_MEMORY = "memory"
    TYPE_SHIFT = "shift"

    ROUND_TYPE_CHOICES = (
        (TYPE_SIGNAL, "Tribe Signal"),
        (TYPE_MEMORY, "Tribe Memory"),
        (TYPE_SHIFT, "Tribe Shift"),
    )

    STATUS_PENDING = "pending"
    STATUS_ACTIVE = "active"
    STATUS_COMPLETED = "completed"
    STATUS_EXPIRED = "expired"

    STATUS_CHOICES = (
        (STATUS_PENDING, "Pending"),
        (STATUS_ACTIVE, "Active"),
        (STATUS_COMPLETED, "Completed"),
        (STATUS_EXPIRED, "Expired"),
    )

    match = models.ForeignKey(
        HeadToHeadMatch,
        on_delete=models.CASCADE,
        related_name="rounds",
    )

    round_type = models.CharField(
        max_length=20,
        choices=ROUND_TYPE_CHOICES,
    )

    round_number = models.PositiveIntegerField()

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default=STATUS_PENDING,
        db_index=True,
    )

    state = models.JSONField(
        default=dict,
        blank=True,
    )

    winner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="head_to_head_round_wins",
        null=True,
        blank=True,
    )

    player_one_score = models.DecimalField(
        max_digits=24,
        decimal_places=4,
        default=ZERO,
    )

    player_two_score = models.DecimalField(
        max_digits=24,
        decimal_places=4,
        default=ZERO,
    )

    started_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    ends_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    completed_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    metadata = models.JSONField(
        default=dict,
        blank=True,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        ordering = ["round_number"]
        constraints = [
            models.UniqueConstraint(
                fields=[
                    "match",
                    "round_number",
                ],
                name="unique_head_to_head_round",
            ),
        ]
        indexes = [
            models.Index(
                fields=[
                    "match",
                    "status",
                ],
            ),
        ]

    def __str__(self):
        return (
            f"{self.match_id}: "
            f"Round {self.round_number} "
            f"({self.round_type})"
        )


class HeadToHeadAction(models.Model):
    ACTION_SOLVE = "solve"
    ACTION_SIGNAL = "signal"
    ACTION_SELECT = "select"
    ACTION_CONFIRM = "confirm"
    ACTION_RISK = "risk"
    ACTION_SAFE = "safe"

    ACTION_CHOICES = (
        (ACTION_SOLVE, "Solve"),
        (ACTION_SIGNAL, "Signal"),
        (ACTION_SELECT, "Select"),
        (ACTION_CONFIRM, "Confirm"),
        (ACTION_RISK, "Risk"),
        (ACTION_SAFE, "Safe"),
    )

    match = models.ForeignKey(
        HeadToHeadMatch,
        on_delete=models.CASCADE,
        related_name="actions",
    )

    round = models.ForeignKey(
        HeadToHeadRound,
        on_delete=models.CASCADE,
        related_name="actions",
    )

    player = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="head_to_head_actions",
    )

    action = models.CharField(
        max_length=30,
        choices=ACTION_CHOICES,
    )

    action_key = models.CharField(
        max_length=100,
        blank=True,
    )

    value = models.JSONField(
        default=dict,
        blank=True,
    )

    result = models.JSONField(
        default=dict,
        blank=True,
    )

    request_id = models.CharField(
        max_length=64,
    )

    points_awarded = models.DecimalField(
        max_digits=24,
        decimal_places=4,
        default=ZERO,
    )

    timestamp = models.DateTimeField(
        auto_now_add=True,
        db_index=True,
    )

    metadata = models.JSONField(
        default=dict,
        blank=True,
    )

    class Meta:
        ordering = ["timestamp", "id"]
    
        indexes = [
            models.Index(
                fields=[
                    "round",
                    "player",
                ],
            ),
            models.Index(
                fields=[
                    "match",
                    "player",
                ],
            ),
        ]
    
        constraints = [
            models.UniqueConstraint(
                fields=[
                    "round",
                    "player",
                    "request_id",
                ],
                name="unique_head_to_head_action_request",
            ),
        ]

    def __str__(self):
        return (
            f"{self.player_id} "
            f"{self.action} "
            f"round={self.round_id}"
        )