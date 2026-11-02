from rest_framework import serializers

from .audience_reward import AudienceRewardSerializer
from .monetization_goal import MonetizationGoalSerializer
from .payout import PayoutSerializer
from .revenue import (
    RevenueChartPointSerializer,
    RevenueSourceSerializer,
)
from .wallet import WalletTransactionSerializer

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