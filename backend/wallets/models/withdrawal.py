from decimal import Decimal

from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models

from .base import TimeStampedModel


class Withdrawal(TimeStampedModel):
    """
    Creator cash withdrawal request.

    Approval authorizes a future payout but does not
    itself transfer money to the beneficiary.
    """

    STATUS_CHOICES = [
        ("pending", "Pending Review"),
        ("under_review", "Under Review"),
        ("approved", "Approved"),
        ("processing", "Processing"),
        ("completed", "Completed"),
        ("rejected", "Rejected"),
        ("failed", "Failed"),
        ("cancelled", "Cancelled"),
    ]

    wallet = models.ForeignKey(
        "wallets.Wallet",
        on_delete=models.PROTECT,
        related_name="withdrawals",
    )

    bank_account = models.ForeignKey(
        "wallets.BankAccount",
        on_delete=models.PROTECT,
        related_name="withdrawals",
    )

    amount = models.DecimalField(
        max_digits=18,
        decimal_places=2,
        validators=[
            MinValueValidator(Decimal("0.01")),
        ],
    )

    currency = models.CharField(
        max_length=4,
        default="NGN",
    )
    
    payout_currency = models.CharField(
        max_length=3,
        default="NGN",
    )
    
    # Original amount entered by the user in their
    # selected payout currency.
    requested_amount = models.DecimalField(
        max_digits=18,
        decimal_places=2,
        default=Decimal("0.00"),
    )
    
    # Snapshot of the exchange rate used to convert
    # the requested amount into the wallet currency.
    exchange_rate = models.DecimalField(
        max_digits=24,
        decimal_places=12,
        default=Decimal("1"),
    )
    
    # Time at which the exchange rate was captured.
    exchange_rate_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="pending",
        db_index=True,
    )

    reference = models.CharField(
        max_length=100,
        unique=True,
        db_index=True,
    )

    provider_reference = models.CharField(
        max_length=150,
        blank=True,
        null=True,
    )

    failure_reason = models.TextField(
        blank=True,
    )

    response_deadline = models.DateTimeField(
        null=True,
        blank=True,
        db_index=True,
        help_text=(
            "Deadline for responding to this withdrawal request."
        ),
    )

    approved_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    rejected_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    requested_at = models.DateTimeField(
        auto_now_add=True,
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
                fields=["status", "response_deadline"],
                name="withdrawal_deadline_idx",
            ),
        ]

    def __str__(self):
        return (
            f"{self.reference} - "
            f"{self.amount} {self.currency} -> "
            f"{self.payout_currency}"
        )


class WithdrawalAudit(TimeStampedModel):
    """
    Audit trail for withdrawal reviews and decisions.

    Records who performed an action, when it occurred,
    and any reason or supporting metadata.
    """

    ACTION_CHOICES = [
        ("requested", "Requested"),
        ("review_started", "Review Started"),
        ("approved", "Approved"),
        ("rejected", "Rejected"),
        ("cancelled", "Cancelled"),
        ("processing", "Processing"),
        ("completed", "Completed"),
        ("failed", "Failed"),
    ]

    withdrawal = models.ForeignKey(
        "wallets.Withdrawal",
        on_delete=models.PROTECT,
        related_name="audit_entries",
    )

    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="withdrawal_audit_actions",
    )

    action = models.CharField(
        max_length=30,
        choices=ACTION_CHOICES,
    )

    previous_status = models.CharField(
        max_length=20,
        blank=True,
    )

    new_status = models.CharField(
        max_length=20,
    )

    reason = models.TextField(
        blank=True,
    )

    metadata = models.JSONField(
        default=dict,
        blank=True,
    )

    class Meta:
        ordering = ["-created_at"]

        indexes = [
            models.Index(
                fields=["withdrawal", "-created_at"],
            ),
            models.Index(
                fields=["actor", "-created_at"],
            ),
            models.Index(
                fields=["action", "-created_at"],
            ),
        ]

    def __str__(self):
        return (
            f"{self.withdrawal.reference}: "
            f"{self.action}"
        )