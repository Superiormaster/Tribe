from decimal import Decimal

from rest_framework import serializers

from wallets.models import Withdrawal

from .bank_account import BankAccountSerializer


class WithdrawalSerializer(serializers.ModelSerializer):
    status_display = serializers.CharField(
        source="get_status_display",
        read_only=True,
    )

    bank_account = BankAccountSerializer(
        read_only=True
    )

    class Meta:
        model = Withdrawal

        fields = [
            "id",
            "amount",
            "currency",
            "payout_currency",
            "status",
            "status_display",
            "reference",
            "bank_account",
            "failure_reason",
            "requested_at",
            "response_deadline",
            "processed_at",
            "completed_at",
            "created_at",
            "updated_at",
        ]

        read_only_fields = fields


class WithdrawalCreateSerializer(serializers.Serializer):
    amount = serializers.DecimalField(
        max_digits=18,
        decimal_places=2,
        min_value=Decimal("0.01"),
    )

    bank_account_id = serializers.IntegerField(
        min_value=1
    )

    currency = serializers.ChoiceField(
        choices=[
            ("NGN", "NGN"),
            ("USD", "USD"),
            ("EUR", "EUR"),
            ("GBP", "GBP"),
        ]
    )