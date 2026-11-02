from rest_framework import serializers

from challenges.models import HeadToHeadMatch
from users.utils import get_user_avatar


class HeadToHeadMatchSerializer(serializers.ModelSerializer):
    player_one_username = serializers.CharField(
        source="player_one.username",
        read_only=True,
        default=None,
    )

    player_one_name = serializers.SerializerMethodField()
    player_one_avatar_url = serializers.SerializerMethodField()

    player_two_username = serializers.CharField(
        source="player_two.username",
        read_only=True,
        default=None,
    )

    player_two_name = serializers.SerializerMethodField()
    player_two_avatar_url = serializers.SerializerMethodField()

    winner_username = serializers.CharField(
        source="winner.username",
        read_only=True,
        default=None,
    )

    class Meta:
        model = HeadToHeadMatch
        fields = [
            "id",
            "challenge",
            "season",

            "player_one",
            "player_one_username",
            "player_one_name",
            "player_one_avatar_url",

            "player_two",
            "player_two_username",
            "player_two_name",
            "player_two_avatar_url",

            "mode",
            "status",
            "entry_fee",
            "player_one_score",
            "player_two_score",
            "current_round",
            "total_rounds",
            "winner",
            "winner_username",
            "scheduled_at",
            "season_day",
            "started_at",
            "completed_at",
            "expires_at",
            "created_at",
        ]

        read_only_fields = fields

    def get_player_one_name(self, obj):
        user = obj.player_one
    
        if not user:
            return None
    
        return user.full_name or user.username
  
    def get_player_two_name(self, obj):
        user = obj.player_two
    
        if not user:
            return None
    
        return user.full_name or user.username
  
    def get_player_one_avatar_url(self, obj):
        if not obj.player_one:
            return None
    
        return get_user_avatar(obj.player_one)
  
    def get_player_two_avatar_url(self, obj):
        if not obj.player_two:
            return None
    
        return get_user_avatar(obj.player_two)