from rest_framework import serializers

from wallets.tribe_coins.models import (
    TribeCoinTransaction,
    TribeCoinGift,
)


class TribeCoinTransactionSerializer(
    serializers.ModelSerializer
):
    """
    Tribe Coin ledger transaction.

    For gift transactions, also exposes the other user involved
    in the transaction.
    """

    transaction_type_display = serializers.CharField(
        source="get_transaction_type_display",
        read_only=True,
    )

    source_display = serializers.CharField(
        source="get_source_display",
        read_only=True,
    )

    balance_type_display = serializers.CharField(
        source="get_balance_type_display",
        read_only=True,
    )

    direction_display = serializers.CharField(
        source="get_direction_display",
        read_only=True,
    )

    counterparty_name = serializers.SerializerMethodField()
    counterparty_username = serializers.SerializerMethodField()
    gift_message = serializers.SerializerMethodField()

    class Meta:
        model = TribeCoinTransaction

        fields = [
            "id",
            "transaction_type",
            "transaction_type_display",
            "source",
            "source_display",
            "balance_type",
            "balance_type_display",
            "direction",
            "direction_display",
            "amount",
            "description",
            "reference",
            "source_type",
            "source_id",
            "metadata",
            "counterparty_name",
            "counterparty_username",
            "gift_message",
            "completed_at",
            "created_at",
            "updated_at",
        ]

        read_only_fields = fields

    def _get_gift(self, obj):
        if obj.transaction_type != TribeCoinTransaction.TYPE_GIFT:
            return None

        if not obj.source_id:
            return None

        return (
            TribeCoinGift.objects
            .select_related("sender", "recipient")
            .filter(pk=obj.source_id)
            .first()
        )

    def get_counterparty_name(self, obj):
        gift = self._get_gift(obj)

        if not gift:
            return None

        if obj.direction == TribeCoinTransaction.DIRECTION_CREDIT:
            user = gift.sender
        else:
            user = gift.recipient

        return (
            user.full_name.strip()
            if getattr(user, "full_name", "")
            else user.username
        )

    def get_counterparty_username(self, obj):
      
        gift = self._get_gift(obj)

        if not gift:
            return None

        if obj.direction == TribeCoinTransaction.DIRECTION_CREDIT:
            return gift.sender.username

        return gift.recipient.username

    def get_gift_message(self, obj):
        gift = self._get_gift(obj)

        if not gift:
            return None

        return gift.message or ""