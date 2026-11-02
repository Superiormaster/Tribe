from django.db import models
from django.utils import timezone


class SportsCacheEntry(models.Model):
    """
    Persistent cache metadata for sports-provider data.

    Redis should be used for the actual high-speed cache.

    This model tells us:
        - what was cached
        - where it came from
        - when it was fetched
        - when it expires
        - whether it needs refreshing
    """

    class CacheType(models.TextChoices):
        MATCHES = "matches", "Matches"
        LIVE_MATCHES = "live_matches", "Live Matches"
        MATCH = "match", "Match"
        EVENTS = "events", "Match Events"
        LINEUPS = "lineups", "Lineups"
        STATISTICS = "statistics", "Statistics"
        STANDINGS = "standings", "Standings"
        TEAMS = "teams", "Teams"
        TEAM = "team", "Team"
        PLAYERS = "players", "Players"
        PLAYER = "player", "Player"
        COMPETITIONS = "competitions", "Competitions"
        COMPETITION = "competition", "Competition"
        NEWS = "news", "Sports News"

    cache_key = models.CharField(
        max_length=500,
        unique=True,
        db_index=True,
    )

    cache_type = models.CharField(
        max_length=50,
        choices=CacheType.choices,
        db_index=True,
    )

    provider = models.CharField(
        max_length=100,
        db_index=True,
    )

    competition_id = models.PositiveBigIntegerField(
        null=True,
        blank=True,
        db_index=True,
    )

    team_id = models.PositiveBigIntegerField(
        null=True,
        blank=True,
        db_index=True,
    )

    match_id = models.PositiveBigIntegerField(
        null=True,
        blank=True,
        db_index=True,
    )

    player_id = models.PositiveBigIntegerField(
        null=True,
        blank=True,
        db_index=True,
    )

    season = models.PositiveIntegerField(
        null=True,
        blank=True,
        db_index=True,
    )

    fetched_at = models.DateTimeField(
        db_index=True,
    )

    expires_at = models.DateTimeField(
        db_index=True,
    )

    last_hit_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    # Number of times the cache was successfully served.
    hit_count = models.PositiveBigIntegerField(
        default=0,
    )

    endpoint = models.CharField(
        max_length=500,
        blank=True,
        null=True,
    )

    request_params = models.JSONField(
        default=dict,
        blank=True,
    )

    response_hash = models.CharField(
        max_length=128,
        blank=True,
        null=True,
    )

    is_valid = models.BooleanField(
        default=True,
        db_index=True,
    )

    refresh_required = models.BooleanField(
        default=False,
        db_index=True,
    )

    # Number of provider requests that failed while
    # refreshing this cache.
    refresh_failures = models.PositiveIntegerField(
        default=0,
    )

    last_refresh_error = models.TextField(
        blank=True,
        null=True,
    )

    snapshot = models.JSONField(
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
        ordering = ["-updated_at"]

        indexes = [
            models.Index(
                fields=[
                    "cache_type",
                    "expires_at",
                ]
            ),
            models.Index(
                fields=[
                    "provider",
                    "cache_type",
                ]
            ),
            models.Index(
                fields=[
                    "refresh_required",
                    "expires_at",
                ]
            ),
            models.Index(
                fields=[
                    "match_id",
                    "cache_type",
                ]
            ),
            models.Index(
                fields=[
                    "competition_id",
                    "season",
                    "cache_type",
                ]
            ),
        ]

    def __str__(self):
        return self.cache_key

    @property
    def is_expired(self):
        from django.utils import timezone

        return timezone.now() >= self.expires_at

class SportsProviderUsage(models.Model):
    """
    Persistent daily usage tracking for external sports providers.

    This protects Tribe from exhausting the provider's daily quota.
    """

    provider = models.CharField(
        max_length=100,
        db_index=True,
    )

    date = models.DateField(
        db_index=True,
    )

    request_count = models.PositiveIntegerField(
        default=0,
    )

    internal_limit = models.PositiveIntegerField(
        default=95,
    )

    provider_limit = models.PositiveIntegerField(
        null=True,
        blank=True,
    )

    last_request_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    last_remaining = models.IntegerField(
        null=True,
        blank=True,
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["provider", "date"],
                name="unique_sports_provider_usage_day",
            )
        ]

        indexes = [
            models.Index(
                fields=["provider", "date"],
            ),
        ]

    def __str__(self):
        return (
            f"{self.provider} "
            f"{self.date} "
            f"{self.request_count}/"
            f"{self.internal_limit}"
        )

    @property
    def remaining_internal(self):
        return max(
            self.internal_limit - self.request_count,
            0,
        )

    @property
    def limit_reached(self):
        return (
            self.request_count >= self.internal_limit
        )
