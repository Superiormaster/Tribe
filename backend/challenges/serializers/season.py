from rest_framework import serializers

from challenges.models import (
    ChallengeSeason,
)


class ChallengeSeasonSerializer(
    serializers.ModelSerializer
):
    class Meta:
        model = ChallengeSeason

        fields = [
            "id",
            "name",
            "slug",
            "starts_at",
            "ends_at",
            "status",
            "metadata",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "status",
            "created_at",
            "updated_at",
        ]