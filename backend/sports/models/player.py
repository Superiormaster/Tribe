from django.db import models


class Player(models.Model):
    provider_id = models.PositiveBigIntegerField(
        unique=True,
        db_index=True,
    )

    firstname = models.CharField(
        max_length=100,
        blank=True,
        null=True,
    )

    lastname = models.CharField(
        max_length=100,
        blank=True,
        null=True,
    )

    commonname = models.CharField(
        max_length=100,
        blank=True,
        null=True,
    )

    name = models.CharField(
        max_length=200,
    )

    age = models.PositiveIntegerField(
        null=True,
        blank=True,
    )

    birth_date = models.DateField(
        null=True,
        blank=True,
    )

    birth_place = models.CharField(
        max_length=200,
        blank=True,
        null=True,
    )

    birth_country = models.CharField(
        max_length=150,
        blank=True,
        null=True,
    )

    nationality = models.CharField(
        max_length=150,
        blank=True,
        null=True,
    )

    height = models.CharField(
        max_length=20,
        blank=True,
        null=True,
    )

    weight = models.CharField(
        max_length=20,
        blank=True,
        null=True,
    )

    position = models.CharField(
        max_length=50,
        blank=True,
        null=True,
    )

    number = models.PositiveIntegerField(
        null=True,
        blank=True,
    )

    photo_url = models.URLField(
        blank=True,
        null=True,
    )

    injured = models.BooleanField(
        default=False,
    )
  
    provider_data = models.JSONField(
        default=dict,
        blank=True,
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class PlayerTeam(models.Model):
    """
    Player-team relationship.

    A player can play for different teams
    throughout their career.
    """

    player = models.ForeignKey(
        Player,
        on_delete=models.CASCADE,
        related_name="team_history",
    )

    team = models.ForeignKey(
        "sports.Team",
        on_delete=models.CASCADE,
        related_name="players",
    )

    season = models.ForeignKey(
        "sports.CompetitionSeason",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="player_teams",
    )

    position = models.CharField(
        max_length=50,
        blank=True,
        null=True,
    )

    shirt_number = models.PositiveIntegerField(
        null=True,
        blank=True,
    )

    is_current = models.BooleanField(
        default=True,
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        indexes = [
            models.Index(
                fields=["team", "is_current"],
            ),
        ]
    
        constraints = [
            models.UniqueConstraint(
                fields=["player"],
                condition=models.Q(is_current=True),
                name="unique_current_team_per_player",
            ),
        ]

    def __str__(self):
        return f"{self.player.name} - {self.team.name}"

class PlayerSeasonStatistic(models.Model):
    """
    Competition-season statistics for a player.

    One player can have different statistics for different
    competitions and seasons.
    """

    player = models.ForeignKey(
        Player,
        on_delete=models.CASCADE,
        related_name="season_statistics",
    )

    team = models.ForeignKey(
        "sports.Team",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="player_statistics",
    )

    competition_season = models.ForeignKey(
        "sports.CompetitionSeason",
        on_delete=models.CASCADE,
        related_name="player_statistics",
    )

    appearances = models.PositiveIntegerField(
        null=True,
        blank=True,
    )

    minutes = models.PositiveIntegerField(
        null=True,
        blank=True,
    )

    goals = models.PositiveIntegerField(
        null=True,
        blank=True,
    )

    assists = models.PositiveIntegerField(
        null=True,
        blank=True,
    )

    shots = models.PositiveIntegerField(
        null=True,
        blank=True,
    )

    passes = models.PositiveIntegerField(
        null=True,
        blank=True,
    )

    tackles = models.PositiveIntegerField(
        null=True,
        blank=True,
    )

    duels = models.PositiveIntegerField(
        null=True,
        blank=True,
    )

    dribbles = models.PositiveIntegerField(
        null=True,
        blank=True,
    )

    fouls = models.PositiveIntegerField(
        null=True,
        blank=True,
    )

    yellow_cards = models.PositiveIntegerField(
        null=True,
        blank=True,
    )

    red_cards = models.PositiveIntegerField(
        null=True,
        blank=True,
    )

    penalties = models.PositiveIntegerField(
        null=True,
        blank=True,
    )

    rating = models.DecimalField(
        max_digits=4,
        decimal_places=2,
        null=True,
        blank=True,
    )

    provider_data = models.JSONField(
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
        ordering = [
            "-rating",
            "-goals",
            "-assists",
        ]

        constraints = [
            models.UniqueConstraint(
                fields=[
                    "player",
                    "competition_season",
                    "team",
                ],
                name="unique_player_competition_season_team_stats",
            ),
        ]

    def __str__(self):
        return (
            f"{self.player.name} - "
            f"{self.competition_season}"
        )

class TopScorer(models.Model):
    """
    Competition top scorer leaderboard.

    Each record connects a player to a team and a
    specific competition season.
    """

    player = models.ForeignKey(
        Player,
        on_delete=models.CASCADE,
        related_name="top_scorer_entries",
    )

    team = models.ForeignKey(
        "sports.Team",
        on_delete=models.CASCADE,
        related_name="top_scorers",
    )

    competition_season = models.ForeignKey(
        "sports.CompetitionSeason",
        on_delete=models.CASCADE,
        related_name="top_scorers",
    )

    rank = models.PositiveIntegerField(
        db_index=True,
    )

    goals = models.PositiveIntegerField(
        default=0,
    )

    assists = models.PositiveIntegerField(
        default=0,
    )

    appearances = models.PositiveIntegerField(
        null=True,
        blank=True,
    )

    minutes = models.PositiveIntegerField(
        null=True,
        blank=True,
    )

    penalty_goals = models.PositiveIntegerField(
        null=True,
        blank=True,
    )

    rating = models.DecimalField(
        max_digits=6,
        decimal_places=3,
        null=True,
        blank=True,
    )

    provider_data = models.JSONField(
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
        ordering = [
            "rank",
            "-goals",
            "-assists",
        ]

        constraints = [
            models.UniqueConstraint(
                fields=[
                    "player",
                    "team",
                    "competition_season",
                ],
                name="unique_top_scorer_player_team_season",
            ),
        ]

        indexes = [
            models.Index(
                fields=[
                    "competition_season",
                    "rank",
                ],
            ),
            models.Index(
                fields=[
                    "team",
                    "competition_season",
                ],
            ),
        ]

    def __str__(self):
        return (
            f"{self.rank}. {self.player.name} - "
            f"{self.competition_season}"
        )