from datetime import timedelta

from django.db.models import (
    Count,
    Q,
    Sum,
)
from django.utils import timezone

from post.models import Post, PostView

from wallets.constants import (
    DASHBOARD_PAYOUT_LIMIT,
    DASHBOARD_TRANSACTION_LIMIT,
    PERIOD_30D,
    MIN_WITHDRAWAL_AMOUNT,
)

from wallets.selectors.rewards import (
    get_user_audience_rewards,
)

from wallets.services.monetization_eligibility import (
    get_monetization_status,
)

from wallets.selectors.goals import (
    get_active_monetization_goal,
)

from wallets.selectors.top_content import (
    get_top_content,
)

from wallets.services.dashboard import (
    build_audience_rewards_response,
    build_goal_response,
)

from wallets.services.top_content import (
    build_top_content_response,
)

from wallets.services.insights import (
    get_insights,
)

from wallets.utils.currency import (
    validate_currency,
)

from wallets.services.exchange_rates import (
    convert_amount,
)

from wallets.selectors.wallet import (
    get_user_wallet,
)

from wallets.selectors.settings import (
    get_or_create_monetization_settings,
)

from wallets.selectors.transactions import (
    get_user_transactions,
)

from wallets.selectors.revenue import (
    get_revenue_by_period,
    get_revenue_chart,
    get_revenue_by_source,
    get_previous_period_revenue,
)

from wallets.selectors.payouts import (
    get_recent_payouts,
)


def _to_float(value):
    """
    Convert Decimal / None / numeric values to JSON-friendly float.
    """
    if value is None:
        return 0.0

    return float(value)


def _calculate_growth(current, previous):
    """
    Calculate percentage growth between two values.
    """
    current = _to_float(current)
    previous = _to_float(previous)

    if previous == 0:
        if current > 0:
            return 100.0

        return 0.0

    return ((current - previous) / previous) * 100.0


def _build_chart_response(
    chart_queryset,
    currency,
    period,
    metric="revenue",
    previous_total=0,
):
    """
    Convert the revenue chart queryset into the exact
    RevenueChartResponse expected by Next.js and React Native.
    """

    points = []

    for item in chart_queryset:
        amount = _to_float(item.get("amount"))

        points.append({
            "date": item.get("date"),
            "amount": amount,
            "currency": currency,
        })

    amounts = [
        point["amount"]
        for point in points
    ]

    total = sum(amounts)

    average = (
        total / len(amounts)
        if amounts
        else 0.0
    )

    highest = (
        max(amounts)
        if amounts
        else 0.0
    )

    lowest = (
        min(amounts)
        if amounts
        else 0.0
    )

    growth = _calculate_growth(
        total,
        previous_total,
    )

    return {
        "currency": currency,
        "period": period,
        "metric": metric,
        "data": points,
        "total": total,
        "average": average,
        "highest": highest,
        "lowest": lowest,
        "growth": growth,
    }


def _convert_queryset_total(
    queryset,
    target_currency,
):
    """
    Sum revenue across potentially different source
    currencies and convert each currency total into
    the requested display currency.
    """

    total = 0.0

    rows = (
        queryset
        .values("currency")
        .annotate(
            total=Sum("amount"),
        )
    )

    for row in rows:
        source_currency = validate_currency(
            row["currency"]
        )

        converted = convert_amount(
            row["total"] or 0,
            source_currency,
            target_currency,
        )

        total += float(converted)

    return total


def get_dashboard_data(
    user,
    period: str = PERIOD_30D,
    currency: str | None = None,
):
    """
    Collect all read-only data required by the
    monetization dashboard.

    Stored wallet/revenue values remain in their
    original accounting currencies.

    All monetary values returned by this function
    are converted into the requested/display currency
    before being returned to the frontend.
    """

    now = timezone.now()

    wallet = get_user_wallet(user)

    monetization_settings = (
        get_or_create_monetization_settings(user)
    )

    display_currency = validate_currency(
        currency or monetization_settings.currency
    )

    minimum_withdrawal = convert_amount(
        MIN_WITHDRAWAL_AMOUNT,
        "NGN",
        display_currency,
    )

    if not wallet:
        return {
            "dashboard": {
                "currency": display_currency,
                "totalEarnings": 0.0,
                "availableBalance": 0.0,
                "pendingBalance": 0.0,
                "lifetimeEarnings": 0.0,
                "withdrawnAmount": 0.0,

                "todayEarnings": 0.0,
                "todayGrowth": 0.0,

                "weeklyEarnings": 0.0,
                "weeklyGrowth": 0.0,

                "monthlyEarnings": 0.0,
                "monthlyGrowth": 0.0,

                "totalViews": 0,
                "monetizedViews": 0,
                "averageRpm": 0.0,
                "minimumWithdrawal": _to_float(
                  minimum_withdrawal
                ),
                "minimumWithdrawalCurrency": display_currency,

                "lastUpdated": now.isoformat(),

                "periodLabel": period,
                "previousPeriodEarnings": 0.0,
                "completedTransactions": 0,
                "pendingTransactions": 0,
            },

            "earnings": {
                "totalEarnings": 0.0,
                "availableBalance": 0.0,
                "pendingBalance": 0.0,
                "lifetimeEarnings": 0.0,
                "totalEarningsGrowth": 0.0,
                "availableBalanceGrowth": 0.0,
                "monthlyGrowth": 0.0,
                "currency": display_currency,
            },

            "wallet": {
                "id": None,
                "currency": display_currency,
                "availableBalance": 0.0,
                "pendingBalance": 0.0,
                "lifetimeEarnings": 0.0,
                "totalWithdrawn": 0.0,
                "minimumWithdrawal": _to_float(
                    minimum_withdrawal
                ),
                "lastPayout": None,
                "updatedAt": now.isoformat(),
            },

            "revenueSources": [],

            "chart": {
                "currency": display_currency,
                "period": period,
                "metric": "revenue",
                "data": [],
                "total": 0.0,
                "average": 0.0,
                "highest": 0.0,
                "lowest": 0.0,
                "growth": 0.0,
            },

            "topContent": [],
            "audienceRewards": [],
            "goal": None,
            "insights": [],
        }

    wallet_currency = validate_currency(
        wallet.currency
    )

    revenue_queryset = get_revenue_by_period(
        user,
        period=period,
        status="confirmed",
    )

    previous_revenue_queryset = get_previous_period_revenue(
        user,
        period=period,
        status="confirmed",
    )

    revenue_chart_queryset = get_revenue_chart(
        user,
        period=period,
        status="confirmed",
        currency=display_currency,
    )

    revenue_sources = get_revenue_by_source(
        user,
        period=period,
        status="confirmed",
        currency=display_currency,
    )

    transactions_queryset = get_user_transactions(user)

    transaction_counts = transactions_queryset.aggregate(
        completed=Count(
            "id",
            filter=Q(status="completed"),
        ),
        pending=Count(
            "id",
            filter=Q(status="pending"),
        ),
    )

    completed_transactions = (
        transaction_counts["completed"] or 0
    )

    pending_transactions = (
        transaction_counts["pending"] or 0
    )

    get_recent_payouts(
        user,
        limit=DASHBOARD_PAYOUT_LIMIT,
    )

    revenue_total = _convert_queryset_total(
        revenue_queryset,
        display_currency,
    )

    previous_revenue_total = _convert_queryset_total(
        previous_revenue_queryset,
        display_currency,
    )

    revenue_chart = _build_chart_response(
        revenue_chart_queryset,
        currency=display_currency,
        period=period,
        metric="revenue",
        previous_total=previous_revenue_total,
    )

    today_start = now.replace(
        hour=0,
        minute=0,
        second=0,
        microsecond=0,
    )

    yesterday_start = (
        today_start - timedelta(days=1)
    )

    today_revenue = _convert_queryset_total(
        revenue_queryset.filter(
            created_at__gte=today_start,
        ),
        display_currency,
    )

    yesterday_revenue = _convert_queryset_total(
        revenue_queryset.filter(
            created_at__gte=yesterday_start,
            created_at__lt=today_start,
        ),
        display_currency,
    )

    today_growth = _calculate_growth(
        today_revenue,
        yesterday_revenue,
    )

    week_start = (
        today_start - timedelta(days=6)
    )

    previous_week_start = (
        week_start - timedelta(days=7)
    )

    weekly_revenue = _convert_queryset_total(
        revenue_queryset.filter(
            created_at__gte=week_start,
        ),
        display_currency,
    )

    previous_week_revenue = _convert_queryset_total(
        revenue_queryset.filter(
            created_at__gte=previous_week_start,
            created_at__lt=week_start,
        ),
        display_currency,
    )

    weekly_growth = _calculate_growth(
        weekly_revenue,
        previous_week_revenue,
    )

    month_start = (
        today_start - timedelta(days=29)
    )

    previous_month_start = (
        month_start - timedelta(days=30)
    )

    monthly_revenue = _convert_queryset_total(
        revenue_queryset.filter(
            created_at__gte=month_start,
        ),
        display_currency,
    )

    previous_month_revenue = _convert_queryset_total(
        revenue_queryset.filter(
            created_at__gte=previous_month_start,
            created_at__lt=month_start,
        ),
        display_currency,
    )

    monthly_growth = _calculate_growth(
        monthly_revenue,
        previous_month_revenue,
    )

    available_balance = convert_amount(
        wallet.available_balance or 0,
        wallet_currency,
        display_currency,
    )

    pending_balance = convert_amount(
        wallet.pending_balance or 0,
        wallet_currency,
        display_currency,
    )

    lifetime_earnings = convert_amount(
        wallet.lifetime_earnings or 0,
        wallet_currency,
        display_currency,
    )

    total_withdrawn = convert_amount(
        wallet.lifetime_withdrawn or 0,
        wallet_currency,
        display_currency,
    )

    period_days = {
        "7d": 7,
        "30d": 30,
        "90d": 90,
        "1y": 365,
    }.get(period, 30)
  
    period_start = now - timedelta(days=period_days)
  
    view_queryset = PostView.objects.filter(
        post__user=user,
        post__is_deleted=False,
        last_viewed_at__gte=period_start,
    )

    view_counts = view_queryset.aggregate(
        total=Count("id"),
        monetized=Count(
            "id",
            filter=Q(monetized=True),
        ),
    )

    total_views = view_counts["total"] or 0

    monetized_views = view_counts["monetized"] or 0

    average_rpm = (
        (revenue_total / monetized_views) * 1000
        if monetized_views > 0
        else 0.0
    )

    wallet_data = {
        "id": str(wallet.id),

        "currency": display_currency,

        "availableBalance": _to_float(
            available_balance
        ),

        "pendingBalance": _to_float(
            pending_balance
        ),

        "lifetimeEarnings": _to_float(
            lifetime_earnings
        ),

        "totalWithdrawn": _to_float(
            total_withdrawn
        ),

        "minimumWithdrawal": _to_float(
            minimum_withdrawal
        ),

        "lastPayout": None,

        "updatedAt": (
            wallet.updated_at.isoformat()
            if wallet.updated_at
            else now.isoformat()
        ),
    }

    dashboard = {
        "currency": display_currency,

        "totalEarnings": _to_float(
            revenue_total
        ),

        "availableBalance": _to_float(
            available_balance
        ),

        "pendingBalance": _to_float(
            pending_balance
        ),

        "lifetimeEarnings": _to_float(
            lifetime_earnings
        ),

        "withdrawnAmount": _to_float(
            total_withdrawn
        ),
  
        "minimumWithdrawal": float(minimum_withdrawal),
        "minimumWithdrawalCurrency": display_currency,

        "todayEarnings": _to_float(
            today_revenue
        ),

        "todayGrowth": today_growth,

        "weeklyEarnings": _to_float(
            weekly_revenue
        ),

        "weeklyGrowth": weekly_growth,

        "monthlyEarnings": _to_float(
            monthly_revenue
        ),

        "monthlyGrowth": monthly_growth,

        "totalViews": total_views,

        "monetizedViews": monetized_views,

        "averageRpm": average_rpm,

        "lastUpdated": now.isoformat(),

        "periodLabel": period,

        "previousPeriodEarnings": _to_float(
            previous_revenue_total
        ),

        "completedTransactions": (
            completed_transactions
        ),

        "pendingTransactions": (
            pending_transactions
        ),
    }

    earnings = {
        "totalEarnings": _to_float(
            revenue_total
        ),

        "availableBalance": _to_float(
            available_balance
        ),

        "pendingBalance": _to_float(
            pending_balance
        ),

        "lifetimeEarnings": _to_float(
            lifetime_earnings
        ),

        "totalEarningsGrowth": _calculate_growth(
            revenue_total,
            previous_revenue_total,
        ),

        "availableBalanceGrowth": 0.0,

        "monthlyGrowth": monthly_growth,

        "currency": display_currency,
    }

    audience_reward_rows = (
        get_user_audience_rewards(
            user=user,
            limit=10,
        )
    )

    audience_rewards = (
        build_audience_rewards_response(
            rewards=audience_reward_rows,
            display_currency=display_currency,
        )
    )

    top_content_rows = get_top_content(
        user=user,
        period=period,
        limit=5,
    )

    top_content = build_top_content_response(
        content_rows=top_content_rows,
        display_currency=display_currency,
    )
    
    goal_model = get_active_monetization_goal(
        user=user,
    )

    goal = build_goal_response(
        goal=goal_model,
        display_currency=display_currency,
    )

    insight_response = get_insights(
        user=user,
        period=period,
    )

    insights = insight_response.get(
        "insights",
        [],
    )

    monetization = get_monetization_status(user)

    return {
        "dashboard": dashboard,

        "earnings": earnings,

        "wallet": wallet_data,

        "revenueSources": revenue_sources,

        "chart": revenue_chart,

        "topContent": top_content,

        "audienceRewards": audience_rewards,

        "goal": goal,

        "insights": insights,
        "monetization": monetization,
    }