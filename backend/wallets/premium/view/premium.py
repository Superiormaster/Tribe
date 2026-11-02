from rest_framework import generics, permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from wallets.premium.serializers.premium import (
    PremiumPlanSerializer,
    PremiumSubscriptionSerializer,
)

from wallets.premium.services.premium import (
    cancel_premium_subscription,
    get_current_subscription,
    list_premium_plans,
)


class PremiumPlanListView(generics.ListAPIView):
    """
    GET /wallets/premium/plans/
    """
    permission_classes = [permissions.AllowAny]
    serializer_class = PremiumPlanSerializer

    def get_queryset(self):
        return list_premium_plans()


class MyPremiumSubscriptionView(APIView):
    """
    GET /wallets/premium/subscription/
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        subscription = get_current_subscription(request.user)

        if not subscription:
            return Response({
                "has_premium": False,
                "subscription": None,
            })

        return Response({
            "has_premium": True,
            "subscription": PremiumSubscriptionSerializer(
                subscription,
                context={"request": request},
            ).data,
        })


class CancelPremiumSubscriptionView(APIView):
    """
    POST /wallets/premium/subscription/cancel/
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        subscription = cancel_premium_subscription(
            request.user
        )

        return Response({
            "detail": (
                "Your subscription has been marked as cancelled."
            ),
            "subscription": PremiumSubscriptionSerializer(
                subscription,
                context={"request": request},
            ).data,
        })