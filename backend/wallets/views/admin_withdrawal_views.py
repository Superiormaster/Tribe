import logging

from django.db.models import Q, Prefetch
from django.shortcuts import get_object_or_404

from rest_framework import generics, status
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.serializers import (
    CharField,
    Serializer,
)
from rest_framework.views import APIView

from admin_panel.permissions import IsAdmin

from wallets.models import (
    Withdrawal,
    WithdrawalAudit,
    WalletTransaction,
)

from wallets.serializers import (
    AdminWithdrawalDetailsSerializer
)

from wallets.services.withdrawals import (
    WithdrawalError,
    InvalidBankAccountError,
    mark_withdrawal_under_review,
    approve_withdrawal,
    reject_withdrawal,
)


logger = logging.getLogger(__name__)


class AdminWithdrawalPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 100


class WithdrawalActionSerializer(Serializer):
    """
    Optional explanation for an admin withdrawal action.
    """

    reason = CharField(
        required=False,
        allow_blank=True,
        max_length=2000,
    )


class WithdrawalRejectionSerializer(Serializer):
    """
    A rejection must always have a reason.
    """

    reason = CharField(
        required=True,
        allow_blank=False,
        trim_whitespace=True,
        max_length=2000,
    )


def get_admin_withdrawal_queryset():
    """
    Return withdrawals with related records loaded efficiently.

    This function does not restrict by owner because it is
    exclusively used by admin-only endpoints.
    """

    return (
        Withdrawal.objects
        .select_related(
            "wallet",
            "wallet__user",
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
                    "actor_id",
                    "action",
                    "previous_status",
                    "new_status",
                    "reason",
                    "created_at",
                ).select_related("actor"),
            ),
        )
    )


class AdminWithdrawalListView(generics.ListAPIView):
    """
    List and filter withdrawal requests.

    GET /api/admin/withdrawals/
    """

    serializer_class = AdminWithdrawalDetailsSerializer

    permission_classes = [
        IsAuthenticated,
        IsAdmin,
    ]

    pagination_class = AdminWithdrawalPagination

    def get_queryset(self):
        queryset = get_admin_withdrawal_queryset()

        withdrawal_status = self.request.query_params.get(
            "status",
            "",
        ).strip().lower()

        allowed_statuses = {
            value
            for value, label in Withdrawal.STATUS_CHOICES
        }

        if withdrawal_status:
            if withdrawal_status not in allowed_statuses:
                # Return no records for an invalid status.
                return queryset.none()

            queryset = queryset.filter(
                status=withdrawal_status,
            )

        search = self.request.query_params.get(
            "search",
            "",
        ).strip()

        if search:
            queryset = queryset.filter(
                Q(reference__icontains=search)
                | Q(
                    provider_reference__icontains=search
                )
                | Q(
                    wallet__user__username__icontains=search
                )
                | Q(
                    wallet__user__email__icontains=search
                )
                | Q(
                    bank_account__account_name__icontains=search
                )
                | Q(
                    bank_account__account_number__icontains=search
                )
            )

        return queryset.order_by("-created_at")


class AdminWithdrawalDetailsView(
    generics.RetrieveAPIView
):
    """
    Retrieve a withdrawal and its related details.

    GET /api/admin/withdrawals/<id>/
    """

    serializer_class = AdminWithdrawalDetailsSerializer

    permission_classes = [
        IsAuthenticated,
        IsAdmin,
    ]

    lookup_field = "id"

    def get_queryset(self):
        return get_admin_withdrawal_queryset()


class AdminWithdrawalReviewView(APIView):
    """
    Begin reviewing a pending withdrawal.

    POST /api/admin/withdrawals/<id>/review/
    """

    permission_classes = [
        IsAuthenticated,
        IsAdmin,
    ]

    def post(self, request, id):
        input_serializer = WithdrawalActionSerializer(
            data=request.data,
        )

        input_serializer.is_valid(
            raise_exception=True,
        )

        reason = input_serializer.validated_data.get(
            "reason",
            "",
        )

        try:
            withdrawal = mark_withdrawal_under_review(
                id,
                actor=request.user,
                reason=reason,
            )

        except WithdrawalError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        except Exception:
            logger.exception(
                "Admin %s failed to review withdrawal %s",
                request.user.pk,
                id,
            )

            return Response(
                {
                    "detail": (
                        "Unable to begin withdrawal review."
                    )
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        return Response(
            {
                "detail": "Withdrawal moved into review.",
                "withdrawal": AdminWithdrawalDetailsSerializer(
                    withdrawal,
                    context={"request": request},
                ).data,
            },
            status=status.HTTP_200_OK,
        )


class AdminWithdrawalApproveView(APIView):
    """
    Approve a withdrawal for a future payout.

    This endpoint does not initiate a bank transfer.

    POST /api/admin/withdrawals/<id>/approve/
    """

    permission_classes = [
        IsAuthenticated,
        IsAdmin,
    ]

    def post(self, request, id):
        input_serializer = WithdrawalActionSerializer(
            data=request.data,
        )

        input_serializer.is_valid(
            raise_exception=True,
        )

        reason = input_serializer.validated_data.get(
            "reason",
            "",
        )

        try:
            withdrawal = approve_withdrawal(
                id,
                actor=request.user,
                reason=reason,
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
                "Admin %s failed to approve withdrawal %s",
                request.user.pk,
                id,
            )

            return Response(
                {
                    "detail": (
                        "Unable to approve this withdrawal."
                    )
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        return Response(
            {
                "detail": (
                    "Withdrawal approved. "
                    "No bank transfer has been initiated."
                ),
                "withdrawal": AdminWithdrawalDetailsSerializer(
                    withdrawal,
                    context={"request": request},
                ).data,
            },
            status=status.HTTP_200_OK,
        )


class AdminWithdrawalRejectView(APIView):
    """
    Reject a withdrawal and release its reserved funds.

    POST /api/admin/withdrawals/<id>/reject/

    Request body:
    {
        "reason": "The beneficiary account details could not be verified."
    }
    """

    permission_classes = [
        IsAuthenticated,
        IsAdmin,
    ]

    def post(self, request, id):
        input_serializer = WithdrawalRejectionSerializer(
            data=request.data,
        )

        input_serializer.is_valid(
            raise_exception=True,
        )

        reason = input_serializer.validated_data["reason"]

        try:
            withdrawal = reject_withdrawal(
                id,
                actor=request.user,
                reason=reason,
            )

        except WithdrawalError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        except Exception:
            logger.exception(
                "Admin %s failed to reject withdrawal %s",
                request.user.pk,
                id,
            )

            return Response(
                {
                    "detail": (
                        "Unable to reject this withdrawal."
                    )
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        return Response(
            {
                "detail": (
                    "Withdrawal rejected. "
                    "The reserved funds have been released."
                ),
                "withdrawal": AdminWithdrawalDetailsSerializer(
                    withdrawal,
                    context={"request": request},
                ).data,
            },
            status=status.HTTP_200_OK,
        )