from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from wallets.tribe_coins.models import (
    TribeCoinAccount,
    TribeCoinTransaction,
    CoinConversionRate,
)

from wallets.tribe_coins.services import (
    TribeCoinService,
    InsufficientCoinsError,
    InvalidCoinAmountError,
)

from wallets.serializers import (
    TribeCoinAccountSerializer,
    TribeCoinTransactionSerializer,
    CoinConversionRateSerializer,
    CoinRewardPoolSerializer,
    TribeCoinSpendSerializer,
)

from rest_framework.pagination import PageNumberPagination


class TribeCoinTransactionPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = "page_size"
    max_page_size = 50


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def tribe_coin_balance(request):
    account, _ = TribeCoinAccount.objects.get_or_create(
        user=request.user
    )

    serializer = TribeCoinAccountSerializer(
        account
    )

    return Response(serializer.data)

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def tribe_coin_transactions(request):
    account, _ = TribeCoinAccount.objects.get_or_create(
        user=request.user
    )

    transactions = (
        TribeCoinTransaction.objects
        .filter(account=account)
        .order_by("-created_at", "-id")
    )

    paginator = TribeCoinTransactionPagination()

    page = paginator.paginate_queryset(
        transactions,
        request,
    )

    serializer = TribeCoinTransactionSerializer(
        page,
        many=True,
    )

    return paginator.get_paginated_response(
        serializer.data
    )

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def tribe_coin_conversion(request):
    rates = (
        CoinConversionRate.objects
        .filter(
            rate_type=CoinConversionRate.RATE_PURCHASE,
            is_active=True,
        )
        .order_by("currency")
    )

    serializer = CoinConversionRateSerializer(
        rates,
        many=True,
    )

    return Response(
        {
            "rate_type": CoinConversionRate.RATE_PURCHASE,
            "currency": "TRBC",
            "rates": serializer.data,
        }
    )

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def tribe_coin_rewards(request):
    account, _ = TribeCoinAccount.objects.get_or_create(
        user=request.user
    )

    rewards = (
        TribeCoinTransaction.objects
        .filter(
            account=account,
            transaction_type=TribeCoinTransaction.TYPE_REWARD,
        )
        .order_by("-created_at")
    )

    serializer = TribeCoinTransactionSerializer(
        rewards,
        many=True,
    )

    return Response(serializer.data)

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def tribe_coin_spend(request):

    serializer = TribeCoinSpendSerializer(
        data=request.data
    )

    serializer.is_valid(
        raise_exception=True
    )

    amount = serializer.validated_data["amount"]
    source = serializer.validated_data["source"]

    description = serializer.validated_data.get(
        "description"
    )

    metadata = serializer.validated_data.get(
        "metadata",
        {},
    )

    try:

        transactions = TribeCoinService.spend(
            user=request.user,
            amount=amount,
            source=source,
            description=(
                description
                or f"Tribe Coin spending: {source}"
            ),
            metadata=metadata,
        )

    except InsufficientCoinsError as exc:

        return Response(
            {
                "error": str(exc),
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    except InvalidCoinAmountError as exc:

        return Response(
            {
                "error": str(exc),
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    response_serializer = (
        TribeCoinTransactionSerializer(
            transactions,
            many=True,
        )
    )

    return Response(
        {
            "transactions": response_serializer.data,
        },
        status=status.HTTP_201_CREATED,
    )
