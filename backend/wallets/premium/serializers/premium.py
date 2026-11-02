from rest_framework import serializers

from wallets.premium.models import (
    PremiumPlan,
    PremiumSubscription,
)
from wallets.premium.services.creator_currency import convert_to_creator_currency


class PremiumPlanSerializer(serializers.ModelSerializer):
    class Meta:
        model = PremiumPlan
        fields = [
            "id",
            "name",
            "slug",
            "description",
            "price",
            "currency",
            "billing_period",
            "features",
        ]
        read_only_fields = fields

    def to_representation(self, instance):
        data = super().to_representation(instance)
    
        request = self.context.get("request")
        user = (
            request.user
            if request and request.user.is_authenticated
            else None
        )

        if not user:
            return data
    
        converted = convert_to_creator_currency(
            amount=instance.price,
            source_currency=instance.currency,
            creator=user,
        )
        
        data["price"] = converted["amount"]
        data["currency"] = converted["currency"]
    
        return data


class PremiumSubscriptionSerializer(serializers.ModelSerializer):
    plan = serializers.SerializerMethodField()

    class Meta:
        model = PremiumSubscription
        fields = [
            "id",
            "plan",
            "status",
            "started_at",
            "current_period_start",
            "current_period_end",
            "cancelled_at",
            "payment_provider",
        ]
        read_only_fields = fields
  
    def get_plan(self, obj):
        return PremiumPlanSerializer(
            obj.plan,
            context=self.context,
        ).data


class StartPremiumSubscriptionSerializer(serializers.Serializer):
    plan_id = serializers.IntegerField(min_value=1)