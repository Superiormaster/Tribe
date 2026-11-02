from decimal import Decimal

from rest_framework import serializers


class TribeCoinGiftCreateSerializer(serializers.Serializer):
    recipient = serializers.CharField(max_length=100)

    amount = serializers.DecimalField(
        max_digits=24,
        decimal_places=8,
        min_value=Decimal("0.00000001"),
    )

    message = serializers.CharField(
        max_length=180,
        required=False,
        allow_blank=True,
        default="",
    )

    # The frontend should generate a fresh UUID for each gift attempt
    # and reuse it if retrying the same request.
    reference = serializers.CharField(max_length=100)