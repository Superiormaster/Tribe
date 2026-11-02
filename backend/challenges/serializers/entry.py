from rest_framework import serializers

from challenges.models import ChallengeEntry


class ChallengeEntrySerializer(
    serializers.ModelSerializer
):
    challenge_title = serializers.CharField(
        source="challenge.title",
        read_only=True,
    )

    challenge_type = serializers.CharField(
        source="challenge.challenge_type",
        read_only=True,
    )

    class Meta:
        model = ChallengeEntry

        fields = [
            "id",
            "challenge",
            "challenge_title",
            "challenge_type",
            "entry_fee",
            "status",
            "score",
            "rank",
            "correct_answers",
            "total_answers",
            "prize_amount",
            "joined_at",
            "completed_at",
        ]

        read_only_fields = [
            "id",
            "challenge",
            "challenge_title",
            "challenge_type",
            "entry_fee",
            "status",
            "score",
            "rank",
            "correct_answers",
            "total_answers",
            "prize_amount",
            "joined_at",
            "completed_at",
        ]