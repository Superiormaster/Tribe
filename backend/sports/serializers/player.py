from rest_framework import serializers

from sports.models import (
    Player,
    PlayerSeasonStatistic,
)
from .competition import CompetitionListSerializer


class PlayerSeasonStatisticSerializer(
    serializers.ModelSerializer
):
    competition_id = serializers.IntegerField(
        source="competition_season.competition.provider_id",
        read_only=True,
    )

    competition = CompetitionListSerializer(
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

    team_id = serializers.IntegerField(
        source="team.provider_id",
        read_only=True,
        allow_null=True,
    )

    team_name = serializers.CharField(
        source="team.name",
        read_only=True,
        allow_null=True,
    )

    class Meta:
        model = PlayerSeasonStatistic

        fields = [
            "id",
            "competition_id",
            "competition_name",
            "competition",
            "season",
            "team_id",
            "team_name",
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


class PlayerListSerializer(
    serializers.ModelSerializer
):

    statistics = serializers.SerializerMethodField()
    competition = CompetitionListSerializer(
        read_only=True,
    )

    class Meta:
        model = Player

        fields = [
            "id",
            "provider_id",
            "name",
            "competition",
            "firstname",
            "lastname",
            "commonname",
            "photo_url",
            "position",
            "number",
            "nationality",
            "age",
            "injured",
            "statistics",
        ]

    def get_statistics(self, obj):
        return PlayerSeasonStatisticSerializer(
            obj.season_statistics.all(),
            many=True,
        ).data


class PlayerSerializer(
    serializers.ModelSerializer
):

    statistics = serializers.SerializerMethodField()

    class Meta:
        model = Player

        fields = [
            "id",
            "provider_id",
            "name",
            "firstname",
            "lastname",
            "commonname",
            "photo_url",
            "position",
            "number",
            "nationality",
            "age",
            "height",
            "weight",
            "birth_date",
            "birth_place",
            "birth_country",
            "injured",
            "statistics",
        ]

    def get_statistics(self, obj):
        return PlayerSeasonStatisticSerializer(
            obj.season_statistics.all(),
            many=True,
        ).data