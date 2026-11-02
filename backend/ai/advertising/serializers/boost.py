from datetime import date

from rest_framework import serializers

from ai.advertising.models import BoostCampaign
from wallets.tribe_coins.models import PostBoost

from post.serializers import PostSerializer


class BoostCampaignCreateSerializer(
    serializers.ModelSerializer
):
    budget = serializers.DecimalField(
        source="budget_trbc",
        max_digits=24,
        decimal_places=8,
        min_value=100,
        write_only=True,
    )

    audience = serializers.JSONField(
        write_only=True,
        required=False,
    )

    schedule = serializers.JSONField(
        write_only=True,
    )

    class Meta:
        model = BoostCampaign
        fields = [
            "objective",
            "budget",
            "audience",
            "schedule",
        ]

    def validate_objective(self, value):
        valid_objectives = dict(
            BoostCampaign.OBJECTIVE_CHOICES
        )

        if value not in valid_objectives:
            raise serializers.ValidationError(
                "Invalid Boost objective."
            )

        return value

    def validate_budget(self, value):
        if value < 100:
            raise serializers.ValidationError(
                "Minimum Boost budget is 100 TRBC."
            )

        return value

    def validate_schedule(self, value):
        if not isinstance(value, dict):
            raise serializers.ValidationError(
                "Schedule must be an object."
            )

        start_date_raw = value.get("start_date")
        end_date_raw = value.get("end_date")

        if not start_date_raw:
            raise serializers.ValidationError(
                "Start date is required."
            )

        if not end_date_raw:
            raise serializers.ValidationError(
                "End date is required."
            )

        try:
            start_date = date.fromisoformat(
                str(start_date_raw)
            )
            end_date = date.fromisoformat(
                str(end_date_raw)
            )
        except ValueError:
            raise serializers.ValidationError(
                "Dates must use YYYY-MM-DD format."
            )

        if end_date < start_date:
            raise serializers.ValidationError(
                "End date cannot be before start date."
            )

        return {
            "start_date": start_date,
            "end_date": end_date,
        }

    def validate_audience(self, value):
        if not isinstance(value, dict):
            raise serializers.ValidationError(
                "Audience must be an object."
            )

        audience_type = value.get(
            "type",
            BoostCampaign.AUDIENCE_ALL,
        )

        valid_types = dict(
            BoostCampaign.AUDIENCE_CHOICES
        )

        if audience_type not in valid_types:
            raise serializers.ValidationError(
                "Invalid audience type."
            )

        age_min = value.get("age_min", 18)
        age_max = value.get("age_max", 65)

        try:
            age_min = int(age_min)
            age_max = int(age_max)
        except (TypeError, ValueError):
            raise serializers.ValidationError(
                "Audience ages must be numbers."
            )

        if age_min < 13:
            raise serializers.ValidationError(
                "Minimum audience age cannot be below 13."
            )

        if age_max > 100:
            raise serializers.ValidationError(
                "Maximum audience age cannot exceed 100."
            )

        if age_min > age_max:
            raise serializers.ValidationError(
                "Minimum age cannot exceed maximum age."
            )

        countries = value.get(
            "countries",
            [],
        )

        tribes = value.get(
            "tribes",
            [],
        )

        if not isinstance(countries, list):
            raise serializers.ValidationError(
                "Countries must be a list."
            )

        if not isinstance(tribes, list):
            raise serializers.ValidationError(
                "Tribes must be a list."
            )

        gender = value.get(
            "gender",
            "all",
        )

        return {
            "type": audience_type,
            "countries": countries,
            "tribes": tribes,
            "age_min": age_min,
            "age_max": age_max,
            "gender": gender,
        }

class BoostCampaignListSerializer(serializers.ModelSerializer):
    post = PostSerializer(read_only=True)

    post_id = serializers.IntegerField(
        source="post.id",
        read_only=True,
    )

    budget = serializers.DecimalField(
        source="budget_trbc",
        max_digits=24,
        decimal_places=8,
        read_only=True,
    )

    spent = serializers.DecimalField(
        source="spent_trbc",
        max_digits=24,
        decimal_places=8,
        read_only=True,
    )

    audience = serializers.SerializerMethodField()

    delivery = serializers.SerializerMethodField()

    class Meta:
        model = BoostCampaign

        fields = [
            "id",
            "post",
            "post_id",
            "objective",
            "budget",
            "spent",
            "currency",
            "status",
            "audience",
            "start_date",
            "end_date",
            "payment_transaction_id",
            "paid_at",
            "activated_at",
            "completed_at",
            "created_at",
            "updated_at",
            "delivery",
        ]

        read_only_fields = fields

    def get_audience(self, obj):
        return {
            "type": obj.audience_type,
            "countries": obj.audience_countries or [],
            "tribes": obj.audience_tribes or [],
            "age_min": obj.audience_age_min,
            "age_max": obj.audience_age_max,
            "gender": obj.audience_gender,
        }

    def get_delivery(self, obj):
        try:
            post_boost = obj.post_boost
        except PostBoost.DoesNotExist:
            return None

        return {
            "id": post_boost.id,
            "status": post_boost.status,
            "budget": str(post_boost.budget),
            "spent": str(post_boost.spent),
            "currency": post_boost.currency,
            "superior_campaign_id": (
                post_boost.superior_campaign_id
            ),
            "reference": post_boost.reference,
            "started_at": post_boost.started_at,
            "ends_at": post_boost.ends_at,
            "completed_at": post_boost.completed_at,
            "remaining_budget": str(
                post_boost.remaining_budget
            ),
        }