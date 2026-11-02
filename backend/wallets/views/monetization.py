from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from wallets.services.monetization_progress import (
    get_monetization_progress,
)

from wallets.serializers import (
    MonetizationProgressSerializer,
)


class MonetizationProgressView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        data = get_monetization_progress(
            request.user
        )

        serializer = MonetizationProgressSerializer(
            data
        )

        return Response(serializer.data)