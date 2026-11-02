from rest_framework import serializers

from wallets.tribe_coins.models import CoinRewardPool


class CoinRewardPoolSerializer(
    serializers.ModelSerializer
):
    """
    Tribe Coin reward pool information.
    """

    status_display = serializers.CharField(
        source="get_status_display",
        read_only=True,
    )

    period_type_display = serializers.CharField(
        source="get_period_type_display",
        read_only=True,
    )

    remaining_coins = serializers.SerializerMethodField()

    class Meta:
        model = CoinRewardPool

        fields = [
            "id",
            "name",
            "period_type",
            "period_type_display",
            "total_coins",
            "distributed_coins",
            "remaining_coins",
            "status",
            "status_display",
            "starts_at",
            "ends_at",
            "distributed_at",
            "created_at",
        ]

        read_only_fields = fields

    def get_remaining_coins(self, obj):
        return obj.remaining_coins