# wallet/views/revenue.py
# or wherever your revenue-related views live

from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from wallets.selectors.revenue import (
    get_revenue_chart,
)

from wallets.utils.currency import (
    validate_currency,
)


class RevenueChartView(APIView):
    """
    Return daily revenue chart data.

    GET /chart/

    Query parameters:
        ?period=7d
        ?period=30d
        ?period=90d
        ?period=1y
        ?currency=NGN
        ?currency=USD
        ?currency=GBP
        ?currency=EUR
    """

    permission_classes = [
        IsAuthenticated,
    ]

    def get(self, request):

        period = request.query_params.get(
            "period",
            "30d",
        )

        requested_currency = (
            request.query_params.get(
                "currency",
                "NGN",
            )
        )

        currency = validate_currency(
            requested_currency
        )

        chart = get_revenue_chart(
            user=request.user,
            period=period,
            currency=currency,
        )

        amounts = [
            float(point["amount"])
            for point in chart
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

        return Response({
            "currency": currency,
            "period": period,
            "metric": "revenue",
            "data": chart,
            "total": total,
            "average": average,
            "highest": highest,
            "lowest": lowest,
            "growth": 0.0,
        })