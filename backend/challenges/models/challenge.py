from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models

from .base import TimeStampedModel, ZERO


class Challenge(TimeStampedModel):
    TYPE_FOOTBALL = "football"
    TYPE_TRIVIA = "trivia"
    TYPE_HEAD_TO_HEAD = "head_to_head"
    TYPE_SEASON = "season"
    TYPE_NEWS = "news"
    TYPE_ENTERTAINMENT = "entertainment"
    TYPE_TECH = "tech"
    TYPE_FINANCE = "finance"
    TYPE_GENERAL = "general"

    TYPE_CHOICES = [
        (TYPE_FOOTBALL, "Football"),
        (TYPE_TRIVIA, "Trivia"),
        (TYPE_HEAD_TO_HEAD, "Head to Head"),
        (TYPE_SEASON, "Season"),
        (TYPE_NEWS, "News"),
        (TYPE_ENTERTAINMENT, "Entertainment"),
        (TYPE_TECH, "Technology"),
        (TYPE_FINANCE, "Personal Finance"),
        (TYPE_GENERAL, "General Knowledge"),
    ]

    STATUS_DRAFT = "draft"
    STATUS_UPCOMING = "upcoming"
    STATUS_LIVE = "live"
    STATUS_COMPLETED = "completed"
    STATUS_CANCELLED = "cancelled"

    STATUS_CHOICES = [
        (STATUS_DRAFT, "Draft"),
        (STATUS_UPCOMING, "Upcoming"),
        (STATUS_LIVE, "Live"),
        (STATUS_COMPLETED, "Completed"),
        (STATUS_CANCELLED, "Cancelled"),
    ]

    DIFFICULTY_EASY = "easy"
    DIFFICULTY_MEDIUM = "medium"
    DIFFICULTY_HARD = "hard"

    DIFFICULTY_CHOICES = [
        (DIFFICULTY_EASY, "Easy"),
        (DIFFICULTY_MEDIUM, "Medium"),
        (DIFFICULTY_HARD, "Hard"),
    ]

    title = models.CharField(max_length=200)

    slug = models.SlugField(
        max_length=220,
        unique=True,
    )

    description = models.TextField(
        blank=True,
    )

    challenge_type = models.CharField(
        max_length=30,
        choices=TYPE_CHOICES,
        db_index=True,
    )

    season = models.ForeignKey(
        "challenges.ChallengeSeason",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="challenges",
    )
  
    headtoheadseason = models.ForeignKey(
        "challenges.HeadToHeadSeason",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="challenges",
    )

    difficulty = models.CharField(
        max_length=20,
        choices=DIFFICULTY_CHOICES,
        default=DIFFICULTY_MEDIUM,
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default=STATUS_DRAFT,
        db_index=True,
    )

    entry_fee = models.DecimalField(
        max_digits=24,
        decimal_places=8,
        default=ZERO,
        validators=[
            MinValueValidator(ZERO)
        ],
    )

    prize_pool = models.DecimalField(
        max_digits=24,
        decimal_places=8,
        default=ZERO,
        validators=[
            MinValueValidator(ZERO)
        ],
    )

    max_participants = models.PositiveIntegerField(
        null=True,
        blank=True,
    )

    min_participants = models.PositiveIntegerField(
        default=1,
    )

    awards_reputation = models.BooleanField(default=False)

    starts_at = models.DateTimeField()

    ends_at = models.DateTimeField()

    duration_seconds = models.PositiveIntegerField(
        null=True,
        blank=True,
    )

    scoring_config = models.JSONField(
        default=dict,
        blank=True,
    )

    prize_config = models.JSONField(
        default=dict,
        blank=True,
    )

    content_config = models.JSONField(
        default=dict,
        blank=True,
    )

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="created_challenges",
    )

    external_provider = models.CharField(
        max_length=50,
        blank=True,
    )

    external_id = models.CharField(
        max_length=150,
        blank=True,
    )

    metadata = models.JSONField(
        default=dict,
        blank=True,
    )

    class Meta:
        ordering = ["-starts_at"]
        indexes = [
            models.Index(
                fields=["status", "starts_at"]
            ),
            models.Index(
                fields=["challenge_type", "status"]
            ),
            models.Index(
                fields=["starts_at", "ends_at"]
            ),
        ]

    def __str__(self):
        return self.title