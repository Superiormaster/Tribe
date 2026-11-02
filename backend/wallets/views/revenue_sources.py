from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from wallets.selectors.revenue import (
    get_revenue_by_source,
)

from wallets.utils.currency import (
    validate_currency,
)


class RevenueSourcesView(APIView):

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

        sources = get_revenue_by_source(
            user=request.user,
            period=period,
            currency=currency,
        )

        return Response({
            "period": period,
            "currency": currency,
            "sources": sources,
        })