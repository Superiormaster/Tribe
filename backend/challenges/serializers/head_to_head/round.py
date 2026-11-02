from rest_framework import serializers

from challenges.models import HeadToHeadRound
from challenges.services.head_to_head.engine import (
    HeadToHeadEngine,
)


class HeadToHeadRoundSerializer(
    serializers.ModelSerializer
):
    winner_username = serializers.CharField(
        source="winner.username",
        read_only=True,
        default=None,
    )

    game_state = serializers.SerializerMethodField()

    class Meta:
        model = HeadToHeadRound

        fields = [
            "id",
            "match",
            "round_type",
            "round_number",
            "status",
            "player_one_score",
            "player_two_score",
            "winner",
            "winner_username",
            "started_at",
            "ends_at",
            "completed_at",
            "game_state",
        ]

        read_only_fields = fields

    def get_game_state(self, round_obj):
        request = self.context.get("request")

        if request is None:
            return None

        user = getattr(request, "user", None)

        if not user or not user.is_authenticated:
            return None

        match = round_obj.match

        if user.id not in (
            match.player_one_id,
            match.player_two_id,
        ):
            return None

        game_engine = (
            HeadToHeadEngine.get_game_engine(
                round_obj.round_type
            )
        )

        # Signal has a different, keyword-only signature.
        if round_obj.round_type == (
            HeadToHeadRound.TYPE_SIGNAL
        ):
            return game_engine.get_player_view(
                round_obj=round_obj,
                user_id=user.id,
            )

        # Memory and Shift expect the user object.
        if hasattr(game_engine, "get_public_state"):
            return game_engine.get_public_state(
                round_obj=round_obj,
                user=user,
            )

        return None