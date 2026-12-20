from decimal import Decimal, InvalidOperation

from rest_framework import serializers

from wallets.models import (
    BankAccount,
    WalletTransaction,
    Withdrawal,
    WithdrawalAudit,
)
from wallets.services.exchange_rates import get_exchange_rate
from wallets.utils.currency import quantize_money


class WithdrawalBankAccountSerializer(serializers.ModelSerializer):
    """
    Bank account details returned to the withdrawal owner.

    The complete account number is not exposed through this
    owner-facing serializer.
    """

    account_number = serializers.SerializerMethodField()

    class Meta:
        model = BankAccount
        fields = [
            "id",
            "bank_name",
            "account_name",
            "account_number",
            "bank_code",
            "provider",
            "account_type",
            "country",
            "currency",
            "verification_status",
            "is_verified",
            "is_active",
            "is_default",
            "verified_at",
            "created_at",
            "updated_at",
        ]
        read_only_fields = fields

    def get_account_number(self, obj):
        account_number = str(obj.account_number or "")

        if not account_number:
            return ""

        if len(account_number) <= 4:
            return "*" * len(account_number)

        return f"{'*' * (len(account_number) - 4)}{account_number[-4:]}"


class AdminWithdrawalBankAccountSerializer(
    serializers.ModelSerializer
):
    """
    Full beneficiary details for authorized administrators.

    This serializer must only be used by admin-protected endpoints.
    """

    class Meta:
        model = BankAccount
        fields = [
            "id",
            "bank_name",
            "account_name",
            "account_number",
            "bank_code",
            "provider",
            "account_type",
            "country",
            "currency",
            "verification_status",
            "is_verified",
            "is_active",
            "is_default",
            "verified_at",
            "created_at",
            "updated_at",
        ]
        read_only_fields = fields


class WithdrawalTransactionSerializer(
  serializers.ModelSerializer
):
  """
  Ledger entries shown to the withdrawal owner.
  
  Exposes the actual transaction amount and currency,
  without exposing internal ledger metadata.
  """
  
  class Meta:
      model = WalletTransaction
      fields = [
          "id",
          "reference",
          "transaction_type",
          "direction",
          "status",
          "amount",
          "currency",
          "description",
          "created_at",
          "completed_at",
      ]
      read_only_fields = fields


class AdminWithdrawalTransactionSerializer(
    serializers.ModelSerializer
):
    """
    Full ledger information for authorized administrators.
    """

    class Meta:
        model = WalletTransaction
        fields = [
            "id",
            "reference",
            "transaction_type",
            "direction",
            "status",
            "amount",
            "currency",
            "description",
            "created_at",
            "completed_at",
        ]
        read_only_fields = fields


class WithdrawalAuditSerializer(
    serializers.ModelSerializer
):
    """
    Audit history appropriate for the withdrawal owner.

    Internal metadata and actor identifiers are excluded.
    """

    class Meta:
        model = WithdrawalAudit
        fields = [
            "action",
            "previous_status",
            "new_status",
            "reason",
            "created_at",
        ]
        read_only_fields = fields


class AdminWithdrawalAuditSerializer(
    serializers.ModelSerializer
):
    """
    Detailed audit history for authorized administrators.
    """

    actor_id = serializers.IntegerField(
        read_only=True,
        allow_null=True,
    )

    class Meta:
        model = WithdrawalAudit
        fields = [
            "actor_id",
            "action",
            "previous_status",
            "new_status",
            "reason",
            "metadata",
            "created_at",
        ]
        read_only_fields = fields


class WithdrawalDetailsSerializer(
    serializers.ModelSerializer
):
    """
    Withdrawal details for the authenticated withdrawal owner.

    Does not expose internal NGN reservations, exchange rates,
    full bank account numbers, or ledger amounts.
    """

    bank_account = WithdrawalBankAccountSerializer(
        read_only=True
    )

    transactions = serializers.SerializerMethodField()
    audit_history = serializers.SerializerMethodField()

    class Meta:
        model = Withdrawal
        fields = [
            "id",
            "reference",
            "provider_reference",
            "requested_amount",
            "payout_currency",
            "status",
            "failure_reason",
            "response_deadline",
            "requested_at",
            "created_at",
            "updated_at",
            "approved_at",
            "rejected_at",
            "processed_at",
            "completed_at",
            "bank_account",
            "transactions",
            "audit_history",
        ]
        read_only_fields = fields

    def get_transactions(self, obj):
        return WithdrawalTransactionSerializer(
            obj.transactions.all(),
            many=True,
        ).data

    def get_audit_history(self, obj):
        return WithdrawalAuditSerializer(
            obj.audit_entries.all(),
            many=True,
        ).data


class AdminWithdrawalDetailsSerializer(
    serializers.ModelSerializer
):
    """
    Complete withdrawal details for authorized administrators.

    `amount` is the NGN amount reserved in the wallet.
    `requested_amount` is the amount originally requested by
    the user in `payout_currency`.

    The current exchange rate is a reference quote. It is not
    a guaranteed payout-provider rate.
    """

    username = serializers.CharField(
        source="wallet.user.username",
        read_only=True,
    )

    user_email = serializers.EmailField(
        source="wallet.user.email",
        read_only=True,
    )

    wallet_id = serializers.IntegerField(
        source="wallet.id",
        read_only=True,
    )

    bank_account = AdminWithdrawalBankAccountSerializer(
        read_only=True
    )

    transactions = serializers.SerializerMethodField()
    audit_history = serializers.SerializerMethodField()

    current_exchange_rate = serializers.SerializerMethodField()
    current_exchange_rate_at = serializers.SerializerMethodField()
    current_ngn_equivalent = serializers.SerializerMethodField()
    estimated_payout_amount = serializers.SerializerMethodField()
    estimated_payout_currency = serializers.CharField(
        source="payout_currency",
        read_only=True,
    )
    exchange_rate_error = serializers.SerializerMethodField()

    class Meta:
        model = Withdrawal
        fields = [
            "id",
            "reference",
            "provider_reference",
            "username",
            "user_email",
            "wallet_id",
            "requested_amount",
            "payout_currency",
            "amount",
            "currency",
            "exchange_rate",
            "exchange_rate_at",
            "current_exchange_rate",
            "current_exchange_rate_at",
            "current_ngn_equivalent",
            "estimated_payout_amount",
            "estimated_payout_currency",
            "exchange_rate_error",
            "status",
            "failure_reason",
            "response_deadline",
            "requested_at",
            "created_at",
            "updated_at",
            "approved_at",
            "rejected_at",
            "processed_at",
            "completed_at",
            "bank_account",
            "transactions",
            "audit_history",
        ]
        read_only_fields = fields

    def _get_current_rate(self, obj):
        """
        Return NGN per one unit of payout currency.

        The exchange-rate service can use its cache. An unavailable
        quote must not prevent administrators from viewing a request.
        """

        if not hasattr(self, "_current_rate_cache"):
            self._current_rate_cache = {}

        cache_key = (obj.pk, obj.payout_currency)

        if cache_key in self._current_rate_cache:
            return self._current_rate_cache[cache_key]

        try:
            rate = get_exchange_rate(
                obj.payout_currency,
                "NGN",
            )

            rate = Decimal(str(rate))

            if not rate.is_finite() or rate <= 0:
                raise ValueError("Exchange rate must be positive.")

            self._current_rate_cache[cache_key] = rate

        except Exception:
            self._current_rate_cache[cache_key] = None

        return self._current_rate_cache[cache_key]

    def get_current_exchange_rate(self, obj):
        rate = self._get_current_rate(obj)

        if rate is None:
            return None

        return format(rate, "f")

    def get_current_exchange_rate_at(self, obj):
        """
        The quote's actual source timestamp is not inferred here.

        Return null until the exchange-rate service exposes a reliable
        timestamp for the rate returned by get_exchange_rate().
        """

        return None

    def get_current_ngn_equivalent(self, obj):
        """
        Current NGN value of the original requested amount.

        This is informational. It does not change the amount reserved.
        """

        rate = self._get_current_rate(obj)

        if rate is None:
            return None

        try:
            requested_amount = Decimal(str(obj.requested_amount))

            result = quantize_money(
                requested_amount * rate,
                "NGN",
            )

            return format(result, "f")

        except (InvalidOperation, TypeError, ValueError):
            return None

    def get_estimated_payout_amount(self, obj):
        """
        Estimate the foreign-currency payout from the fixed NGN
        reservation and the latest available reference rate.

        Example:
            NGN 150,000 reserved / NGN 1,600 per USD = USD 93.75
        """

        rate = self._get_current_rate(obj)

        if rate is None:
            return None

        try:
            reserved_ngn = Decimal(str(obj.amount))

            if reserved_ngn <= 0:
                return None

            estimated_amount = quantize_money(
                reserved_ngn / rate,
                obj.payout_currency,
            )

            return format(estimated_amount, "f")

        except (InvalidOperation, TypeError, ValueError, ZeroDivisionError):
            return None

    def get_exchange_rate_error(self, obj):
        if self._get_current_rate(obj) is None:
            return (
                "The current reference exchange rate is unavailable. "
                "The payout estimate cannot be calculated."
            )

        return None

    def get_transactions(self, obj):
        return AdminWithdrawalTransactionSerializer(
            obj.transactions.all(),
            many=True,
        ).data

    def get_audit_history(self, obj):
        return AdminWithdrawalAuditSerializer(
            obj.audit_entries.all(),
            many=True,
        ).data