from rest_framework import status
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from challenges.serializers import (
    ChallengeDetailSerializer,
)

from challenges.services.settlement import (
    settle_completed_challenge,
)


class SettleChallengeView(APIView):
    """
    Settle a completed challenge.

    Admin/backend operation only.
    """

    permission_classes = [
        IsAdminUser
    ]

    def post(self, request, challenge_id):
        try:
            challenge = settle_completed_challenge(
                challenge_id=challenge_id
            )

        except ValueError as exc:
            return Response(
                {
                    "detail": str(exc)
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = ChallengeDetailSerializer(
            challenge
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK,
        )