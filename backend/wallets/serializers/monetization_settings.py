from rest_framework import serializers

from wallets.models import MonetizationSettings


class MonetizationSettingsSerializer(
    serializers.ModelSerializer
):
    rewardNotifications = serializers.BooleanField(
        source="reward_notifications",
    )

    payoutNotifications = serializers.BooleanField(
        source="payout_notifications",
    )

    class Meta:
        model = MonetizationSettings

        fields = [
            "currency",
            "rewardNotifications",
            "payoutNotifications",
        ]

    def validate_currency(self, value):
        value = value.upper()

        valid_currencies = {
            choice[0]
            for choice in MonetizationSettings.CURRENCY_CHOICES
        }

        if value not in valid_currencies:
            raise serializers.ValidationError(
                "Unsupported currency."
            )

        return value