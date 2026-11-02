from django.core.exceptions import ValidationError
from django.shortcuts import get_object_or_404

from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from wallets.premium.models import PremiumPlan, CreatorPremium

from wallets.premium.services.trbc_payment import (
    pay_premium_with_trbc,
    get_trbc_premium_quote
)


class StartTribePremiumCheckoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        plan_id = request.data.get("plan_id")

        if not plan_id:
            return Response(
                {"detail": "plan_id is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )


        plan = get_object_or_404(
            PremiumPlan,
            id=plan_id,
            is_active=True,
        )

        try:
            result = pay_premium_with_trbc(
                request.user,
                plan,
            )

        except ValidationError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        except Exception as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            result,
            status=(
                status.HTTP_201_CREATED
            ),
        )


class TribePremiumTRBCQuoteView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        plan_id = request.data.get("plan_id")

        if not plan_id:
            return Response(
                {"detail": "plan_id is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        plan = get_object_or_404(
            PremiumPlan,
            id=plan_id,
            is_active=True,
        )

        try:
            result = get_trbc_premium_quote(
                request.user,
                plan,
            )
        except ValidationError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(result, status=status.HTTP_200_OK)
