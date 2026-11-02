from rest_framework import serializers

from sports.models import (
    Player,
    Team,
    TopScorer,
    PlayerSeasonStatistic,
)


class LeaderboardPlayerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Player
        fields = [
            "id",
            "provider_id",
            "name",
            "firstname",
            "lastname",
            "photo_url",
            "nationality",
            "age",
            "position",
        ]


class LeaderboardTeamSerializer(serializers.ModelSerializer):
    class Meta:
        model = Team
        fields = [
            "id",
            "provider_id",
            "name",
            "logo_url",
        ]


class TopScorerSerializer(serializers.ModelSerializer):
    player = LeaderboardPlayerSerializer(read_only=True)
    team = LeaderboardTeamSerializer(read_only=True)

    competition_id = serializers.IntegerField(
        source="competition_season.competition.provider_id",
        read_only=True,
    )

    competition_name = serializers.CharField(
        source="competition_season.competition.name",
        read_only=True,
    )

    season = serializers.IntegerField(
        source="competition_season.season",
        read_only=True,
    )

    class Meta:
        model = TopScorer
        fields = [
            "id",
            "rank",
            "player",
            "team",
            "competition_id",
            "competition_name",
            "season",
            "goals",
            "assists",
            "appearances",
            "minutes",
            "penalty_goals",
            "rating",
        ]


class TopAssistSerializer(serializers.ModelSerializer):
    player = LeaderboardPlayerSerializer(read_only=True)
    team = LeaderboardTeamSerializer(read_only=True)

    competition_id = serializers.IntegerField(
        source="competition_season.competition.provider_id",
        read_only=True,
    )

    competition_name = serializers.CharField(
        source="competition_season.competition.name",
        read_only=True,
    )

    season = serializers.IntegerField(
        source="competition_season.season",
        read_only=True,
    )

    class Meta:
        model = PlayerSeasonStatistic
        fields = [
            "id",
            "player",
            "team",
            "competition_id",
            "competition_name",
            "season",
            "appearances",
            "minutes",
            "goals",
            "assists",
            "shots",
            "passes",
            "tackles",
            "duels",
            "dribbles",
            "fouls",
            "yellow_cards",
            "red_cards",
            "penalties",
            "rating",
        ]