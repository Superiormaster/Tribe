from rest_framework import serializers

from .models import MobileDiagnostic


class MobileDiagnosticSerializer(serializers.ModelSerializer):

    class Meta:
        model = MobileDiagnostic

        fields = (
            "id",
            "error_type",
            "message",
            "stack_trace",
            "platform",
            "app_version",
            "build_variant",
            "device_model",
            "os_version",
            "startup_stage",
            "is_fatal",
            "extra_data",
            "occurred_at",
            "created_at",
        )

        read_only_fields = (
            "id",
            "created_at",
        )

    def validate_message(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "An error message is required."
            )

        if len(value) > 2000:
            raise serializers.ValidationError(
                "Error message is too long."
            )

        return value

    def validate_stack_trace(self, value):
        if len(value) > 12000:
            raise serializers.ValidationError(
                "Stack trace is too long."
            )

        return value

    def validate_extra_data(self, value):
        if not isinstance(value, dict):
            raise serializers.ValidationError(
                "Extra data must be a JSON object."
            )

        if len(str(value)) > 8000:
            raise serializers.ValidationError(
                "Extra data is too large."
            )

        return value

    def create(self, validated_data):
        request = self.context.get("request")

        if request and request.user.is_authenticated:
            validated_data["user"] = request.user

        return super().create(validated_data)