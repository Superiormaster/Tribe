from rest_framework import serializers

from challenges.models import (
    Challenge,
    ChallengeQuestion,
    ChallengeOption,
    ChallengeAnswer,
)


class ChallengeOptionSerializer(
    serializers.ModelSerializer
):
    class Meta:
        model = ChallengeOption

        fields = [
            "id",
            "text",
            "order",
        ]

        read_only_fields = [
            "id",
        ]


class ChallengeQuestionSerializer(
    serializers.ModelSerializer
):
    options = ChallengeOptionSerializer(
        many=True,
        read_only=True,
    )

    class Meta:
        model = ChallengeQuestion

        fields = [
            "id",
            "challenge",
            "question",
            "order",
            "points",
            "time_limit_seconds",
            "options",
        ]

        read_only_fields = [
            "id",
            "challenge",
            "points",
        ]


class ChallengeAnswerSerializer(
    serializers.ModelSerializer
):
    class Meta:
        model = ChallengeAnswer

        fields = [
            "id",
            "question",
            "selected_option",
            "answer_text",
            "response_time_ms",
            "answered_at",
        ]

        read_only_fields = [
            "id",
            "answered_at",
        ]

    def validate(self, attrs):
        question = attrs.get("question")
        selected_option = attrs.get(
            "selected_option"
        )

        if selected_option:
            if selected_option.question_id != question.id:
                raise serializers.ValidationError({
                    "selected_option": (
                        "This option does not belong "
                        "to the selected question."
                    )
                })

        return attrs


class ChallengeAnswerResultSerializer(serializers.ModelSerializer):
    correct_option = serializers.SerializerMethodField()

    class Meta:
        model = ChallengeAnswer
        fields = [
            "id",
            "question",
            "selected_option",
            "answer_text",
            "is_correct",
            "points_awarded",
            "response_time_ms",
            "answered_at",
            "correct_option",
        ]
        read_only_fields = fields

    def get_correct_option(self, obj):
        correct = (
            obj.question.options
            .filter(is_correct=True)
            .first()
        )

        return correct.id if correct else None

class QuizCreateSerializer(serializers.Serializer):
    challenge_type = serializers.ChoiceField(
        choices=[
            (
                Challenge.TYPE_TRIVIA,
                "Trivia",
            ),
            (
                Challenge.TYPE_NEWS,
                "News",
            ),
            (
                Challenge.TYPE_ENTERTAINMENT,
                "Entertainment",
            ),
            (
                Challenge.TYPE_TECH,
                "Technology",
            ),
            (
                Challenge.TYPE_FINANCE,
                "Finance",
            ),
            (
                Challenge.TYPE_GENERAL,
                "General Knowledge",
            ),
        ]
    )

    topic = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=200,
    )

    description = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=1000,
    )

    question_count = serializers.IntegerField(
        required=False,
        default=10,
        min_value=1,
        max_value=50,
    )

    difficulty = serializers.ChoiceField(
        choices=[
            "easy",
            "medium",
            "hard",
        ],
        required=False,
        default="medium",
    )

    def validate(self, attrs):
        challenge_type = attrs[
            "challenge_type"
        ]

        topic = (
            attrs.get("topic") or ""
        ).strip()

        if (
            challenge_type
            == Challenge.TYPE_FINANCE
            and not topic
        ):
            raise serializers.ValidationError({
                "topic": (
                    "A finance quiz requires a topic."
                )
            })

        return attrs