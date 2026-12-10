from rest_framework import serializers

from .models import Ad


class PublicAdSerializer(serializers.ModelSerializer):

    class Meta:
        model = Ad

        fields = [
            "id",
            "name",
            "location",
            "type",
            "title",
            "image_url",
            "target_url",
            "html_code",
            "priority",
            "internal",
        ]

        read_only_fields = fields


class AdminAdSerializer(serializers.ModelSerializer):

    click_count = serializers.IntegerField(
        read_only=True
    )

    class Meta:
        model = Ad

        fields = [
            "id",
            "name",
            "location",
            "type",
            "title",
            "image_url",
            "target_url",
            "html_code",
            "active",
            "priority",
            "internal",
            "start_date",
            "end_date",
            "created_at",
            "updated_at",
            "click_count",
        ]

        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
            "click_count",
        ]

    def validate(self, attrs):

        start_date = attrs.get(
            "start_date",
            getattr(self.instance, "start_date", None)
        )

        end_date = attrs.get(
            "end_date",
            getattr(self.instance, "end_date", None)
        )

        if start_date and end_date and end_date <= start_date:
            raise serializers.ValidationError({
                "end_date": "End date must be later than start date."
            })

        return attrs