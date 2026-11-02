from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.pagination import PageNumberPagination

from wallets.models import WalletTransaction

from wallets.serializers import (
    WalletTransactionSerializer,
)

from wallets.services.exchange_rates import (
    convert_amount,
)

from wallets.utils.currency import (
    validate_currency,
)


class TransactionPagination(
    PageNumberPagination
):
    page_size = 20

    page_size_query_param = "page_size"

    max_page_size = 100


class TransactionListView(APIView):

    permission_classes = [
        IsAuthenticated,
    ]

    def get(self, request):

        wallet = getattr(
            request.user,
            "wallet",
            None,
        )

        if wallet is None:
            return Response({
                "count": 0,
                "next": None,
                "previous": None,
                "available_balance": "0.00",
                "currency": "NGN",
                "results": [],
            })

        requested_currency = (
            request.query_params.get(
                "currency",
                wallet.currency,
            )
        )

        try:
            target_currency = validate_currency(
                requested_currency
            )
        except ValueError:
            return Response(
                {
                    "detail": "Unsupported currency."
                },
                status=400,
            )

        available_balance = convert_amount(
            wallet.available_balance or 0,
            wallet.currency,
            target_currency,
        )

        queryset = (
            WalletTransaction.objects
            .filter(
                wallet=wallet,
            )
            .select_related(
                "revenue",
                "withdrawal",
                "reward",
            )
            .order_by(
                "-created_at"
            )
        )

        status = request.query_params.get(
            "status"
        )

        if status:
            queryset = queryset.filter(
                status=status
            )

        transaction_type = (
            request.query_params.get("type")
        )

        if transaction_type:
            queryset = queryset.filter(
                transaction_type=transaction_type
            )

        paginator = TransactionPagination()

        page = paginator.paginate_queryset(
            queryset,
            request,
            view=self,
        )

        serialized = WalletTransactionSerializer(
            page,
            many=True,
        ).data

        results = []

        for item in serialized:

            source_currency = validate_currency(
                item.get("currency")
                or wallet.currency
            )

            amount = convert_amount(
                item.get("amount") or 0,
                source_currency,
                target_currency,
            )

            item["amount"] = float(amount)
            item["currency"] = target_currency

            results.append(item)

        response = paginator.get_paginated_response(
            results
        )

        response.data["available_balance"] = str(
            available_balance
        )

        response.data["currency"] = target_currency

        return response