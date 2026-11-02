from decimal import Decimal

from rest_framework import serializers

from wallets.tribe_coins.models import TribeCoinTransaction


class TribeCoinSpendSerializer(
    serializers.Serializer
):
    """
    Input for spending Tribe Coins.

    The backend determines what the user is actually
    allowed to purchase.
    """

    amount = serializers.DecimalField(
        max_digits=24,
        decimal_places=8,
        min_value=Decimal("0.00000001"),
    )

    source = serializers.ChoiceField(
        choices=[
            (
                TribeCoinTransaction.SOURCE_BOOST,
                "Boost",
            ),
            (
                TribeCoinTransaction.SOURCE_GIFT,
                "Gift",
            ),
            (
                TribeCoinTransaction.SOURCE_PREMIUM,
                "Premium",
            ),
            (
                TribeCoinTransaction.SOURCE_CHALLENGE,
                "Challenge",
            ),
        ]
    )

    description = serializers.CharField(
        max_length=255,
        required=False,
        allow_blank=True,
    )

    metadata = serializers.JSONField(
        required=False,
        default=dict,
    )