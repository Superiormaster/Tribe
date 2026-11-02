from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from wallets.models import BankAccount
from wallets.serializers import BankAccountSerializer


class BankAccountListCreateView(APIView):
    """
    List and create the authenticated user's payout accounts.

    GET  /payments/
    POST /payments/
    """

    permission_classes = [
        IsAuthenticated,
    ]

    def get(self, request):
        accounts = (
            BankAccount.objects
            .filter(
                user=request.user,
                is_active=True,
            )
            .order_by(
                "-is_default",
                "-created_at",
            )
        )

        serializer = BankAccountSerializer(
            accounts,
            many=True,
        )

        return Response({
            "results": serializer.data,
        })

    def post(self, request):
        serializer = BankAccountSerializer(
            data=request.data
        )

        serializer.is_valid(
            raise_exception=True
        )

        account = serializer.save(
            user=request.user
        )

        return Response(
            BankAccountSerializer(account).data,
            status=201,
        )