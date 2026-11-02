from rest_framework import serializers

from wallets.models import AudienceReward


# ============================================================
# AUDIENCE REWARDS
# ============================================================


class AudienceRewardSerializer(
    serializers.ModelSerializer
):
    """
    Audience reward serializer.
    """

    status = serializers.SerializerMethodField()
    is_claimed = serializers.SerializerMethodField()

    class Meta:
        model = AudienceReward

        fields = [
            "id",
            "name",
            "description",
            "amount",
            "currency",
            "status",
            "reward_type",
            "reference",
            "available_at",
            "claimed_at",
            "expires_at",
            "is_claimed",
            "created_at",
        ]

        read_only_fields = fields

    def get_is_claimed(self, obj):
        if isinstance(obj, dict):
            return obj.get("status") == "claimed"

        return obj.status == "claimed"

    def get_status(self, obj):
        if isinstance(obj, dict):
            status = obj.get("status")
        else:
            status = obj.status

        if status == "claimed":
            return "claimed"

        return "available"