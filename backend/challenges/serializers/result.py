from rest_framework import serializers

from challenges.models import ChallengeResult


class ChallengeResultSerializer(
    serializers.ModelSerializer
):
    challenge_title = serializers.CharField(
        source="entry.challenge.title",
        read_only=True,
    )

    challenge_type = serializers.CharField(
        source="entry.challenge.challenge_type",
        read_only=True,
    )

    class Meta:
        model = ChallengeResult

        fields = [
            "id",
            "entry",
            "challenge_title",
            "challenge_type",
            "result",
            "score",
            "rank",
            "prize_amount",
            "reputation_points",
            "settled_at",
            "metadata",
        ]

        read_only_fields = [
            "id",
            "entry",
            "challenge_title",
            "challenge_type",
            "result",
            "score",
            "rank",
            "prize_amount",
            "reputation_points",
            "settled_at",
            "metadata",
        ]