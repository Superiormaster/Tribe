from decimal import Decimal

from django.core.validators import MinValueValidator
from django.db import models
from django.db.models import Q

from .base import TimeStampedModel


class Payout(TimeStampedModel):
    """
    Tracks a withdrawal's payout lifecycle.

    Wallet accounting remains in NGN.

    The requested payout currency comes from the withdrawal.
    Estimated payout details are kept separate from actual
    execution details returned by a future payout provider.

    This model does not initiate transfers itself.
    """

    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("processing", "Processing"),
        ("completed", "Completed"),
        ("failed", "Failed"),
        ("reversed", "Reversed"),
    ]

    wallet = models.ForeignKey(
        "wallets.Wallet",
        on_delete=models.PROTECT,
        related_name="payouts",
    )

    withdrawal = models.OneToOneField(
        "wallets.Withdrawal",
        on_delete=models.PROTECT,
        related_name="payout",
    )

    # The amount reserved from the wallet.
    # This remains denominated in NGN.
    source_amount = models.DecimalField(
        max_digits=18,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[
            MinValueValidator(Decimal("0.01")),
        ],
    )

    source_currency = models.CharField(
        max_length=3,
        default="NGN",
    )

    # Estimated payout information.
    # This is not a guarantee that a provider will execute
    # a transfer at this amount or exchange rate.
    quoted_amount = models.DecimalField(
        max_digits=18,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[
            MinValueValidator(Decimal("0.01")),
        ],
    )

        # Estimated gross payout before deducting the quoted fee.
    quoted_gross_amount = models.DecimalField(
        max_digits=18,
        decimal_places=2,
        null=True,
        blank=True,
    )

    # Estimated Flutterwave fee, recorded separately
    # from the actual fee charged during execution.
    quoted_fee_amount = models.DecimalField(
        max_digits=18,
        decimal_places=2,
        null=True,
        blank=True,
    )

    quoted_fee_currency = models.CharField(
        max_length=3,
        blank=True,
    )

    quoted_currency = models.CharField(
        max_length=3,
        blank=True,
    )

    quoted_exchange_rate = models.DecimalField(
        max_digits=24,
        decimal_places=12,
        null=True,
        blank=True,
    )

    quoted_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    # Actual payout information.
    # Populate these fields from verified provider results.
    amount = models.DecimalField(
        max_digits=18,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[
            MinValueValidator(Decimal("0.01")),
        ],
    )

    currency = models.CharField(
        max_length=3,
        default="NGN",
    )

    exchange_rate = models.DecimalField(
        max_digits=24,
        decimal_places=12,
        null=True,
        blank=True,
    )

    exchange_rate_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    fee_amount = models.DecimalField(
        max_digits=18,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[
            MinValueValidator(Decimal("0.00")),
        ],
    )

    fee_currency = models.CharField(
        max_length=3,
        blank=True,
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="pending",
        db_index=True,
    )

    provider = models.CharField(
        max_length=50,
        blank=True,
    )

    provider_reference = models.CharField(
        max_length=150,
        blank=True,
        null=True,
    )

    # Nullable initially so existing database records can
    # survive the schema migration. New payouts must receive
    # a unique key from the payout service.
    idempotency_key = models.CharField(
        max_length=150,
        unique=True,
        null=True,
        blank=True,
    )

    provider_response = models.JSONField(
        default=dict,
        blank=True,
    )

    failure_reason = models.TextField(
        blank=True,
    )

    processed_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    completed_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    class Meta:
        ordering = ["-created_at"]

        indexes = [
            models.Index(
                fields=["wallet", "-created_at"],
            ),
            models.Index(
                fields=["wallet", "status"],
            ),
            models.Index(
                fields=["status", "created_at"],
            ),
        ]

    def __str__(self):
        return (
            f"Payout {self.pk} - "
            f"{self.status}"
        )


class PayoutAttempt(TimeStampedModel):
    """
    Durable record of a single external payout submission.

    A payout can have only one attempt. If its outcome becomes
    uncertain, reconcile that attempt instead of submitting again.

    A failed attempt is retained for audit purposes. A new attempt
    requires an explicitly authorized recovery process.
    """

    STATUS_CHOICES = [
        ("prepared", "Prepared"),
        ("submitting", "Submitting"),
        ("submitted", "Submitted"),
        ("unknown", "Unknown Outcome"),
        ("succeeded", "Succeeded"),
        ("failed", "Failed"),
    ]

    payout = models.OneToOneField(
        "wallets.Payout",
        on_delete=models.PROTECT,
        related_name="attempt",
    )

    # Stable merchant reference sent to Flutterwave.
    reference = models.CharField(
        max_length=150,
        unique=True,
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="prepared",
        db_index=True,
    )

    provider_transfer_id = models.CharField(
        max_length=150,
        blank=True,
        db_index=True,
    )

    request_payload = models.JSONField(
        default=dict,
        blank=True,
    )

    provider_response = models.JSONField(
        default=dict,
        blank=True,
    )

    failure_reason = models.TextField(
        blank=True,
    )

    submitted_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    reconciled_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    class Meta:
        ordering = ["-created_at"]

        indexes = [
            models.Index(
                fields=["status", "created_at"],
                name="payout_attempt_status_idx",
            ),
        ]

    def __str__(self):
        return (
            f"Payout attempt {self.reference} "
            f"({self.status})"
        )