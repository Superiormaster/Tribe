from rest_framework import serializers

from sports.models import (
    Team,
    Competition,
    Match,
    Player,
    SportsNews,
)


class SearchTeamSerializer(serializers.ModelSerializer):
    country = serializers.SerializerMethodField()

    class Meta:
        model = Team
        fields = [
            "id",
            "provider_id",
            "name",
            "short_name",
            "code",
            "logo_url",
            "country",
            "is_active",
        ]

    def get_country(self, obj):
        if not obj.country:
            return None

        return {
            "id": obj.country.id,
            "name": obj.country.name,
            "code": obj.country.code,
            "flag_url": obj.country.flag_url,
        }


class SearchCompetitionSerializer(serializers.ModelSerializer):
    country = serializers.SerializerMethodField()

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

    def get_country(self, obj):
        if not obj.country:
            return None

        return {
            "id": obj.country.id,
            "name": obj.country.name,
            "code": obj.country.code,
            "flag_url": obj.country.flag_url,
        }


class SearchMatchTeamSerializer(serializers.ModelSerializer):

    class Meta:
        model = Team
        fields = [
            "id",
            "provider_id",
            "name",
            "short_name",
            "logo_url",
        ]


class SearchMatchCompetitionSerializer(serializers.ModelSerializer):
    country = serializers.SerializerMethodField()

    class Meta:
        model = Competition
        fields = [
            "id",
            "provider_id",
            "name",
            "short_name",
            "logo_url",
            "country",
        ]

    def get_country(self, obj):
        if not obj.country:
            return None

        return {
            "name": obj.country.name,
            "code": obj.country.code,
            "flag_url": obj.country.flag_url,
        }


class SearchMatchSerializer(serializers.ModelSerializer):
    home_team = SearchMatchTeamSerializer(read_only=True)
    away_team = SearchMatchTeamSerializer(read_only=True)

    competition = SearchMatchCompetitionSerializer(read_only=True)

    class Meta:
        model = Match
        fields = [
            "id",
            "provider_id",
            "home_team",
            "away_team",
            "competition",
            "kickoff_at",
            "status",
            "status_short",
            "status_long",
            "is_live",
            "is_finished",
            "is_postponed",
            "home_score",
            "away_score",
            "home_half_score",
            "away_half_score",
            "round_name",
            "venue_name",
            "venue_city",
            "match_type",
        ]


class SearchPlayerTeamSerializer(serializers.ModelSerializer):

    class Meta:
        model = Team
        fields = [
            "id",
            "provider_id",
            "name",
            "logo_url",
        ]


class SearchPlayerSerializer(serializers.ModelSerializer):
    current_team = serializers.SerializerMethodField()

    class Meta:
        model = Player
        fields = [
            "id",
            "provider_id",
            "name",
            "firstname",
            "lastname",
            "commonname",
            "age",
            "nationality",
            "position",
            "number",
            "photo_url",
            "injured",
            "current_team",
        ]

    def get_current_team(self, obj):
        relationship = (
            obj.team_history
            .filter(is_current=True)
            .select_related("team")
            .first()
        )

        if not relationship:
            return None

        return SearchPlayerTeamSerializer(
            relationship.team
        ).data


class SearchSportsNewsSerializer(serializers.ModelSerializer):
    team = SearchTeamSerializer(read_only=True)
    competition = SearchCompetitionSerializer(read_only=True)

    match = serializers.SerializerMethodField()

    class Meta:
        model = SportsNews
        fields = [
            "id",
            "title",
            "slug",
            "excerpt",
            "superior_news_url",
            "image",
            "category",
            "tags",
            "team",
            "competition",
            "match",
            "featured",
            "published_at",
        ]

    def get_match(self, obj):
        if not obj.match:
            return None

        return {
            "id": obj.match.id,
            "provider_id": obj.match.provider_id,
            "status": obj.match.status,
            "kickoff_at": obj.match.kickoff_at,
        }