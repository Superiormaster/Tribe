from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from wallets.selectors.revenue import (
    get_revenue_data,
)

from wallets.utils.currency import (
    validate_currency,
)


class RevenueView(APIView):
    """
    Return complete revenue data.

    GET /revenue/

    Query parameters:
        ?period=7d
        ?period=30d
        ?period=90d
        ?period=1y
        ?source=ads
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

        source = request.query_params.get(
            "source"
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

        data = get_revenue_data(
            user=request.user,
            period=period,
            source=source,
            currency=currency,
        )

        return Response(data)