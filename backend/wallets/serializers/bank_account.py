from rest_framework import serializers

from wallets.models import BankAccount


# ============================================================
# BANK ACCOUNT
# ============================================================


class BankAccountSerializer(
    serializers.ModelSerializer
):
    """
    Bank account serializer.

    Never expose unnecessary sensitive information.
    """

    masked_account_number = (
        serializers.SerializerMethodField()
    )

    class Meta:
        model = BankAccount

        fields = [
            "id",
            "bank_name",
            "account_name",
            "account_number",
            "masked_account_number",
            "bank_code",
            "is_verified",
            "is_default",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "masked_account_number",
            "is_verified",
            "created_at",
        ]

    def get_masked_account_number(
        self,
        obj,
    ):
        account_number = (
            obj.account_number or ""
        )

        if len(account_number) <= 4:
            return account_number

        return (
            "****"
            + account_number[-4:]
        )


class BankAccountSerializer(
    serializers.ModelSerializer
):
    last4 = serializers.SerializerMethodField()

    class Meta:
        model = BankAccount

        fields = [
            "id",
            "bank_name",
            "account_name",
            "account_number",
            "bank_code",
            "is_verified",
            "is_default",
            "is_active",
            "last4",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "is_verified",
            "last4",
            "created_at",
        ]

        extra_kwargs = {
            "account_number": {
                "write_only": True,
            },
        }

    def get_last4(self, obj):
        return obj.account_number[-4:]