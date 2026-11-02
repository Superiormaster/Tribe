from rest_framework import serializers

from wallets.models import (
    Wallet,
    WalletTransaction,
)


class WalletSerializer(serializers.ModelSerializer):
    """
    Serializer for the creator wallet.
    """

    user_id = serializers.IntegerField(
        source="user.id",
        read_only=True,
    )

    class Meta:
        model = Wallet

        fields = [
            "id",
            "user_id",
            "currency",
            "available_balance",
            "pending_balance",
            "lifetime_earnings",
            "lifetime_withdrawn",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "user_id",
            "available_balance",
            "pending_balance",
            "lifetime_earnings",
            "lifetime_withdrawn",
            "created_at",
            "updated_at",
        ]


# ============================================================
# WALLET TRANSACTIONS
# ============================================================


class WalletTransactionSerializer(
    serializers.ModelSerializer
):
    """
    Serializer for wallet ledger transactions.
    """

    transaction_type_display = (
        serializers.CharField(
            source="get_transaction_type_display",
            read_only=True,
        )
    )

    status_display = serializers.CharField(
        source="get_status_display",
        read_only=True,
    )

    class Meta:
        model = WalletTransaction

        fields = [
            "id",
            "transaction_type",
            "transaction_type_display",
            "status",
            "status_display",
            "amount",
            "currency",
            "description",
            "reference",
            "metadata",
            "created_at",
            "updated_at",
        ]

        read_only_fields = fields