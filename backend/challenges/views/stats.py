from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated

from challenges.models import ChallengeStats
from challenges.serializers import ChallengeStatsSerializer


class MyChallengeStatsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user

        stats = ChallengeStats.objects.filter(
            user=user
        ).order_by("game_type")

        return Response({
            "reputation_points": user.reputation_score,
            "game_stats": ChallengeStatsSerializer(
                stats,
                many=True,
            ).data,
        })