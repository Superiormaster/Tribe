import logging

from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from wallets.serializers import (
    WithdrawalSerializer,
    WithdrawalCreateSerializer,
)

from wallets.services.withdrawals import (
    create_withdrawal,
    WithdrawalError,
    InsufficientBalanceError,
    InvalidBankAccountError,
)


logger = logging.getLogger(__name__)


class WithdrawalCreateView(APIView):
    """
    Create a withdrawal request.

    POST /withdraw/

    Example:
    {
        "amount": "50000.00",
        "bank_account_id": 12
    }
    """

    permission_classes = [
        IsAuthenticated,
    ]

    def post(self, request):
        input_serializer = WithdrawalCreateSerializer(
            data=request.data
        )

        input_serializer.is_valid(
            raise_exception=True
        )

        validated_data = input_serializer.validated_data

        metadata = {
            "ip_address": request.META.get(
                "REMOTE_ADDR"
            ),
            "user_agent": request.META.get(
                "HTTP_USER_AGENT",
                "",
            )[:500],
        }

        try:
            result = create_withdrawal(
                user=request.user,
                amount=validated_data["amount"],
                bank_account_id=validated_data[
                    "bank_account_id"
                ],
                currency=validated_data["currency"],
                metadata=metadata,
            )

        except InsufficientBalanceError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        except InvalidBankAccountError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        except WithdrawalError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        except Exception:
            logger.exception(
                "Failed to create withdrawal request for user %s",
                request.user.pk,
            )

            return Response(
                {
                    "detail": (
                        "Unable to create withdrawal request. "
                        "Please try again later."
                    )
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        output_serializer = WithdrawalSerializer(
            result["withdrawal"]
        )

        return Response(
            {
                "detail": (
                    "Your withdrawal request has been submitted. "
                    "Tribe will respond within seven days."
                ),
                "withdrawal": output_serializer.data,
            },
            status=status.HTTP_201_CREATED,
        )