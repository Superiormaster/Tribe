from rest_framework import serializers

from wallets.tribe_coins.models import CoinConversionRate


class CoinConversionRateSerializer(
    serializers.ModelSerializer
):
    """
    Current Tribe Coin → fiat conversion rate.
    """

    currency_display = serializers.CharField(
        source="get_currency_display",
        read_only=True,
    )

    rate_type_display = serializers.CharField(
        source="get_rate_type_display",
        read_only=True,
    )

    class Meta:
        model = CoinConversionRate

        fields = [
            "id",
            "currency",
            "currency_display",
            "rate_type",
            "rate_type_display",
            "coins",
            "fiat_amount",
            "is_active",
            "effective_from",
            "effective_until",
            "created_at",
            "updated_at",
        ]

        read_only_fields = fields