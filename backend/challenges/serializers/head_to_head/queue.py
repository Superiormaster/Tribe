from rest_framework import serializers


class HeadToHeadQueueJoinSerializer(serializers.Serializer):
    game_type = serializers.ChoiceField(
        choices=[
            ("signal", "Signal"),
            ("memory", "Memory"),
            ("shift", "Shift"),
        ]
    )
    rating = serializers.IntegerField(
        required=False,
        min_value=0,
    )


class HeadToHeadQueueFindSerializer(serializers.Serializer):
    game_type = serializers.ChoiceField(
        choices=[
            ("signal", "Signal"),
            ("memory", "Memory"),
            ("shift", "Shift"),
        ]
    )


class HeadToHeadQueueStatusSerializer(serializers.Serializer):
    waiting = serializers.BooleanField()
    game_type = serializers.CharField(
        allow_null=True,
        required=False,
    )