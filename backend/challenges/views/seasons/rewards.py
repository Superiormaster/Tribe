from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from challenges.services.HeadToHeadSeason.rewards import (
    HeadToHeadSeasonRewards,
)


def serialize_reward(reward):
    return {
      "id": reward.id,
      "season_id": reward.season_id,
      "player_id": reward.player.user_id,
      "username": reward.player.user.username,
      "rank": reward.rank,
      "amount": str(reward.amount),
      "transaction_id": reward.transaction_id,
      "reference": reward.reference,
      "processed_at": reward.processed_at,
      "created_at": reward.created_at,
    }


class HeadToHeadSeasonRewardsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, season_id):
        service = HeadToHeadSeasonRewards()

        rewards = service.get_rewards(season_id)

        return Response(
            [serialize_reward(reward) for reward in rewards]
        )


class HeadToHeadSeasonMyRewardView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, season_id):
        service = HeadToHeadSeasonRewards()

        reward = service.get_reward(
            season_id=season_id,
            user=request.user,
        )

        if not reward:
            return Response(
                {
                    "detail": "No reward found for you in this season."
                },
                status=404,
            )

        return Response(serialize_reward(reward))