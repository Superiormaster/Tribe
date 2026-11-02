from rest_framework import serializers

from wallets.tribe_coins.models import TribeCoinAccount


class TribeCoinAccountSerializer(
    serializers.ModelSerializer
):
    """
    Current Tribe Coin balance for the authenticated user.

    Separates reward, purchased, and earnings balances.
    """

    total_balance = serializers.SerializerMethodField()

    withdrawable_balance = (
        serializers.SerializerMethodField()
    )

    class Meta:
        model = TribeCoinAccount

        fields = [
            "id",
            "reward_balance",
            "purchased_balance",
            "earnings_balance",
            "total_balance",
            "withdrawable_balance",
            "lifetime_rewarded",
            "lifetime_purchased",
            "lifetime_earned",
            "lifetime_spent",
            "lifetime_withdrawn",
            "created_at",
            "updated_at",
        ]

        read_only_fields = fields

    def get_total_balance(self, obj):
        return obj.total_balance

    def get_withdrawable_balance(self, obj):
        return obj.withdrawable_balance