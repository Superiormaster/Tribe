from django.conf import settings
from django.db import models
from django.db.models import Q

from .base import TimeStampedModel


class BankAccount(TimeStampedModel):
    """
    Creator payout account.

    The actual withdrawal flow should verify the account
    before allowing money to be sent.
    """

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="bank_accounts",
    )

    bank_name = models.CharField(
        max_length=150,
    )

    account_name = models.CharField(
        max_length=150,
    )

    account_number = models.CharField(
        max_length=30,
    )

    bank_code = models.CharField(
        max_length=20,
    )

    provider = models.CharField(
        max_length=30,
        default="flutterwave",
    )

    account_type = models.CharField(
        max_length=30,
        blank=True,
    )

    routing_number = models.CharField(
        max_length=100,
        blank=True,
    )

    swift_code = models.CharField(
        max_length=50,
        blank=True,
    )

    iban = models.CharField(
        max_length=100,
        blank=True,
    )

    beneficiary_address = models.TextField(
        blank=True,
    )

    postal_code = models.CharField(
        max_length=30,
        blank=True,
    )

    street_number = models.CharField(
        max_length=30,
        blank=True,
    )

    street_name = models.CharField(
        max_length=150,
        blank=True,
    )

    city = models.CharField(
        max_length=100,
        blank=True,
    )

    beneficiary_email = models.EmailField(
        blank=True,
    )

    first_name = models.CharField(
        max_length=100,
        blank=True,
    )

    last_name = models.CharField(
        max_length=100,
        blank=True,
    )

    beneficiary_merchant_name = models.CharField(
        max_length=200,
        blank=True,
    )

    verification_status = models.CharField(
        max_length=30,
        default="unverified",
    )

    country = models.CharField(
        max_length=4,
        default="NG",
    )

    currency = models.CharField(
        max_length=3,
        null=True,
        blank=True,
    )

    is_verified = models.BooleanField(
        default=False,
    )

    is_default = models.BooleanField(
        default=False,
    )

    is_active = models.BooleanField(
        default=True,
    )

    verified_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    provider_data = models.JSONField(
        default=dict,
        blank=True,
    )

    # Useful when using Paystack/Flutterwave/etc.
    provider_recipient_code = models.CharField(
        max_length=150,
        blank=True,
        null=True,
    )

    class Meta:
        ordering = ["-is_default", "-created_at"]

        constraints = [
            models.UniqueConstraint(
                fields=[
                    "user",
                    "bank_code",
                    "account_number",
                ],
                name="unique_user_bank_account",
            ),

            models.UniqueConstraint(
                fields=["user"],
                condition=Q(is_default=True),
                name="one_default_bank_account_per_user",
            ),
        ]

        indexes = [
            models.Index(
                fields=["user", "is_active"],
            ),
        ]

    def __str__(self):
        return (
            f"{self.bank_name} - "
            f"{self.account_name}"
        )