from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from wallets.selectors.dashboard import (
    get_dashboard_data,
)

from wallets.services.dashboard import (
    MonetizationDashboardResponseSerializer,
)

from wallets.utils.currency import (
    validate_currency,
)


class MonetizationDashboardView(APIView):

    permission_classes = [
        IsAuthenticated,
    ]

    def get(self, request):
        requested_currency = (
            request.query_params.get(
                "currency"
            )
        )

        data = get_dashboard_data(
            request.user,
            currency=requested_currency,
        )

        serializer = (
            MonetizationDashboardResponseSerializer(
                data
            )
        )

        return Response(
            serializer.data
        )