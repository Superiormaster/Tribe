from rest_framework import serializers

from wallets.models import Payout


# ============================================================
# PAYOUT
# ============================================================


class PayoutSerializer(
    serializers.ModelSerializer
):
    """
    Payout history serializer.
    """

    status_display = serializers.CharField(
        source="get_status_display",
        read_only=True,
    )

    withdrawal_reference = (
        serializers.CharField(
            source="withdrawal.reference",
            read_only=True,
        )
    )

    class Meta:
        model = Payout

        fields = [
            "id",
            "amount",
            "currency",
            "status",
            "status_display",
            "provider_reference",
            "withdrawal_reference",
            "created_at",
            "completed_at",
        ]

        read_only_fields = fields