import secrets
import string

from decimal import Decimal

from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models
from django.db.models import Q


ZERO = Decimal("0.00000000")


class TimeStampedModel(models.Model):
    created_at = models.DateTimeField(
        auto_now_add=True
    )
    updated_at = models.DateTimeField(
        auto_now=True
    )

    class Meta:
        abstract = True


class ReferralCode(TimeStampedModel):
    """
    Unique referral code assigned to a user.

    Each user can have one referral code.
    The code can be shared through a referral URL.
    """

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="referral_code",
    )

    code = models.CharField(
        max_length=32,
        unique=True,
        db_index=True,
    )

    is_active = models.BooleanField(
        default=True,
        db_index=True,
    )

    total_referrals = models.PositiveIntegerField(
        default=0,
    )

    qualified_referrals = models.PositiveIntegerField(
        default=0,
    )

    class Meta:
        ordering = ["-created_at"]

    @staticmethod
    def generate_code(length=10):
        """
        Generate an uppercase alphanumeric code.

        The database uniqueness constraint remains the
        final protection against duplicate codes.
        """
        alphabet = string.ascii_uppercase + string.digits

        return "".join(
            secrets.choice(alphabet)
            for _ in range(length)
        )

    def __str__(self):
        return f"{self.user_id}: {self.code}"


class Referral(TimeStampedModel):
    """
    Records one user's referral of another user.

    A referred account can belong to only one referral.
    Referral qualification and reward crediting are
    handled by dedicated services.
    """

    STATUS_PENDING = "pending"
    STATUS_QUALIFIED = "qualified"
    STATUS_REWARDED = "rewarded"
    STATUS_REJECTED = "rejected"

    STATUS_CHOICES = [
        (STATUS_PENDING, "Pending"),
        (STATUS_QUALIFIED, "Qualified"),
        (STATUS_REWARDED, "Rewarded"),
        (STATUS_REJECTED, "Rejected"),
    ]

    referral_code = models.ForeignKey(
        ReferralCode,
        on_delete=models.PROTECT,
        related_name="referrals",
    )

    referrer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="referrals_made",
    )

    referred_user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="referral_received",
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default=STATUS_PENDING,
        db_index=True,
    )

    # Registration, email verification and qualification
    # are separate milestones.
    registered_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    qualified_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    rewarded_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    rejected_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    rejection_reason = models.CharField(
        max_length=255,
        blank=True,
    )

    # Optional fraud-review information.
    fraud_flagged = models.BooleanField(
        default=False,
        db_index=True,
    )

    fraud_reason = models.CharField(
        max_length=255,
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
                fields=["referrer", "status"],
            ),
            models.Index(
                fields=["referral_code", "status"],
            ),
            models.Index(
                fields=["status", "-created_at"],
            ),
        ]

        constraints = [
            models.CheckConstraint(
                condition=~Q(
                    referrer=models.F("referred_user")
                ),
                name="referral_users_must_differ",
            ),
        ]

    def __str__(self):
        return (
            f"Referral {self.referrer_id} -> "
            f"{self.referred_user_id} "
            f"({self.status})"
        )


class ReferralReward(TimeStampedModel):
    """
    Records the referral bonus awarded to the referrer.

    Referral bonuses are credited to Reward TRBC,
    never to Purchased TRBC or Earnings TRBC.

    The actual balance credit must go through the
    existing TribeCoinService.credit_reward() service.
    """

    STATUS_PENDING = "pending"
    STATUS_CREDITED = "credited"
    STATUS_REVERSED = "reversed"

    STATUS_CHOICES = [
        (STATUS_PENDING, "Pending"),
        (STATUS_CREDITED, "Credited"),
        (STATUS_REVERSED, "Reversed"),
    ]

    referral = models.OneToOneField(
        Referral,
        on_delete=models.PROTECT,
        related_name="reward",
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="referral_rewards",
    )

    amount = models.DecimalField(
        max_digits=24,
        decimal_places=8,
        validators=[
            MinValueValidator(
                Decimal("0.00000001")
            )
        ],
    )

    balance_type = models.CharField(
        max_length=20,
        default="reward",
        editable=False,
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default=STATUS_PENDING,
        db_index=True,
    )

    # Stable reference for idempotent coin crediting.
    transaction_reference = models.CharField(
        max_length=100,
        unique=True,
    )

    credited_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    reversed_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    reversal_reason = models.CharField(
        max_length=255,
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
                fields=["user", "status"],
            ),
            models.Index(
                fields=["status", "-created_at"],
            ),
        ]

        constraints = [
            models.CheckConstraint(
                condition=Q(
                    balance_type="reward"
                ),
                name="referral_reward_uses_reward_balance",
            ),
        ]

    def __str__(self):
        return (
            f"Referral reward: {self.amount} TRBC "
            f"for user {self.user_id} "
            f"({self.status})"
        )