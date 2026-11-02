from rest_framework import serializers

from wallets.models import Revenue


# ============================================================
# REVENUE
# ============================================================


class RevenueSerializer(
    serializers.ModelSerializer
):
    """
    Individual revenue record.
    """

    source_display = serializers.CharField(
        source="get_source_display",
        read_only=True,
    )

    class Meta:
        model = Revenue

        fields = [
            "id",
            "source",
            "source_display",
            "amount",
            "currency",
            "content_type",
            "content_id",
            "metadata",
            "created_at",
        ]

        read_only_fields = fields


# ============================================================
# REVENUE SOURCE
# ============================================================


class RevenueSourceSerializer(
    serializers.Serializer
):
    """
    Aggregated revenue source.

    Used by:

        <RevenueSources />
    """

    id = serializers.CharField()

    name = serializers.CharField()
    key = serializers.CharField()

    source = serializers.CharField()

    amount = serializers.DecimalField(
        max_digits=18,
        decimal_places=2,
    )

    percentage = serializers.FloatField()

    currency = serializers.CharField(
        max_length=3
    )

    transaction_count = serializers.IntegerField(
        default=0
    )


# ============================================================
# REVENUE CHART
# ============================================================


class RevenueChartPointSerializer(
    serializers.Serializer
):
    """
    Single point in the revenue chart.
    """

    date = serializers.DateField()

    amount = serializers.DecimalField(
        max_digits=18,
        decimal_places=2,
    )

    currency = serializers.CharField(
        max_length=3
    )