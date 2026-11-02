from decimal import Decimal

from rest_framework import serializers


class TribeCoinWithdrawalSerializer(serializers.Serializer):
    trbc_amount = serializers.DecimalField(
        max_digits=20,
        decimal_places=8,
        min_value=Decimal("0.00000001"),
    )

    balance_type = serializers.ChoiceField(
        choices=[
            ("earnings", "Earnings"),
            ("reward", "Reward"),
        ]
    )