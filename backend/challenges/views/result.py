from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from challenges.models import ChallengeResult
from challenges.serializers import (
    ChallengeResultSerializer,
    ChallengeRewardSerializer,
)


class MyChallengeResultsView(
    generics.ListAPIView
):
    """
    Results belonging to the authenticated user.
    """

    permission_classes = [
        IsAuthenticated
    ]

    serializer_class = ChallengeResultSerializer

    def get_queryset(self):
        return (
            ChallengeResult.objects
            .filter(
                entry__user=self.request.user
            )
            .select_related(
                "entry",
                "entry__challenge",
            )
            .order_by("-settled_at")
        )


class ChallengeResultDetailView(
    generics.RetrieveAPIView
):
    """
    View one result belonging to the authenticated user.
    """

    permission_classes = [
        IsAuthenticated
    ]

    serializer_class = ChallengeResultSerializer

    def get_queryset(self):
        return (
            ChallengeResult.objects
            .filter(
                entry__user=self.request.user
            )
            .select_related(
                "entry",
                "entry__challenge",
            )
        )

    lookup_url_kwarg = "result_id"