from rest_framework import serializers

from wallets.models import MonetizationGoal


# ============================================================
# MONETIZATION GOALS
# ============================================================


class MonetizationGoalSerializer(
    serializers.ModelSerializer
):
    """
    Creator monetization goal.
    """

    progress_percentage = (
        serializers.SerializerMethodField()
    )

    remaining_amount = (
        serializers.SerializerMethodField()
    )

    is_completed = (
        serializers.SerializerMethodField()
    )

    class Meta:
        model = MonetizationGoal

        fields = [
            "id",
            "title",
            "target_amount",
            "current_amount",
            "remaining_amount",
            "progress_percentage",
            "currency",
            "is_active",
            "is_completed",
            "created_at",
            "completed_at",
        ]

        read_only_fields = [
            "id",
            "current_amount",
            "remaining_amount",
            "progress_percentage",
            "is_completed",
            "created_at",
            "completed_at",
        ]

    def get_progress_percentage(
        self,
        obj,
    ):
        if obj.target_amount <= 0:
            return 0

        percentage = (
            obj.current_amount
            / obj.target_amount
        ) * 100

        return min(
            float(percentage),
            100,
        )

    def get_remaining_amount(
        self,
        obj,
    ):
        remaining = (
            obj.target_amount
            - obj.current_amount
        )

        return max(
            remaining,
            0,
        )

    def get_is_completed(
        self,
        obj,
    ):
        return (
            obj.current_amount
            >= obj.target_amount
        )


class MonetizationGoalDashboardSerializer(
    serializers.Serializer
):
    """
    Serialized monetization goal returned by
    the creator monetization dashboard.
    """

    id = serializers.CharField()

    title = serializers.CharField()

    period = serializers.CharField()

    target = serializers.FloatField()

    current = serializers.FloatField()

    percentage = serializers.FloatField()

    currency = serializers.CharField(
        max_length=3
    )

    startDate = serializers.CharField(
        allow_blank=True,
        required=False,
    )

    endDate = serializers.CharField(
        allow_null=True,
        required=False,
    )

    completed = serializers.BooleanField()