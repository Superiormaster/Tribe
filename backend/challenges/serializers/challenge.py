from rest_framework import serializers

from challenges.models import (
    Challenge,
    ChallengeEntry,
    ChallengePrizeRule,
    HeadToHeadMatch,
)
from challenges.services.utils import serialize_decimal


class ChallengePrizeRuleSerializer(
    serializers.ModelSerializer
):
    class Meta:
        model = ChallengePrizeRule
        fields = [
            "id",
            "rank_from",
            "rank_to",
            "percentage",
        ]

        read_only_fields = [
            "id",
        ]


class ChallengeListSerializer(
    serializers.ModelSerializer
):
    prize_rules = ChallengePrizeRuleSerializer(
        many=True,
        read_only=True,
    )

    participant_count = serializers.IntegerField(
        source="active_participants",
        read_only=True,
    )
    game_type = serializers.SerializerMethodField()
    current_entry_fee = serializers.SerializerMethodField()
    entry_fee = serializers.SerializerMethodField()
    prize_pool = serializers.SerializerMethodField()

    class Meta:
        model = Challenge
        fields = [
            "id",
            "title",
            "slug",
            "description",
            "challenge_type",
            "game_type",
            "difficulty",
            "status",
            "entry_fee",
            "prize_pool",
            "max_participants",
            "min_participants",
            "starts_at",
            "ends_at",
            "current_entry_fee",
            "duration_seconds",
            "prize_rules",
            "participant_count",
        ]

        read_only_fields = [
            "id",
            "status",
            "prize_pool",
            "participant_count",
            "game_type",
        ]

    def get_game_type(self, obj):
        if obj.challenge_type != Challenge.TYPE_HEAD_TO_HEAD:
            return None
    
        return (
            obj.content_config or {}
        ).get("game_type")
  
    def get_entry_fee(self, obj):
        return serialize_decimal(obj.entry_fee)

    def get_prize_pool(self, obj):
        return serialize_decimal(obj.prize_pool)

    def get_current_entry_fee(self, obj):
        if obj.challenge_type != Challenge.TYPE_HEAD_TO_HEAD:
            return obj.entry_fee
    
        waiting_match = (
            HeadToHeadMatch.objects
            .filter(
                challenge=obj,
                status=HeadToHeadMatch.STATUS_WAITING,
                player_two__isnull=True,
            )
            .order_by("-created_at")
            .first()
        )
    
        if not waiting_match:
            return None
    
        return serialize_decimal(waiting_match.entry_fee)


class ChallengeDetailSerializer(
    serializers.ModelSerializer
):
    prize_rules = ChallengePrizeRuleSerializer(
        many=True,
        read_only=True,
    )

    participant_count = serializers.IntegerField(
        source="active_participants",
        read_only=True,
    )
    game_type = serializers.SerializerMethodField()
    current_entry_fee = serializers.SerializerMethodField()
    entry_fee = serializers.SerializerMethodField()
    prize_pool = serializers.SerializerMethodField()

    class Meta:
        model = Challenge
        fields = [
            "id",
            "title",
            "slug",
            "description",
            "challenge_type",
            "game_type",
            "difficulty",
            "status",
            "entry_fee",
            "prize_pool",
            "max_participants",
            "min_participants",
            "starts_at",
            "current_entry_fee",
            "ends_at",
            "duration_seconds",
            "scoring_config",
            "prize_config",
            "external_provider",
            "external_id",
            "prize_rules",
            "participant_count",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "status",
            "prize_pool",
            "external_provider",
            "external_id",
            "participant_count",
            "created_at",
            "updated_at",
            "game_type",
        ]

    def get_game_type(self, obj):
      if obj.challenge_type != Challenge.TYPE_HEAD_TO_HEAD:
          return None
  
      return (
          obj.content_config or {}
      ).get("game_type")

    def get_entry_fee(self, obj):
        return serialize_decimal(obj.entry_fee)

    def get_prize_pool(self, obj):
        return serialize_decimal(obj.prize_pool)

    def get_current_entry_fee(self, obj):
        if obj.challenge_type != Challenge.TYPE_HEAD_TO_HEAD:
            return obj.entry_fee
    
        waiting_match = (
            HeadToHeadMatch.objects
            .filter(
                challenge=obj,
                status=HeadToHeadMatch.STATUS_WAITING,
                player_two__isnull=True,
            )
            .order_by("-created_at")
            .first()
        )
    
        if not waiting_match:
            return None
    
        return serialize_decimal(waiting_match.entry_fee)


class ChallengeCreateSerializer(
    serializers.ModelSerializer
):
    class Meta:
        model = Challenge
        fields = [
            "title",
            "slug",
            "description",
            "challenge_type",
            "difficulty",
            "entry_fee",
            "max_participants",
            "min_participants",
            "starts_at",
            "ends_at",
            "duration_seconds",
            "scoring_config",
            "prize_config",
        ]

    def validate(self, attrs):
        starts_at = attrs.get("starts_at")
        ends_at = attrs.get("ends_at")

        if starts_at and ends_at:
            if ends_at <= starts_at:
                raise serializers.ValidationError({
                    "ends_at": (
                        "End time must be after start time."
                    )
                })

        min_participants = attrs.get(
            "min_participants"
        )

        max_participants = attrs.get(
            "max_participants"
        )

        if (
            min_participants
            and max_participants
            and min_participants > max_participants
        ):
            raise serializers.ValidationError({
                "min_participants": (
                    "Minimum participants cannot exceed "
                    "maximum participants."
                )
            })

        return attrs


class ChallengeEntryRequestSerializer(
    serializers.Serializer
):
    challenge_id = serializers.IntegerField(
        min_value=1
    )