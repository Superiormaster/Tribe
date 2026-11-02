# wallet/selectors/revenue.py

from datetime import timedelta

from django.db.models import (
    Count,
    QuerySet,
    Sum,
)
from django.db.models.functions import TruncDate
from django.utils import timezone

from wallets.constants import (
    PERIOD_1Y,
    PERIOD_30D,
    PERIOD_7D,
    PERIOD_90D,
    PERIOD_DAYS,
)
from wallets.models import Revenue
from wallets.services.exchange_rates import (
    convert_amount,
)

from wallets.utils.currency import (
    validate_currency,
)

def get_user_revenue(
    user,
    status: str | None = None,
    source: str | None = None,
    currency: str | None = None,
) -> QuerySet:
    """
    Return revenue belonging to the authenticated user.
    """

    queryset = (
        Revenue.objects
        .filter(
            user=user,
        )
        .order_by(
            "-created_at",
        )
    )

    if status:
        queryset = queryset.filter(
            status=status,
        )

    if source:
        queryset = queryset.filter(
            source=source,
        )

    if currency:
        queryset = queryset.filter(
            currency=currency.upper(),
        )

    return queryset


def get_revenue_by_period(
    user,
    period: str = PERIOD_30D,
    status: str = "confirmed",
) -> QuerySet:
    """
    Return revenue for a selected period.

    Supported:
        7d
        30d
        90d
        1y
    """

    days = PERIOD_DAYS.get(
        period,
        PERIOD_DAYS[PERIOD_30D],
    )

    now = timezone.now()

    start_date = (
        now - timedelta(days=days)
    )

    return (
        get_user_revenue(
            user,
            status=status,
        )
        .filter(
            created_at__gte=start_date,
            created_at__lte=now,
        )
    )


def get_previous_period_revenue(
    user,
    period: str = PERIOD_30D,
    status: str = "confirmed",
) -> QuerySet:
    """
    Return the period immediately before the selected period.

    Used by EarningsOverview to calculate growth.
    """

    days = PERIOD_DAYS.get(
        period,
        PERIOD_DAYS[PERIOD_30D],
    )

    now = timezone.now()

    current_start = (
        now - timedelta(days=days)
    )

    previous_start = (
        current_start
        - timedelta(days=days)
    )

    return (
        get_user_revenue(
            user,
            status=status,
        )
        .filter(
            created_at__gte=previous_start,
            created_at__lt=current_start,
        )
    )


def get_revenue_by_source(
    user,
    period: str = PERIOD_30D,
    status: str = "confirmed",
    currency: str | None = None,
):
    """
    Return revenue source breakdown converted
    to the requested display currency.
    """

    queryset = get_revenue_by_period(
        user,
        period=period,
        status=status,
    )

    target_currency = validate_currency(
        currency
    )

    rows = (
        queryset
        .values(
            "source",
            "currency",
        )
        .annotate(
            total=Sum("amount"),
            count=Count("id"),
        )
        .order_by(
            "-total",
        )
    )

    converted_rows = []

    grand_total = 0.0

    for row in rows:

        source_currency = validate_currency(
            row["currency"]
        )

        amount = convert_amount(
            row["total"] or 0,
            source_currency,
            target_currency,
        )

        amount_float = float(amount)

        grand_total += amount_float

        converted_rows.append({
            "id": row["source"],
            "key": row["source"],
            "name": row["source"].replace(
                "_",
                " ",
            ).title(),
            "source": row["source"],
            "amount": amount_float,
            "currency": target_currency,
            "transactionCount": (
                row["count"] or 0
            ),
        })

    for row in converted_rows:
        row["percentage"] = round(
            (
                row["amount"]
                / grand_total
                * 100
            )
            if grand_total
            else 0.0,
            2,
        )

    return converted_rows


def get_revenue_source_totals(
    user,
    period: str = PERIOD_30D,
):
    """
    Return only the totals needed for a revenue
    source breakdown.
    """

    queryset = get_revenue_by_period(
        user,
        period=period,
    )

    return (
        queryset
        .values("source")
        .annotate(
            total=Sum("amount"),
        )
        .order_by("-total")
    )


def get_revenue_chart(
    user,
    period: str = PERIOD_30D,
    status: str = "confirmed",
    currency: str | None = None,
):
    """
    Return daily revenue totals converted
    to the requested display currency.
    """

    queryset = get_revenue_by_period(
        user,
        period=period,
        status=status,
    )

    target_currency = validate_currency(
        currency
    )

    rows = (
        queryset
        .annotate(
            date=TruncDate(
                "created_at",
            )
        )
        .values(
            "date",
            "currency",
        )
        .annotate(
            amount=Sum("amount"),
        )
        .order_by(
            "date",
        )
    )

    results = []

    for row in rows:

        source_currency = validate_currency(
            row["currency"]
        )

        amount = convert_amount(
            row["amount"] or 0,
            source_currency,
            target_currency,
        )

        results.append({
            "date": row["date"],
            "amount": float(amount),
            "currency": target_currency,
        })

    return results


def get_total_revenue(
    user,
    period: str | None = None,
    status: str = "confirmed",
):
    """
    Return total revenue for the requested period.
    """

    if period:
        queryset = get_revenue_by_period(
            user,
            period=period,
            status=status,
        )
    else:
        queryset = get_user_revenue(
            user,
            status=status,
        )

    return (
        queryset
        .aggregate(
            total=Sum("amount"),
        )
        .get("total")
        or 0
    )


def get_revenue_count(
    user,
    period: str | None = None,
    status: str = "confirmed",
):
    """
    Return number of revenue records.
    """

    if period:
        queryset = get_revenue_by_period(
            user,
            period=period,
            status=status,
        )
    else:
        queryset = get_user_revenue(
            user,
            status=status,
        )

    return queryset.count()

def get_revenue_data(
    user,
    period: str = PERIOD_30D,
    source: str | None = None,
    currency: str | None = None,
):
    """
    Build the complete response consumed by
    RevenueView.

    All monetary values are converted to the
    requested display currency.

    Includes:

        - revenue total
        - revenue count
        - source breakdown
        - chart data
        - selected source
    """

    revenue_queryset = get_revenue_by_period(
        user=user,
        period=period,
        status="confirmed",
    )

    if source:
        revenue_queryset = revenue_queryset.filter(
            source=source,
        )

    target_currency = validate_currency(
        currency
    )

    count = revenue_queryset.count()

    # --------------------------------------------------
    # TOTAL REVENUE
    # --------------------------------------------------

    total = 0.0

    total_rows = (
        revenue_queryset
        .values("currency")
        .annotate(
            total=Sum("amount"),
        )
    )

    for row in total_rows:

        source_currency = validate_currency(
            row["currency"]
        )

        converted_amount = convert_amount(
            row["total"] or 0,
            source_currency,
            target_currency,
        )

        total += float(
            converted_amount
        )

    # --------------------------------------------------
    # SOURCE BREAKDOWN
    # --------------------------------------------------

    source_rows = (
        revenue_queryset
        .values(
            "source",
            "currency",
        )
        .annotate(
            total=Sum("amount"),
            count=Count("id"),
        )
        .order_by(
            "-total",
        )
    )

    sources = []

    for row in source_rows:

        source_currency = validate_currency(
            row["currency"]
        )

        amount = convert_amount(
            row["total"] or 0,
            source_currency,
            target_currency,
        )

        amount_float = float(amount)

        percentage = (
            amount_float / total * 100
            if total
            else 0.0
        )

        sources.append({
            "id": row["source"],
            "key": row["source"],
            "name": row["source"].replace(
                "_",
                " ",
            ).title(),
            "source": row["source"],
            "amount": amount_float,
            "percentage": round(
                percentage,
                2,
            ),
            "currency": target_currency,
            "transactionCount": (
                row["count"] or 0
            ),
        })

    # --------------------------------------------------
    # DAILY CHART
    # --------------------------------------------------

    chart_rows = (
        revenue_queryset
        .annotate(
            date=TruncDate(
                "created_at",
            )
        )
        .values(
            "date",
            "currency",
        )
        .annotate(
            amount=Sum("amount"),
        )
        .order_by(
            "date",
        )
    )

    chart = []

    for row in chart_rows:

        source_currency = validate_currency(
            row["currency"]
        )

        amount = convert_amount(
            row["amount"] or 0,
            source_currency,
            target_currency,
        )

        chart.append({
            "date": row["date"],
            "amount": float(amount),
            "currency": target_currency,
        })

    # --------------------------------------------------
    # RESPONSE
    # --------------------------------------------------

    return {
        "period": period,
        "source": source,
        "total": total,
        "count": count,
        "currency": target_currency,
        "sources": sources,
        "chart": chart,
    }