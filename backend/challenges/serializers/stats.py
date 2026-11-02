from rest_framework import serializers

from challenges.models import ChallengeStats


class ChallengeStatsSerializer(
    serializers.ModelSerializer
):
    win_rate = serializers.ReadOnlyField()
    prediction_accuracy = serializers.ReadOnlyField()

    class Meta:
        model = ChallengeStats

        fields = [
            "id",
            "game_type",
            "total_challenges",
            "completed_challenges",
            "wins",
            "losses",
            "draws",
            "total_points",
            "total_trbc_won",
            "total_trbc_spent",
            "current_streak",
            "best_streak",
            "prediction_attempts",
            "prediction_correct",
            "win_rate",
            "prediction_accuracy",
            "last_challenge_at",
        ]

        read_only_fields = fields