from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.exceptions import ValidationError

from wallets.premium.models import CreatorPremium

from wallets.premium.services.creator_premium import (
    get_creator_premium_trbc_quote,
    purchase_creator_premium_with_trbc,
)


class CreatorPremiumTRBCQuoteView(APIView):
    """
    POST /wallets/creator-premium/trbc-quote/

    Returns the TRBC price and all three buyer balances.
    """

    permission_classes = [IsAuthenticated]

    def post(self, request):
        premium_id = request.data.get("premium_id")

        if not premium_id:
            return Response(
                {"detail": "premium_id is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            result = get_creator_premium_trbc_quote(
                user=request.user,
                premium_id=premium_id,
            )
        except ValidationError as exc:
            return Response(
                {"detail": exc.detail},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            result,
            status=status.HTTP_200_OK,
        )


class PurchaseCreatorPremiumWithTRBCView(APIView):
    """
    POST /wallets/creator-premium/purchase-trbc/

    Completes the purchase using TRBC.
    """

    permission_classes = [IsAuthenticated]

    def post(self, request):
        premium_id = request.data.get("premium_id")

        if not premium_id:
            return Response(
                {"detail": "premium_id is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            result = purchase_creator_premium_with_trbc(
                buyer=request.user,
                premium_id=premium_id,
            )
        except ValidationError as exc:
            return Response(
                {"detail": exc.detail},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            result,
            status=status.HTTP_201_CREATED,
        )