# referrals/serializers.py

from rest_framework import serializers

from referrals.models import Referral, ReferralCode, ReferralReward


class ReferralCodeSerializer(serializers.ModelSerializer):
    """
    Displays a user's referral code and its statistics.
    """

    class Meta:
        model = ReferralCode
        fields = [
            "code",
            "is_active",
            "total_referrals",
            "qualified_referrals",
            "created_at",
        ]
        read_only_fields = fields


class ReferralAttributionSerializer(serializers.Serializer):
    """
    Validates a referral code submitted during registration.

    The registration service must still perform attribution.
    Validation alone does not create a referral.
    """

    referral_code = serializers.CharField(
        max_length=32,
        required=True,
        allow_blank=False,
        trim_whitespace=True,
    )

    def validate_referral_code(self, value):
        normalized_code = value.strip().upper()

        if not ReferralCode.objects.filter(
            code=normalized_code,
            is_active=True,
        ).exists():
            raise serializers.ValidationError(
                "This referral code is invalid or inactive."
            )

        request = self.context.get("request")
        user = getattr(request, "user", None)

        if user and user.is_authenticated:
            if ReferralCode.objects.filter(
                code=normalized_code,
                user_id=user.pk,
            ).exists():
                raise serializers.ValidationError(
                    "You cannot use your own referral code."
                )

        return normalized_code


class ReferralHistorySerializer(serializers.ModelSerializer):
    """
    Displays referrals made by the authenticated user.
    """

    referred_username = serializers.CharField(
        source="referred_user.username",
        read_only=True,
    )

    referral_code_value = serializers.CharField(
        source="referral_code.code",
        read_only=True,
    )

    class Meta:
        model = Referral
        fields = [
            "id",
            "referred_username",
            "referral_code_value",
            "status",
            "registered_at",
            "qualified_at",
            "rewarded_at",
            "fraud_flagged",
            "created_at",
        ]
        read_only_fields = fields


class ReferralRewardSerializer(serializers.ModelSerializer):
    """
    Displays a referral reward's status and amount.
    """

    referred_username = serializers.CharField(
        source="referral.referred_user.username",
        read_only=True,
    )

    reward_currency = serializers.SerializerMethodField()

    class Meta:
        model = ReferralReward
        fields = [
            "id",
            "referred_username",
            "amount",
            "balance_type",
            "reward_currency",
            "status",
            "transaction_reference",
            "credited_at",
            "reversed_at",
            "created_at",
        ]
        read_only_fields = fields

    def get_reward_currency(self, obj):
        return "TRBC"


class ReferralSummarySerializer(serializers.Serializer):
    """
    Validates the shape of referral dashboard statistics.
    """

    total_referrals = serializers.IntegerField(read_only=True)
    pending_referrals = serializers.IntegerField(read_only=True)
    qualified_referrals = serializers.IntegerField(read_only=True)
    rewarded_referrals = serializers.IntegerField(read_only=True)
    rejected_referrals = serializers.IntegerField(read_only=True)

    total_rewards_earned = serializers.DecimalField(
        max_digits=24,
        decimal_places=8,
        read_only=True,
    )

    reward_currency = serializers.CharField(read_only=True)


class ReferralCodeDetailsSerializer(serializers.Serializer):
    """
    Serializes referral-code details returned by the selector.
    """

    code = serializers.CharField(read_only=True)
    is_active = serializers.BooleanField(read_only=True)
    total_referrals = serializers.IntegerField(read_only=True)
    qualified_referrals = serializers.IntegerField(read_only=True)
    created_at = serializers.DateTimeField(read_only=True)