from decimal import Decimal, ROUND_HALF_UP

from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.pagination import PageNumberPagination
from rest_framework.exceptions import ValidationError as DRFValidationError
from django.core.exceptions import ValidationError as DjangoValidationError

from wallets.models import AudienceReward
from wallets.serializers import AudienceRewardSerializer

from wallets.constants import TRBC_CURRENCY
from wallets.utils.currency import validate_currency
from wallets.services.exchange_rates import convert_amount
from wallets.services.tribe_coin import (
    get_trbc_withdrawal_rate,
)


MONEY_PLACES = Decimal("0.01")
RATE_PLACES = Decimal("0.00000001")


def _decimal(value):
    return Decimal(str(value or 0))


def _round_money(value):
    return _decimal(value).quantize(
        MONEY_PLACES,
        rounding=ROUND_HALF_UP,
    )


class RewardPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 100


class RewardListView(APIView):
    """
    List audience rewards belonging to the authenticated user.

    GET /api/wallets/rewards/

    Query parameters:
        currency=NGN|USD|GBP|EUR
        claimed=true|false
        page=1
        page_size=20
    """

    permission_classes = [IsAuthenticated]

    def get(self, request):
        requested_currency = (
            request.query_params.get("currency", "NGN")
            .strip()
            .upper()
        )

        # 1. Validate the requested display currency.
        try:
            display_currency = validate_currency(
                requested_currency
            )
        except (
            ValueError,
            TypeError,
            DjangoValidationError,
            DRFValidationError,
        ):
            return Response(
                {"detail": "Unsupported currency."},
                status=400,
            )

        # 2. Calculate the reference value of one TRBC.
        try:
            conversion_rate = get_trbc_withdrawal_rate(
                display_currency
            )
        except (
            ValueError,
            TypeError,
            DjangoValidationError,
            DRFValidationError,
        ):
            return Response(
                {
                    "detail": (
                        "Unable to calculate the TRBC "
                        "conversion rate."
                    )
                },
                status=400,
            )

        # 3. Load the authenticated user's rewards.
        queryset = (
            AudienceReward.objects
            .filter(user=request.user)
            .order_by("-created_at")
        )

        claimed = request.query_params.get("claimed")

        if claimed is not None:
            claimed = claimed.strip().lower()

            if claimed == "true":
                queryset = queryset.filter(
                    status="claimed"
                )
            elif claimed == "false":
                queryset = queryset.filter(
                    status="available"
                )
            else:
                return Response(
                    {
                        "detail": (
                            "The claimed parameter must "
                            "be true or false."
                        )
                    },
                    status=400,
                )

        # 4. Paginate the reward records.
        paginator = RewardPagination()

        page = paginator.paginate_queryset(
            queryset,
            request,
            view=self,
        )

        data = []

        # 5. Convert each reward's monetary amount into
        # the selected display currency.
        for reward in page:
            serialized = dict(
                AudienceRewardSerializer(reward).data
            )

            source_currency = validate_currency(
                reward.currency
            )

            converted_amount = convert_amount(
                reward.amount,
                source_currency,
                display_currency,
            )

            serialized["amount"] = str(
                _round_money(converted_amount)
            )

            serialized["currency"] = display_currency

            data.append(serialized)

        # 6. Return the paginated rewards and TRBC rate.
        response = paginator.get_paginated_response(data)

        response.data["conversion_rate"] = {
            "base_currency": TRBC_CURRENCY,
            "target_currency": display_currency,
            "rate": format(
                conversion_rate.quantize(
                    RATE_PLACES,
                    rounding=ROUND_HALF_UP,
                ),
                "f",
            ),
            "rate_type": "reference_withdrawal_value",
            "guaranteed_cash_value": False,
        }

        return response