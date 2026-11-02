from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from challenges.serializers import (
    ChallengeEntrySerializer,
    ChallengeEntryRequestSerializer,
)

from challenges.services.entry import (
    enter_challenge,
    withdraw_from_challenge,
)


class EnterChallengeView(APIView):
    """
    Enter a challenge and pay the TRBC entry fee.
    """

    permission_classes = [
        IsAuthenticated
    ]

    def post(self, request):
        serializer = (
            ChallengeEntryRequestSerializer(
                data=request.data
            )
        )

        serializer.is_valid(
            raise_exception=True
        )

        try:
            entry = enter_challenge(
                user=request.user,
                challenge_id=serializer.validated_data[
                    "challenge_id"
                ],
            )

        except ValueError as exc:
            return Response(
                {
                    "detail": str(exc)
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        response_serializer = (
            ChallengeEntrySerializer(entry)
        )

        return Response(
            response_serializer.data,
            status=status.HTTP_201_CREATED,
        )


class WithdrawFromChallengeView(APIView):
    """
    Voluntarily withdraw from an upcoming challenge.
    """

    permission_classes = [
        IsAuthenticated
    ]

    def post(self, request, challenge_id):
        try:
            entry = withdraw_from_challenge(
                user=request.user,
                challenge_id=challenge_id,
            )

        except ValueError as exc:
            return Response(
                {
                    "detail": str(exc)
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = ChallengeEntrySerializer(
            entry
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK,
        )


class MyChallengeEntriesView(
    APIView
):
    """
    Return the authenticated user's challenge entries.
    """

    permission_classes = [
        IsAuthenticated
    ]

    def get(self, request):
        entries = (
            request.user.challenge_entries
            .select_related("challenge")
            .order_by("-joined_at")
        )

        serializer = ChallengeEntrySerializer(
            entries,
            many=True,
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK,
        )


class MyChallengeEntryDetailView(
    APIView
):
    """
    Return one challenge entry belonging
    to the authenticated user.
    """

    permission_classes = [
        IsAuthenticated
    ]

    def get(self, request, entry_id):
        try:
            entry = (
                request.user.challenge_entries
                .select_related("challenge")
                .get(id=entry_id)
            )

        except request.user.challenge_entries.model.DoesNotExist:
            return Response(
                {
                    "detail": "Challenge entry not found."
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        serializer = ChallengeEntrySerializer(
            entry
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK,
        )