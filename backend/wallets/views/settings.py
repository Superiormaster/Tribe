from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from wallets.selectors.settings import (
    get_or_create_monetization_settings,
)
from wallets.serializers import (
    MonetizationSettingsSerializer,
)


class MonetizationSettingsView(APIView):
    """
    Get and update the authenticated user's
    monetization settings.
    """

    permission_classes = [
        IsAuthenticated,
    ]

    def get(self, request):
        monetization_settings = (
            get_or_create_monetization_settings(
                request.user
            )
        )

        serializer = MonetizationSettingsSerializer(
            monetization_settings
        )

        return Response(
            serializer.data
        )

    def patch(self, request):
        monetization_settings = (
            get_or_create_monetization_settings(
                request.user
            )
        )

        serializer = MonetizationSettingsSerializer(
            monetization_settings,
            data=request.data,
            partial=True,
        )

        serializer.is_valid(
            raise_exception=True
        )

        serializer.save()

        return Response(
            serializer.data
        )