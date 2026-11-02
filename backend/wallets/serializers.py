# wallet/serializers.py

from rest_framework import serializers

from .models import (
    Wallet,
    WalletTransaction,
    Revenue,
    Withdrawal,
    BankAccount,
    Payout,
    AudienceReward,
    MonetizationGoal,
    MonetizationSettings,
    BankAccount,
)

from .tribe_coins.models import (
    TribeCoinAccount,
    TribeCoinTransaction,
    CoinConversionRate,
    CoinRewardPool,
    TribeCoinGift,
)

from decimal import Decimal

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


# ============================================================
# REVENUE
# ============================================================


class RevenueSerializer(
    serializers.ModelSerializer
):
    """
    Individual revenue record.
    """

    source_display = serializers.CharField(
        source="get_source_display",
        read_only=True,
    )

    class Meta:
        model = Revenue

        fields = [
            "id",
            "source",
            "source_display",
            "amount",
            "currency",
            "content_type",
            "content_id",
            "metadata",
            "created_at",
        ]

        read_only_fields = fields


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


# ============================================================
# WITHDRAWAL
# ============================================================


class WithdrawalSerializer(
    serializers.ModelSerializer
):
    """
    Withdrawal request serializer.
    """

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
            "status",
            "status_display",
            "reference",
            "bank_account",
            "failure_reason",
            "created_at",
            "updated_at",
        ]

        read_only_fields = fields


# ============================================================
# WITHDRAWAL CREATE
# ============================================================


class WithdrawalCreateSerializer(
    serializers.Serializer
):
    """
    Input serializer for creating a withdrawal.

    Example:

    {
        "amount": "50000.00",
        "bank_account_id": 12
    }
    """

    amount = serializers.DecimalField(
        max_digits=18,
        decimal_places=2,
        min_value=Decimal("0.01"),
    )

    bank_account_id = serializers.IntegerField(
        min_value=1
    )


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


# ============================================================
# AUDIENCE REWARDS
# ============================================================

class AudienceRewardSerializer(
    serializers.ModelSerializer
):
    """
    Audience reward serializer.
    """

    status = serializers.SerializerMethodField()
    is_claimed = serializers.SerializerMethodField()

    class Meta:
        model = AudienceReward

        fields = [
            "id",
            "name",
            "description",
            "amount",
            "currency",
            "status",
            "reward_type",
            "reference",
            "available_at",
            "claimed_at",
            "expires_at",
            "is_claimed",
            "created_at",
        ]

        read_only_fields = fields

    def get_is_claimed(self, obj):
        if isinstance(obj, dict):
            return obj.get("status") == "claimed"

        return obj.status == "claimed"

    def get_status(self, obj):
        if isinstance(obj, dict):
            status = obj.get("status")
        else:
            status = obj.status

        if status == "claimed":
            return "claimed"

        return "available"


# ============================================================
# MONETIZATION GOALS
# ============================================================


class MonetizationGoalSerializer(
    serializers.ModelSerializer
):
    """
    Creator monetization goal.
    """

    progress_percentage = (
        serializers.SerializerMethodField()
    )

    remaining_amount = (
        serializers.SerializerMethodField()
    )

    is_completed = (
        serializers.SerializerMethodField()
    )

    class Meta:
        model = MonetizationGoal

        fields = [
            "id",
            "title",
            "target_amount",
            "current_amount",
            "remaining_amount",
            "progress_percentage",
            "currency",
            "is_active",
            "is_completed",
            "created_at",
            "completed_at",
        ]

        read_only_fields = [
            "id",
            "current_amount",
            "remaining_amount",
            "progress_percentage",
            "is_completed",
            "created_at",
            "completed_at",
        ]

    def get_progress_percentage(
        self,
        obj,
    ):
        if obj.target_amount <= 0:
            return 0

        percentage = (
            obj.current_amount
            / obj.target_amount
        ) * 100

        return min(
            float(percentage),
            100,
        )

    def get_remaining_amount(
        self,
        obj,
    ):
        remaining = (
            obj.target_amount
            - obj.current_amount
        )

        return max(
            remaining,
            0,
        )

    def get_is_completed(
        self,
        obj,
    ):
        return (
            obj.current_amount
            >= obj.target_amount
        )


# ============================================================
# REVENUE SOURCE
# ============================================================


class RevenueSourceSerializer(
    serializers.Serializer
):
    """
    Aggregated revenue source.

    Used by:

        <RevenueSources />
    """

    id = serializers.CharField()

    name = serializers.CharField()
    key = serializers.CharField()

    source = serializers.CharField()

    amount = serializers.DecimalField(
        max_digits=18,
        decimal_places=2,
    )

    percentage = serializers.FloatField()

    currency = serializers.CharField(
        max_length=3
    )

    transaction_count = serializers.IntegerField(
        default=0
    )


# ============================================================
# REVENUE CHART
# ============================================================


class RevenueChartPointSerializer(
    serializers.Serializer
):
    """
    Single point in the revenue chart.
    """

    date = serializers.DateField()

    amount = serializers.DecimalField(
        max_digits=18,
        decimal_places=2,
    )

    currency = serializers.CharField(
        max_length=3
    )


# ============================================================
# MONETIZATION STATS
# ============================================================


class MonetizationStatsSerializer(
    serializers.Serializer
):
    """
    Statistics displayed by MonetizationStats.
    """

    total_earnings = serializers.DecimalField(
        max_digits=18,
        decimal_places=2,
    )

    previous_period_earnings = (
        serializers.DecimalField(
            max_digits=18,
            decimal_places=2,
        )
    )

    growth_percentage = (
        serializers.FloatField()
    )

    total_revenue = serializers.DecimalField(
        max_digits=18,
        decimal_places=2,
    )

    average_daily_earnings = (
        serializers.DecimalField(
            max_digits=18,
            decimal_places=2,
        )
    )

    transaction_count = (
        serializers.IntegerField()
    )

    completed_transactions = (
        serializers.IntegerField()
    )

    pending_transactions = (
        serializers.IntegerField()
    )


# ============================================================
# EARNINGS OVERVIEW
# ============================================================


class EarningsOverviewSerializer(
    serializers.Serializer
):
    """
    Main earnings summary.
    """

    total_earnings = serializers.DecimalField(
        max_digits=18,
        decimal_places=2,
    )

    available_balance = serializers.DecimalField(
        max_digits=18,
        decimal_places=2,
    )

    pending_balance = serializers.DecimalField(
        max_digits=18,
        decimal_places=2,
    )

    withdrawn_amount = serializers.DecimalField(
        max_digits=18,
        decimal_places=2,
    )

    currency = serializers.CharField(
        max_length=3
    )

    period_label = serializers.CharField()

    previous_period_earnings = (
        serializers.DecimalField(
            max_digits=18,
            decimal_places=2,
        )
    )

    completed_transactions = (
        serializers.IntegerField()
    )

    pending_transactions = (
        serializers.IntegerField()
    )


# ============================================================
# TOP CONTENT
# ============================================================

class TopContentSerializer(
    serializers.Serializer
):
    """
    Highest-performing monetized content
    for the creator dashboard.
    """

    id = serializers.CharField()

    type = serializers.CharField()

    title = serializers.CharField(
        allow_null=True,
        allow_blank=True,
        required=False,
    )

    caption = serializers.CharField(
        allow_null=True,
        allow_blank=True,
        required=False,
    )

    thumbnailUrl = serializers.CharField(
        allow_null=True,
        allow_blank=True,
        required=False,
    )

    views = serializers.IntegerField(
        default=0
    )

    likes = serializers.IntegerField(
        default=0
    )

    comments = serializers.IntegerField(
        default=0
    )

    shares = serializers.IntegerField(
        default=0
    )

    engagementRate = serializers.FloatField(
        default=0.0
    )

    revenue = serializers.FloatField(
        default=0.0
    )

    rpm = serializers.FloatField(
        default=0.0
    )

    currency = serializers.CharField(
        max_length=3
    )

    growth = serializers.FloatField(
        default=0.0
    )


# ============================================================
# INSIGHT
# ============================================================


class MonetizationInsightSerializer(
    serializers.Serializer
):
    """
    Creator monetization insight.
    """

    id = serializers.CharField()

    type = serializers.CharField()

    title = serializers.CharField()

    description = serializers.CharField()

    value = serializers.CharField(
        allow_blank=True,
        required=False,
    )

    trend = serializers.CharField(
        allow_blank=True,
        required=False,
    )

    percentage = serializers.FloatField(
        required=False,
        allow_null=True,
    )

    severity = serializers.CharField(
        required=False,
        allow_blank=True,
    )


# ============================================================
# DASHBOARD
# ============================================================


class MonetizationDashboardSerializer(
    serializers.Serializer
):
    """
    Complete monetization dashboard response.

    This is the main serializer contract between
    Django and the Tribe monetization page.
    """

    currency = serializers.CharField(
        max_length=3
    )

    available_balance = serializers.DecimalField(
        max_digits=18,
        decimal_places=2,
    )

    pending_balance = serializers.DecimalField(
        max_digits=18,
        decimal_places=2,
    )

    total_earnings = serializers.DecimalField(
        max_digits=18,
        decimal_places=2,
    )

    withdrawn_amount = serializers.DecimalField(
        max_digits=18,
        decimal_places=2,
    )

    period_label = serializers.CharField()

    previous_period_earnings = (
        serializers.DecimalField(
            max_digits=18,
            decimal_places=2,
        )
    )

    completed_transactions = (
        serializers.IntegerField()
    )

    pending_transactions = (
        serializers.IntegerField()
    )

    earnings = EarningsOverviewSerializer()

    stats = MonetizationStatsSerializer()

    revenue_chart = (
        RevenueChartPointSerializer(
            many=True
        )
    )

    revenue_sources = (
        RevenueSourceSerializer(
            many=True
        )
    )

    top_content = TopContentSerializer(
        many=True
    )

    audience_rewards = (
        AudienceRewardSerializer(
            many=True
        )
    )

    transactions = (
        WalletTransactionSerializer(
            many=True
        )
    )

    payouts = PayoutSerializer(
        many=True
    )

    goal = MonetizationGoalSerializer(
        allow_null=True
    )

    insights = (
        MonetizationInsightSerializer(
            many=True
        )
    )

class TribeCoinAccountSerializer(
    serializers.ModelSerializer
):
    """
    Current Tribe Coin balance for the authenticated user.

    Separates reward, purchased, and earnings balances.
    """

    total_balance = serializers.SerializerMethodField()

    withdrawable_balance = (
        serializers.SerializerMethodField()
    )

    class Meta:
        model = TribeCoinAccount

        fields = [
            "id",
            "reward_balance",
            "purchased_balance",
            "earnings_balance",
            "total_balance",
            "withdrawable_balance",
            "lifetime_rewarded",
            "lifetime_purchased",
            "lifetime_earned",
            "lifetime_spent",
            "lifetime_withdrawn",
            "created_at",
            "updated_at",
        ]

        read_only_fields = fields

    def get_total_balance(self, obj):
        return obj.total_balance

    def get_withdrawable_balance(self, obj):
        return obj.withdrawable_balance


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


class CoinRewardPoolSerializer(
    serializers.ModelSerializer
):
    """
    Tribe Coin reward pool information.
    """

    status_display = serializers.CharField(
        source="get_status_display",
        read_only=True,
    )

    period_type_display = serializers.CharField(
        source="get_period_type_display",
        read_only=True,
    )

    remaining_coins = serializers.SerializerMethodField()

    class Meta:
        model = CoinRewardPool

        fields = [
            "id",
            "name",
            "period_type",
            "period_type_display",
            "total_coins",
            "distributed_coins",
            "remaining_coins",
            "status",
            "status_display",
            "starts_at",
            "ends_at",
            "distributed_at",
            "created_at",
        ]

        read_only_fields = fields

    def get_remaining_coins(self, obj):
        return obj.remaining_coins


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

class TribeCoinWithdrawalSerializer(
    serializers.Serializer
):
    trbc_amount = serializers.DecimalField(
        max_digits=24,
        decimal_places=8,
        min_value=Decimal("0.00000001"),
    )

class MonetizationSettingsSerializer(
    serializers.ModelSerializer
):
    rewardNotifications = serializers.BooleanField(
        source="reward_notifications",
    )

    payoutNotifications = serializers.BooleanField(
        source="payout_notifications",
    )

    class Meta:
        model = MonetizationSettings

        fields = [
            "currency",
            "rewardNotifications",
            "payoutNotifications",
        ]

    def validate_currency(self, value):
        value = value.upper()

        valid_currencies = {
            choice[0]
            for choice in MonetizationSettings.CURRENCY_CHOICES
        }

        if value not in valid_currencies:
            raise serializers.ValidationError(
                "Unsupported currency."
            )

        return value

class MonetizationGoalDashboardSerializer(
    serializers.Serializer
):
    """
    Serialized monetization goal returned by
    the creator monetization dashboard.
    """

    id = serializers.CharField()

    title = serializers.CharField()

    period = serializers.CharField()

    target = serializers.FloatField()

    current = serializers.FloatField()

    percentage = serializers.FloatField()

    currency = serializers.CharField(
        max_length=3
    )

    startDate = serializers.CharField(
        allow_blank=True,
        required=False,
    )

    endDate = serializers.CharField(
        allow_null=True,
        required=False,
    )

    completed = serializers.BooleanField()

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