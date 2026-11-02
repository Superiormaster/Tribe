from django.db.models import Prefetch

from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from wallets.models import (
    WalletTransaction,
    Withdrawal,
    WithdrawalAudit,
)

from wallets.serializers.withdrawal_details import (
    WithdrawalDetailsSerializer,
)

class PendingWithdrawalListView(generics.ListAPIView):
    """
    List the authenticated user's withdrawals,
    excluding completed withdrawals.

    GET /api/wallets/withdrawals/pending/
    """

    serializer_class = WithdrawalDetailsSerializer

    permission_classes = [
        IsAuthenticated,
    ]

    def get_queryset(self):
        return (
            Withdrawal.objects
            .filter(
                wallet__user=self.request.user,
            )
            .exclude(
                status="completed",
            )
            .select_related(
                "wallet",
                "bank_account",
            )
            .prefetch_related(
                Prefetch(
                    "transactions",
                    queryset=WalletTransaction.objects.only(
                        "id",
                        "withdrawal_id",
                        "reference",
                        "transaction_type",
                        "direction",
                        "status",
                        "amount",
                        "currency",
                        "description",
                        "created_at",
                        "completed_at",
                    ),
                ),
                Prefetch(
                    "audit_entries",
                    queryset=WithdrawalAudit.objects.only(
                        "id",
                        "withdrawal_id",
                        "action",
                        "previous_status",
                        "new_status",
                        "reason",
                        "created_at",
                    ),
                ),
            )
            .order_by("-created_at")
        )

class WithdrawalDetailsView(generics.RetrieveAPIView):
    """
    Retrieve one withdrawal and its related details.
    
    GET /api/wallets/withdrawals/<id>/
    """
    
    serializer_class = WithdrawalDetailsSerializer
    
    permission_classes = [
        IsAuthenticated,
    ]
    
    lookup_field = "id"
    
    def get_queryset(self):
        return (
            Withdrawal.objects
            .filter(
                wallet__user=self.request.user,
            )
            .select_related(
                "wallet",
                "bank_account",
            )
            .prefetch_related(
                "transactions",
                "audit_entries",
            )
        )