from rest_framework import serializers

from wallets.serializers import (
    WalletSerializer,
    WalletTransactionSerializer,
    PayoutSerializer,
    AudienceRewardSerializer,
    MonetizationGoalSerializer,
    MonetizationGoalDashboardSerializer,
    RevenueSourceSerializer,
    TopContentSerializer,
    MonetizationInsightSerializer,
)

from wallets.utils.currency import (
    validate_currency,
)
from wallets.services.exchange_rates import convert_amount


def _to_float(value):
    if value is None:
        return 0.0

    return float(value)


def build_audience_rewards_response(
    rewards,
    display_currency,
):
    display_currency = validate_currency(
        display_currency
    )

    results = []

    for reward in rewards:
        source_currency = validate_currency(
            reward.currency
        )

        amount = convert_amount(
            reward.amount,
            source_currency,
            display_currency,
        )

        results.append({
            "id": str(reward.id),

            "type": reward.reward_type,

            "label": reward.name,

            "amount": _to_float(
                amount
            ),

            "count": 1,

            "percentage": 0.0,

            "growth": 0.0,

            "createdAt": (
                reward.created_at.isoformat()
                if reward.created_at
                else ""
            ),

            "description": (
                reward.description
                or ""
            ),

            "currency": display_currency,
        })

    return results


def build_goal_response(
    goal,
    display_currency,
):
    if goal is None:
        return None

    display_currency = validate_currency(
        display_currency
    )

    source_currency = validate_currency(
        goal.currency
    )

    target = convert_amount(
        goal.target_amount,
        source_currency,
        display_currency,
    )

    current = convert_amount(
        goal.current_amount,
        source_currency,
        display_currency,
    )

    percentage = (
        float(
            goal.progress_percentage
        )
    )

    return {
        "id": str(goal.id),

        "title": goal.title,

        "period": goal.period,

        "target": _to_float(
            target
        ),

        "current": _to_float(
            current
        ),

        "percentage": percentage,

        "currency": display_currency,

        "startDate": (
            goal.start_date.isoformat()
            if goal.start_date
            else ""
        ),

        "endDate": (
            goal.end_date.isoformat()
            if goal.end_date
            else None
        ),

        "completed": (
            goal.completed_at is not None
            or not goal.is_active
        ),
    }


class RevenueChartPointDashboardSerializer(
    serializers.Serializer
):
    date = serializers.CharField()
    amount = serializers.FloatField()
    currency = serializers.CharField(
        max_length=3
    )

    revenue = serializers.FloatField(
        required=False
    )

    views = serializers.IntegerField(
        required=False
    )

    rpm = serializers.FloatField(
        required=False
    )

    engagement = serializers.FloatField(
        required=False
    )


class RevenueChartDashboardSerializer(
    serializers.Serializer
):
    currency = serializers.CharField()
    period = serializers.CharField()
    metric = serializers.CharField()

    data = RevenueChartPointDashboardSerializer(
        many=True
    )

    total = serializers.FloatField()
    average = serializers.FloatField()
    highest = serializers.FloatField()
    lowest = serializers.FloatField()
    growth = serializers.FloatField()


class EarningsOverviewDashboardSerializer(
    serializers.Serializer
):
    totalEarnings = serializers.FloatField()
    availableBalance = serializers.FloatField()
    pendingBalance = serializers.FloatField()
    lifetimeEarnings = serializers.FloatField()

    totalEarningsGrowth = serializers.FloatField()
    availableBalanceGrowth = serializers.FloatField()
    monthlyGrowth = serializers.FloatField()

    currency = serializers.CharField()

class MonetizationCriteriaSerializer(
    serializers.Serializer
):
    accountVerified = serializers.BooleanField()
    accountAgeMet = serializers.BooleanField()
    minimumViewsMet = serializers.BooleanField()
    minimumPostsMet = serializers.BooleanField()
    minimumEngagementMet = serializers.BooleanField()
    originalContentMet = serializers.BooleanField()
    policyRequirementsMet = serializers.BooleanField()
    fraudRequirementsMet = serializers.BooleanField()
    accountActive = serializers.BooleanField()


class MonetizationProgressMetricSerializer(
    serializers.Serializer
):
    current = serializers.IntegerField()
    required = serializers.IntegerField()
    met = serializers.BooleanField()


class MonetizationEngagementProgressSerializer(
    serializers.Serializer
):
    current = serializers.IntegerField()
    required = serializers.IntegerField()

    rate = serializers.FloatField()
    requiredRate = serializers.FloatField()

    met = serializers.BooleanField()


class MonetizationProgressSerializer(
    serializers.Serializer
):
    accountAge = MonetizationProgressMetricSerializer()
    views = MonetizationProgressMetricSerializer()
    posts = MonetizationProgressMetricSerializer()

    engagement = MonetizationEngagementProgressSerializer()


class MonetizationRequirementsSerializer(
    serializers.Serializer
):
    minimumAccountAgeDays = serializers.IntegerField()

    minimumViews = serializers.IntegerField()
    viewPeriodDays = serializers.IntegerField()

    minimumPosts = serializers.IntegerField()
    postPeriodDays = serializers.IntegerField()

    minimumEngagements = serializers.IntegerField()
    minimumEngagementRate = serializers.FloatField()


class MonetizationStatusSerializer(
    serializers.Serializer
):
    status = serializers.CharField()

    isEligible = serializers.BooleanField()

    isMonetized = serializers.BooleanField()

    criteria = MonetizationCriteriaSerializer()

    progress = MonetizationProgressSerializer()

    requirements = MonetizationRequirementsSerializer()


class DashboardSummarySerializer(serializers.Serializer):
    currency = serializers.CharField()

    totalEarnings = serializers.FloatField()
    availableBalance = serializers.FloatField()
    pendingBalance = serializers.FloatField()
    lifetimeEarnings = serializers.FloatField()
    withdrawnAmount = serializers.FloatField()

    todayEarnings = serializers.FloatField()
    todayGrowth = serializers.FloatField()

    weeklyEarnings = serializers.FloatField()
    weeklyGrowth = serializers.FloatField()

    monthlyEarnings = serializers.FloatField()
    monthlyGrowth = serializers.FloatField()

    totalViews = serializers.IntegerField()
    monetizedViews = serializers.IntegerField()
    averageRpm = serializers.FloatField()

    minimumWithdrawal = serializers.FloatField()
    minimumWithdrawalCurrency = serializers.CharField()

    lastUpdated = serializers.DateTimeField()

    periodLabel = serializers.CharField()
    previousPeriodEarnings = serializers.FloatField()

    completedTransactions = serializers.IntegerField()
    pendingTransactions = serializers.IntegerField()


class MonetizationDashboardResponseSerializer(
    serializers.Serializer
):
    dashboard = DashboardSummarySerializer()

    earnings = EarningsOverviewDashboardSerializer()

    wallet = serializers.DictField()

    revenueSources = RevenueSourceSerializer(
        many=True
    )

    chart = RevenueChartDashboardSerializer()

    topContent = TopContentSerializer(
        many=True
    )

    monetization = MonetizationStatusSerializer()

    audienceRewards = AudienceRewardSerializer(
        many=True
    )

    goal = MonetizationGoalDashboardSerializer(
        allow_null=True
    )

    insights = MonetizationInsightSerializer(
        many=True
    )