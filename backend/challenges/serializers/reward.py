from rest_framework import serializers

from challenges.models import ChallengeReward


class ChallengeRewardSerializer(
    serializers.ModelSerializer
):
    class Meta:
        model = ChallengeReward

        fields = [
            "id",
            "result",
            "amount",
            "reward_type",
            "reference",
            "processed_at",
            "metadata",
        ]

        read_only_fields = [
            "id",
            "result",
            "amount",
            "reward_type",
            "reference",
            "processed_at",
            "metadata",
        ]