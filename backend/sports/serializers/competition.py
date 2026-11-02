from rest_framework import serializers

from sports.models import Competition, CompetitionSeason
from .country import CountrySerializer


class CompetitionListSerializer(serializers.ModelSerializer):
    country = CountrySerializer(read_only=True)

    class Meta:
        model = Competition
        fields = [
            "id",
            "provider_id",
            "name",
            "short_name",
            "type",
            "logo_url",
            "country",
            "is_popular",
            "is_active",
        ]


class CompetitionSerializer(serializers.ModelSerializer):
    country = CountrySerializer(read_only=True)

    class Meta:
        model = Competition
        fields = [
            "id",
            "provider_id",
            "name",
            "short_name",
            "type",
            "logo_url",
            "country",
            "provider_data",
            "is_popular",
            "is_active",
        ]


class CompetitionSeasonSerializer(serializers.ModelSerializer):
    class Meta:
        model = CompetitionSeason
        fields = [
            "id",
            "provider_id",
            "season",
            "name",
            "start_date",
            "end_date",
            "is_current",
        ]