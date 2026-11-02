from rest_framework.decorators import (
    api_view,
    permission_classes,
)

from rest_framework.permissions import (
    IsAuthenticated,
)

from rest_framework.response import Response

from rest_framework import status

from wallets.serializers import (
    TribeCoinWithdrawalSerializer,
)

from wallets.tribe_coins.withdrawal_service import (
    TribeCoinWithdrawalService,
    InsufficientRewardCoinsError,
    InvalidWithdrawalAmountError,
    RewardsNotMonetizedError,
)

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def tribe_coin_withdraw(request):

    serializer = TribeCoinWithdrawalSerializer(
        data=request.data
    )

    serializer.is_valid(
        raise_exception=True
    )

    try:
        withdrawal_limits = (
            TribeCoinWithdrawalService.get_withdrawal_limits(
                request.user
            )
        )
    except Exception:
        return Response(
            {
                "error": (
                    "Withdrawal limits are temporarily "
                    "unavailable. Please try again."
                )
            },
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    try:

        withdrawal = (
            TribeCoinWithdrawalService
            .create_withdrawal(
                user=request.user,
                trbc_amount=(
                    serializer.validated_data[
                        "trbc_amount"
                    ]
                ),
                balance_type=(
                    serializer.validated_data[
                        "balance_type"
                    ]
                ),
            )
        )

    except InsufficientRewardCoinsError as exc:

        return Response(
            {"error": str(exc)},
            status=status.HTTP_400_BAD_REQUEST,
        )

    except InvalidWithdrawalAmountError as exc:

        return Response(
            {"error": str(exc)},
            status=status.HTTP_400_BAD_REQUEST,
        )

    except RewardsNotMonetizedError as exc:
        return Response(
            {"error": str(exc)},
            status=status.HTTP_400_BAD_REQUEST,
        )

    return Response(
        {
            "success": True,
            "message": (
                "Your earned TRBC was converted "
                "to your wallet successfully."
            ),
            "withdrawal": {
                "id": withdrawal.id,
                "reference": withdrawal.reference,
                "trbc_amount": str(
                    withdrawal.trbc_amount
                ),
                "trbc_rate_usd": str(
                    withdrawal.trbc_rate_usd
                ),
                "usd_amount": str(
                    withdrawal.usd_amount
                ),
                "usd_ngn_rate": str(
                    withdrawal.usd_ngn_rate
                ),
                "wallet_amount": str(
                    withdrawal.wallet_amount
                ),
                "wallet_currency": (
                    withdrawal.wallet_currency
                ),
                "status": withdrawal.status,
                "created_at": (
                    withdrawal.created_at
                ),
                "completed_at": (
                    withdrawal.completed_at
                ),
            },
            "withdrawal_limits": {
                "currency": withdrawal_limits["currency"],
                "minimum": withdrawal_limits["minimum"],
                "maximum": withdrawal_limits["maximum"],
            },
        },
        status=status.HTTP_201_CREATED,
    )

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def tribe_coin_withdrawal_limits(request):
    try:
        limits = (
            TribeCoinWithdrawalService.get_withdrawal_limits(
                request.user
            )
        )

    except Exception:
        return Response(
            {
                "error": (
                    "Withdrawal limits are temporarily "
                    "unavailable. Please try again."
                )
            },
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    return Response(
        {
            "currency": limits["currency"],
            "minimum": str(limits["minimum"]),
        },
        status=status.HTTP_200_OK,
    )