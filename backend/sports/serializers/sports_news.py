from rest_framework import serializers

from sports.models import SportsNews


class SportsNewsTeamSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    name = serializers.CharField()
    shortName = serializers.CharField(
        source="short_name",
        allow_blank=True,
        required=False,
    )
    code = serializers.CharField(
        allow_blank=True,
        required=False,
    )
    logo = serializers.CharField(
        source="logo_url",
        allow_blank=True,
        required=False,
    )

    country = serializers.SerializerMethodField()
    countryCode = serializers.SerializerMethodField()

    def get_country(self, obj):
        return (
            obj.country.name
            if obj.country
            else None
        )

    def get_countryCode(self, obj):
        return (
            obj.country.code
            if obj.country
            else None
        )


class SportsNewsCompetitionSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    name = serializers.CharField()

    shortName = serializers.CharField(
        source="short_name",
        allow_blank=True,
        required=False,
    )

    logo = serializers.CharField(
        source="logo_url",
        allow_blank=True,
        required=False,
    )

    country = serializers.SerializerMethodField()
    countryCode = serializers.SerializerMethodField()

    def get_country(self, obj):
        return (
            obj.country.name
            if obj.country
            else None
        )

    def get_countryCode(self, obj):
        return (
            obj.country.code
            if obj.country
            else None
        )


class SportsNewsListSerializer(
    serializers.ModelSerializer
):

    team = SportsNewsTeamSerializer(
        read_only=True
    )

    competition = SportsNewsCompetitionSerializer(
        read_only=True
    )

    publishedAt = serializers.DateTimeField(
        source="published_at",
        read_only=True,
    )

    superiorNewsUrl = serializers.URLField(
        source="superior_news_url",
        read_only=True,
    )

    class Meta:
        model = SportsNews

        fields = [
            "id",
            "title",
            "slug",
            "excerpt",
            "image",
            "category",
            "tags",
            "team",
            "competition",
            "superiorNewsUrl",
            "publishedAt",
            "featured",
        ]

class SportsNewsMatchSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    provider_id = serializers.IntegerField(
        allow_null=True,
        required=False,
    )
    status = serializers.CharField(
        allow_blank=True,
        required=False,
    )
    kickoffAt = serializers.DateTimeField(
        source="kickoff_at",
        allow_null=True,
        required=False,
    )
    homeScore = serializers.IntegerField(
        source="home_score",
        allow_null=True,
        required=False,
    )
    awayScore = serializers.IntegerField(
        source="away_score",
        allow_null=True,
        required=False,
    )

class SportsNewsSerializer(
    SportsNewsListSerializer
):

    match = SportsNewsMatchSerializer(
        read_only=True
    )

    class Meta(SportsNewsListSerializer.Meta):

        fields = (
            SportsNewsListSerializer.Meta.fields
            + [
                "match",
            ]
        )

class AdminSportsNewsSerializer(
    serializers.ModelSerializer
):

    superiorNewsUrl = serializers.URLField(
        source="superior_news_url",
        required=False,
        allow_blank=True,
    )

    publishedAt = serializers.DateTimeField(
        source="published_at",
        read_only=True,
    )

    createdAt = serializers.DateTimeField(
        source="created_at",
        read_only=True,
    )

    updatedAt = serializers.DateTimeField(
        source="updated_at",
        read_only=True,
    )

    teamInfo = SportsNewsTeamSerializer(
        source="team",
        read_only=True,
    )

    competitionInfo = SportsNewsCompetitionSerializer(
        source="competition",
        read_only=True,
    )

    matchInfo = SportsNewsMatchSerializer(
        source="match",
        read_only=True,
    )

    class Meta:
        model = SportsNews

        fields = [
            "id",
            "title",
            "slug",
            "excerpt",
            "image",
            "category",
            "tags",

            # IDs — still used by your edit/create logic
            "team",
            "competition",
            "match",

            # Expanded objects — used for display
            "teamInfo",
            "competitionInfo",
            "matchInfo",

            "superiorNewsUrl",
            "status",
            "featured",
            "publishedAt",
            "author",
            "createdAt",
            "updatedAt",
        ]

        read_only_fields = [
            "id",
            "slug",
            "author",
            "publishedAt",
            "createdAt",
            "updatedAt",
            "teamInfo",
            "competitionInfo",
            "matchInfo",
        ]