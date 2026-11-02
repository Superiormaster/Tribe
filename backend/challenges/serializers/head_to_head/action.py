from rest_framework import serializers

from challenges.models import HeadToHeadAction


class HeadToHeadActionSerializer(serializers.ModelSerializer):
    class Meta:
        model = HeadToHeadAction
        fields = [
            "id",
            "match",
            "round",
            "player",
            "action",
            "action_key",
            "value",
            "result",
            "points_awarded",
            "timestamp",
        ]
        read_only_fields = fields


class SubmitHeadToHeadActionSerializer(serializers.Serializer):
    round_id = serializers.IntegerField(min_value=1)
    action = serializers.CharField(max_length=30)
    action_key = serializers.CharField(
        max_length=100,
        required=False,
        allow_blank=True,
    )
    value = serializers.JSONField(
        required=False,
        default=dict,
    )
    request_id = serializers.CharField(
        max_length=64,
        allow_blank=False,
        trim_whitespace=True,
    )