from rest_framework import serializers


class MonetizationProgressSerializer(serializers.Serializer):
    period = serializers.DictField()
    level = serializers.DictField()

    status = serializers.CharField()
    isEligible = serializers.BooleanField()
    isMonetized = serializers.BooleanField()
    canApply = serializers.BooleanField()

    reputation = serializers.DictField()

    progress = serializers.DictField()
    criteria = serializers.DictField()
    eligibilityProgress = serializers.DictField()
    requirements = serializers.DictField()