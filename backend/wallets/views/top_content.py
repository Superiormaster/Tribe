from django.core.exceptions import ValidationError as DjangoValidationError

from rest_framework.exceptions import ValidationError as DRFValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from wallets.constants import (
    DEFAULT_PERIOD,
    MONETIZATION_PERIODS,
)
from wallets.selectors.top_content import get_top_content
from wallets.services.top_content import (
    build_top_content_response,
)
from wallets.utils.currency import validate_currency


class TopContentView(APIView):
    """
    GET /top-content/

    Query parameters:
        period=7d|30d|90d|1y
        limit=1..50
        currency=NGN|USD|GBP|EUR
    """

    permission_classes = [IsAuthenticated]

    def get(self, request):
        period = request.query_params.get(
            "period",
            DEFAULT_PERIOD,
        )

        if period not in MONETIZATION_PERIODS:
            return Response(
                {
                    "detail": "Unsupported period.",
                    "supported_periods": list(
                        MONETIZATION_PERIODS
                    ),
                },
                status=400,
            )

        raw_limit = request.query_params.get(
            "limit",
            "5",
        )

        try:
            limit = int(raw_limit)
        except (TypeError, ValueError):
            return Response(
                {"detail": "Limit must be an integer."},
                status=400,
            )

        if not 1 <= limit <= 50:
            return Response(
                {"detail": "Limit must be between 1 and 50."},
                status=400,
            )

        raw_currency = request.query_params.get(
            "currency",
            "NGN",
        )

        try:
            currency = validate_currency(raw_currency)
        except (
            ValueError,
            TypeError,
            DjangoValidationError,
            DRFValidationError,
        ):
            return Response(
                {
                    "detail": "Unsupported currency.",
                    "supported_currencies": [
                        "NGN",
                        "USD",
                        "GBP",
                        "EUR",
                    ],
                },
                status=400,
            )

        content_rows = get_top_content(
            user=request.user,
            period=period,
            limit=limit,
            currency=currency,
        )

        data = build_top_content_response(
            content_rows=content_rows,
            display_currency=currency,
        )

        return Response({
            "period": period,
            "limit": limit,
            "currency": currency,
            "content": data,
        })