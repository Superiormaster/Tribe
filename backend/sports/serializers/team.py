from rest_framework import serializers

from .country import CountrySerializer
from sports.models import Player, PlayerTeam, Team
from .competition import CompetitionListSerializer


class TeamListSerializer(serializers.ModelSerializer):
    country = CountrySerializer(read_only=True)
  
    class Meta:
        model = Team
        fields = [
            "id",
            "provider_id",
            "name",
            "short_name",
            "code",
            "country",
            "logo_url",
            "country",
        ]


class TeamSerializer(serializers.ModelSerializer):
    country = CountrySerializer(read_only=True)
  
    class Meta:
        model = Team
        fields = [
            "id",
            "provider_id",
            "name",
            "short_name",
            "code",
            "country",
            "logo_url",
            "country",
            "founded_year",
            "venue_name",
            "venue_city",
            "venue_capacity",
            "venue_image_url",
            "is_active",
            "provider_data",
        ]

class TeamPlayerSerializer(serializers.ModelSerializer):
    """
    Player information together with team-specific details.
    """

    player_id = serializers.IntegerField(
        source="player.provider_id",
        read_only=True,
    )

    name = serializers.CharField(
        source="player.name",
        read_only=True,
    )

    photo_url = serializers.URLField(
        source="player.photo_url",
        read_only=True,
        allow_null=True,
    )

    nationality = serializers.CharField(
        source="player.nationality",
        read_only=True,
        allow_null=True,
    )

    age = serializers.IntegerField(
        source="player.age",
        read_only=True,
        allow_null=True,
    )

    injured = serializers.BooleanField(
        source="player.injured",
        read_only=True,
    )

    player_position = serializers.CharField(
        source="player.position",
        read_only=True,
        allow_null=True,
    )

    shirt_number = serializers.IntegerField(
        read_only=True,
        allow_null=True,
    )

    season_name = serializers.IntegerField(
        source="season.season",
        read_only=True,
        allow_null=True,
    )

    class Meta:
        model = PlayerTeam

        fields = [
            "id",
            "player_id",
            "name",
            "photo_url",
            "nationality",
            "age",
            "injured",
            "player_position",
            "position",
            "shirt_number",
            "is_current",
            "season_name",
        ]