# referrals/views.py

import logging

from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import generics, status
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from referrals.serializers import (
    ReferralAttributionSerializer,
    ReferralCodeSerializer,
    ReferralCodeDetailsSerializer,
    ReferralHistorySerializer,
    ReferralRewardSerializer,
    ReferralSummarySerializer,
)
from referrals.selectors import ReferralSelector
from referrals.services.referral import ReferralService
from referrals.models import Referral, ReferralReward


logger = logging.getLogger(__name__)


class MyReferralCodeView(APIView):
    """
    GET /api/referrals/code/

    Retrieve or create the authenticated user's referral code.
    """

    permission_classes = [IsAuthenticated]

    def get(self, request):
        try:
            referral_code = ReferralService.get_or_create_referral_code(
                request.user
            )
        except DjangoValidationError as exc:
            raise ValidationError({
                "detail": exc.messages,
            })

        serializer = ReferralCodeSerializer(referral_code)

        return Response(
            serializer.data,
            status=status.HTTP_200_OK,
        )


class ReferralSummaryView(APIView):
    """
    GET /api/referrals/summary/

    Return referral dashboard statistics for the authenticated user.
    """

    permission_classes = [IsAuthenticated]

    def get(self, request):
        summary = ReferralSelector.get_referral_summary(
            request.user
        )

        serializer = ReferralSummarySerializer(data=summary)
        serializer.is_valid(raise_exception=True)

        return Response(
            serializer.data,
            status=status.HTTP_200_OK,
        )


class ReferralHistoryView(generics.ListAPIView):
    """
    GET /api/referrals/history/

    List referrals made by the authenticated user.

    Optional query parameter:
        ?status=pending
        ?status=qualified
        ?status=rewarded
        ?status=rejected
    """

    permission_classes = [IsAuthenticated]
    serializer_class = ReferralHistorySerializer

    def get_queryset(self):
        referral_status = self.request.query_params.get("status")

        allowed_statuses = {
            Referral.STATUS_PENDING,
            Referral.STATUS_QUALIFIED,
            Referral.STATUS_REWARDED,
            Referral.STATUS_REJECTED,
        }

        if referral_status and referral_status not in allowed_statuses:
            raise ValidationError({
                "status": "Invalid referral status."
            })

        return ReferralSelector.get_user_referrals(
            self.request.user,
            status=referral_status or None,
        )


class ReferralRewardsView(generics.ListAPIView):
    """
    GET /api/referrals/rewards/

    List referral rewards belonging to the authenticated user.

    Optional query parameter:
        ?status=pending
        ?status=credited
        ?status=reversed
    """

    permission_classes = [IsAuthenticated]
    serializer_class = ReferralRewardSerializer

    def get_queryset(self):

        reward_status = self.request.query_params.get("status")

        allowed_statuses = {
            ReferralReward.STATUS_PENDING,
            ReferralReward.STATUS_CREDITED,
            ReferralReward.STATUS_REVERSED,
        }

        if reward_status and reward_status not in allowed_statuses:
            raise ValidationError({
                "status": "Invalid referral reward status."
            })

        return ReferralSelector.get_user_referral_rewards(
            self.request.user,
            status=reward_status or None,
        )


class ValidateReferralCodeView(APIView):
    """
    POST /api/referrals/validate/

    Validate a referral code before registration.

    Request:
        {
            "referral_code": "ABC123XYZ0"
        }

    This endpoint validates the code only. It does not create a referral
    or grant a reward.
    """

    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = ReferralAttributionSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)

        code = serializer.validated_data["referral_code"]

        try:
            referral_code = ReferralService.get_active_referral_code(
                code
            )
        except DjangoValidationError:
            return Response(
                {
                    "valid": False,
                    "message": "This referral code is invalid or inactive.",
                },
                status=status.HTTP_200_OK,
            )

        if referral_code.user_id == request.user.pk:
            return Response(
                {
                    "valid": False,
                    "message": "You cannot use your own referral code.",
                },
                status=status.HTTP_200_OK,
            )

        return Response(
            {
                "valid": True,
                "message": "Referral code is valid.",
            },
            status=status.HTTP_200_OK,
        )


class MyReferralCodeDetailsView(APIView):
    """
    GET /api/referrals/code/details/

    Retrieve referral-code details without creating a code.
    """

    permission_classes = [IsAuthenticated]

    def get(self, request):
        details = ReferralSelector.get_referral_code_details(
            request.user
        )

        if details is None:
            return Response(
                {
                    "detail": "No referral code exists for this account yet."
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        serializer = ReferralCodeDetailsSerializer(data=details)
        serializer.is_valid(raise_exception=True)

        return Response(
            serializer.data,
            status=status.HTTP_200_OK,
        )