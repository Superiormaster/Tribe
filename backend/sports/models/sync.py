from django.db import models


class SportsSyncCheckpoint(models.Model):
    """
    Persistent progress tracking for sports synchronization jobs.

    Supports:
    - Competition-specific jobs
    - Competition-season jobs
    - Global jobs
    - Paginated jobs

    Examples:
        standings: competition 39, season 2024
        players: competition 39, season 2024
        countries: global
        catalog: global
    """

    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        RUNNING = "running", "Running"
        COMPLETED = "completed", "Completed"
        FAILED = "failed", "Failed"

    # --------------------------------------------------
    # JOB IDENTIFICATION
    # --------------------------------------------------

    job = models.CharField(
        max_length=50,
        db_index=True,
        help_text=(
            "Examples: standings, players, top_scorers, "
            "top_assists, catalog, countries."
        ),
    )

    provider = models.CharField(
        max_length=50,
        default="api_football",
        db_index=True,
    )

    # Identifies the particular unit of work.
    #
    # Examples:
    # competition:39:season:2024
    # global
    #
    # This allows global jobs and competition jobs
    # to use the same checkpoint model.

    scope_key = models.CharField(
        max_length=150,
    )

    # --------------------------------------------------
    # OPTIONAL COMPETITION RELATIONSHIPS
    # --------------------------------------------------

    competition = models.ForeignKey(
        "sports.Competition",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="sync_checkpoints",
    )

    season = models.ForeignKey(
        "sports.CompetitionSeason",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="sync_checkpoints",
    )

    # --------------------------------------------------
    # PROGRESS
    # --------------------------------------------------

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
        db_index=True,
    )

    page = models.PositiveIntegerField(
        default=1,
        help_text="Current page for paginated synchronization.",
    )

    total_pages = models.PositiveIntegerField(
        default=0,
    )

    attempts = models.PositiveIntegerField(
        default=0,
    )

    records_synced = models.PositiveIntegerField(
        default=0,
    )

    # Additional job-specific progress information.
    metadata = models.JSONField(
        default=dict,
        blank=True,
    )

    # --------------------------------------------------
    # ERROR TRACKING
    # --------------------------------------------------

    last_error = models.TextField(
        blank=True,
        default="",
    )

    # --------------------------------------------------
    # TIMESTAMPS
    # --------------------------------------------------

    started_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    completed_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    last_attempt_at = models.DateTimeField(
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
        ordering = [
            "job",
            "competition__name",
            "season__season",
        ]

        constraints = [
            models.UniqueConstraint(
                fields=[
                    "provider",
                    "job",
                    "scope_key",
                ],
                name="unique_sports_sync_checkpoint",
            ),
        ]

        indexes = [
            models.Index(
                fields=[
                    "job",
                    "status",
                ],
            ),
            models.Index(
                fields=[
                    "competition",
                    "season",
                    "job",
                ],
            ),
        ]

    def __str__(self):
        return (
            f"{self.provider} - "
            f"{self.job} - "
            f"{self.scope_key} - "
            f"{self.status}"
        )