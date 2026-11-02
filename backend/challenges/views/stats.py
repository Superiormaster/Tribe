from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from challenges.models import ChallengeStats
from challenges.serializers import ChallengeStatsSerializer


class MyChallengeStatsView(
    generics.ListAPIView
):
    permission_classes = [
        IsAuthenticated
    ]

    serializer_class = ChallengeStatsSerializer

    def get_queryset(self):
        return (
            ChallengeStats.objects
            .filter(
                user=self.request.user
            )
            .order_by("game_type")
        )