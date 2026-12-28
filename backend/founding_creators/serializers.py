from rest_framework import serializers

from .models import (
    FoundingCreatorApplication,
    FoundingCreator,
)


class FoundingCreatorApplicationSerializer(
    serializers.ModelSerializer
):

    username = serializers.CharField(
        source="user.username",
        read_only=True,
    )

    class Meta:

        model = FoundingCreatorApplication

        fields = [
            "id",
            "username",
            "creator_category",
            "social_media_handle",
            "audience_size",
            "introduction",
            "status",
            "review_note",
            "reviewed_at",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "username",
            "status",
            "review_note",
            "reviewed_at",
            "created_at",
        ]

    def validate_audience_size(self, value):

        if value > 100_000_000:
            raise serializers.ValidationError(
                "Invalid audience size."
            )

        return value

    def validate_introduction(self, value):

        if len(value.strip()) < 20:
            raise serializers.ValidationError(
                "Please provide at least 20 characters."
            )

        return value.strip()

    def validate(self, attrs):

        request = self.context.get("request")

        if request and request.user.is_authenticated:

            existing = (
                FoundingCreatorApplication.objects.filter(
                    user=request.user,
                    status="pending",
                ).exists()
            )

            if existing:
                raise serializers.ValidationError(
                    "You already have a pending application."
                )

            if FoundingCreator.objects.filter(
                user=request.user
            ).exists():

                raise serializers.ValidationError(
                    "You already have a founding creator membership."
                )

        return attrs

    def create(self, validated_data):

        request = self.context["request"]

        return FoundingCreatorApplication.objects.create(
            user=request.user,
            **validated_data,
        )


class FoundingCreatorSerializer(
    serializers.ModelSerializer
):

    username = serializers.CharField(
        source="user.username",
        read_only=True,
    )

    full_name = serializers.CharField(
        source="user.full_name",
        read_only=True,
    )

    avatar = serializers.URLField(
        source="user.avatar",
        read_only=True,
        allow_null=True,
    )

    class Meta:

        model = FoundingCreator

        fields = [
            "id",
            "username",
            "full_name",
            "avatar",
            "creator_number",
            "status",
            "approved_at",
        ]

        read_only_fields = fields


class RejectApplicationSerializer(
    serializers.Serializer
):

    reason = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=1000,
    )