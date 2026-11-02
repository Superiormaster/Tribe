from decimal import Decimal

from django.conf import settings
from django.core.validators import (
    MaxValueValidator,
    MinValueValidator,
)
from django.db import models

from .base import ZERO
from wallets.tribe_coins.models import TribeCoinTransaction

class HeadToHeadSeason(models.Model):
    STATUS_DRAFT = "draft"
    STATUS_OPEN = "open"
    STATUS_LIVE = "live"
    STATUS_COMPLETED = "completed"
    STATUS_CANCELLED = "cancelled"

    STATUS_CHOICES = (
        (STATUS_DRAFT, "Draft"),
        (STATUS_OPEN, "Open"),
        (STATUS_LIVE, "Live"),
        (STATUS_COMPLETED, "Completed"),
        (STATUS_CANCELLED, "Cancelled"),
    )

    FORMAT_ROUND_ROBIN = "round_robin"
    FORMAT_SWISS = "swiss"

    FORMAT_CHOICES = (
        (FORMAT_ROUND_ROBIN, "Round Robin"),
        (FORMAT_SWISS, "Swiss"),
    )

    FREQUENCY_ONE = "one_per_day"
    FREQUENCY_TWO = "two_per_day"
    FREQUENCY_THREE = "three_per_day"

    FREQUENCY_CHOICES = (
        (FREQUENCY_ONE, "One match per day"),
        (FREQUENCY_TWO, "Two matches per day"),
        (FREQUENCY_THREE, "Three matches per day"),
    )

    WIN_POINTS = 3
    DRAW_POINTS = 1
    LOSS_POINTS = 0

    title = models.CharField(
        max_length=150,
    )

    description = models.TextField(
        blank=True,
    )

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="created_head_to_head_seasons",
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default=STATUS_DRAFT,
        db_index=True,
    )

    format = models.CharField(
        max_length=20,
        choices=FORMAT_CHOICES,
        default=FORMAT_ROUND_ROBIN,
    )

    game_types = models.JSONField(
        default=list,
        blank=True,
    )

    challenge = models.OneToOneField(
        "challenges.Challenge",
        on_delete=models.PROTECT,
        related_name="head_to_head_season",
        null=True,
        blank=True,
    )

    min_players = models.PositiveIntegerField(
        default=2,
        validators=[
            MinValueValidator(1),
            MaxValueValidator(20),
        ],
    )

    max_players = models.PositiveIntegerField(
        validators=[
            MinValueValidator(1),
            MaxValueValidator(20),
        ],
    )

    starts_at = models.DateTimeField()

    ends_at = models.DateTimeField()

    entry_fee = models.DecimalField(
        max_digits=24,
        decimal_places=8,
        default=ZERO,
        validators=[
            MinValueValidator(Decimal("0")),
        ],
    )

    reward_pool = models.DecimalField(
        max_digits=24,
        decimal_places=8,
        default=ZERO,
        validators=[
            MinValueValidator(Decimal("0")),
        ],
    )

    matches_per_day = models.PositiveSmallIntegerField(
        default=1,
        validators=[
            MinValueValidator(1),
            MaxValueValidator(3),
        ],
    )

    duration_seconds = models.PositiveIntegerField(
        default=180,
        validators=[
            MinValueValidator(60),
            MaxValueValidator(3600),
        ],
    )

    fixture_timezone = models.CharField(
        max_length=64,
        default="Africa/Lagos",
    )

    allow_direct_challenges = models.BooleanField(
        default=True,
    )

    one_match_per_opponent = models.BooleanField(
        default=True,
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
                fields=["status", "starts_at"],
            ),
            models.Index(
                fields=["status", "ends_at"],
            ),
        ]

    def __str__(self):
        return self.title

    @property
    def is_open(self):
        return self.status == self.STATUS_OPEN

    @property
    def is_live(self):
        return self.status == self.STATUS_LIVE

    @property
    def is_finished(self):
        return self.status in (
            self.STATUS_COMPLETED,
            self.STATUS_CANCELLED,
        )

class HeadToHeadSeasonPlayer(models.Model):
    STATUS_ACTIVE = "active"
    STATUS_WITHDRAWN = "withdrawn"
    STATUS_COMPLETED = "completed"

    STATUS_CHOICES = (
        (STATUS_ACTIVE, "Active"),
        (STATUS_WITHDRAWN, "Withdrawn"),
        (STATUS_COMPLETED, "Completed"),
    )

    season = models.ForeignKey(
        HeadToHeadSeason,
        on_delete=models.CASCADE,
        related_name="players",
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="head_to_head_season_entries",
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default=STATUS_ACTIVE,
        db_index=True,
    )

    matches_scheduled = models.PositiveIntegerField(
        default=0,
    )

    matches_played = models.PositiveIntegerField(
        default=0,
    )

    matches_missed = models.PositiveIntegerField(
        default=0,
    )

    wins = models.PositiveIntegerField(
        default=0,
    )

    draws = models.PositiveIntegerField(
        default=0,
    )

    losses = models.PositiveIntegerField(
        default=0,
    )

    points = models.DecimalField(
        max_digits=24,
        decimal_places=4,
        default=ZERO,
    )

    score_for = models.DecimalField(
        max_digits=24,
        decimal_places=4,
        default=ZERO,
    )

    score_against = models.DecimalField(
        max_digits=24,
        decimal_places=4,
        default=ZERO,
    )

    trbc_earned = models.DecimalField(
        max_digits=24,
        decimal_places=8,
        default=ZERO,
    )

    rank = models.PositiveIntegerField(
        null=True,
        blank=True,
    )

    joined_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["season", "user"],
                name="unique_head_to_head_season_player",
            ),
        ]

        indexes = [
            models.Index(
                fields=[
                    "season",
                    "-points",
                    "-score_for",
                ],
            ),
            models.Index(
                fields=[
                    "season",
                    "user",
                ],
            ),
        ]

class HeadToHeadSeasonReward(models.Model):
    season = models.ForeignKey(
        HeadToHeadSeason,
        on_delete=models.CASCADE,
        related_name="rewards",
    )

    player = models.ForeignKey(
        HeadToHeadSeasonPlayer,
        on_delete=models.PROTECT,
        related_name="rewards",
    )

    rank = models.PositiveIntegerField()

    amount = models.DecimalField(
        max_digits=24,
        decimal_places=8,
    )

    transaction = models.OneToOneField(
        TribeCoinTransaction,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="head_to_head_season_reward",
    )

    reference = models.CharField(
        max_length=120,
        unique=True,
        db_index=True,
    )

    processed_at = models.DateTimeField(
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

class HeadToHeadSeasonFixture(models.Model):
    STATUS_SCHEDULED = "scheduled"
    STATUS_READY = "ready"
    STATUS_COMPLETED = "completed"
    STATUS_MISSED = "missed"
    STATUS_CANCELLED = "cancelled"

    STATUS_CHOICES = (
        (STATUS_SCHEDULED, "Scheduled"),
        (STATUS_READY, "Ready"),
        (STATUS_COMPLETED, "Completed"),
        (STATUS_MISSED, "Missed"),
        (STATUS_CANCELLED, "Cancelled"),
    )

    season = models.ForeignKey(
        HeadToHeadSeason,
        on_delete=models.CASCADE,
        related_name="fixtures",
    )

    player_one = models.ForeignKey(
        HeadToHeadSeasonPlayer,
        on_delete=models.PROTECT,
        related_name="fixtures_as_player_one",
    )

    player_two = models.ForeignKey(
        HeadToHeadSeasonPlayer,
        on_delete=models.PROTECT,
        related_name="fixtures_as_player_two",
    )

    match = models.OneToOneField(
        "challenges.HeadToHeadMatch",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="season_fixture",
    )

    season_day = models.PositiveIntegerField()

    fixture_number = models.PositiveIntegerField()

    game_type = models.CharField(
        max_length=20,
    )

    scheduled_at = models.DateTimeField()

    expires_at = models.DateTimeField()

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default=STATUS_SCHEDULED,
        db_index=True,
    )

    player_one_points = models.DecimalField(
        max_digits=8,
        decimal_places=2,
        default=ZERO,
    )

    player_two_points = models.DecimalField(
        max_digits=8,
        decimal_places=2,
        default=ZERO,
    )

    player_low_id = models.PositiveBigIntegerField()
    player_high_id = models.PositiveBigIntegerField()

    winner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="head_to_head_season_fixture_wins",
    )

    completed_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    metadata = models.JSONField(
        default=dict,
        blank=True,
    )

    pair_key = models.CharField(
        max_length=100,
        editable=False,
        db_index=True,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        ordering = [
            "season_day",
            "fixture_number",
        ]

        constraints = [
            models.UniqueConstraint(
                fields=[
                    "season",
                    "season_day",
                    "fixture_number",
                ],
                name="unique_season_fixture_number",
            ),

            models.UniqueConstraint(
                fields=[
                    "season",
                    "pair_key",
                ],
                name="unique_season_player_pair",
            ),
        ]

        indexes = [
            models.Index(
                fields=[
                    "season",
                    "season_day",
                    "status",
                ],
            ),
            models.Index(
                fields=[
                    "player_one",
                    "status",
                ],
            ),
            models.Index(
                fields=[
                    "player_two",
                    "status",
                ],
            ),
        ]
