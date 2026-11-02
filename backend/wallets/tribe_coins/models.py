from decimal import Decimal

from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models
from django.db.models import Q
from ai.advertising.models import BoostCampaign


ZERO = Decimal("0.00000000")


class TimeStampedModel(models.Model):
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class TribeCoinAccount(TimeStampedModel):
    """
    One Tribe Coin account per user.

    Reward balance:
        TRBC earned through the reward system.

    Purchased balance:
        TRBC bought with real money.

    Earnings balance:
        TRBC earned through approved monetized activities,
        such as eligible challenges and premium sales.

    Only eligible earnings and rewards may be withdrawn,
    subject to the platform's withdrawal rules.
    """

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="tribe_coin_account",
    )

    reward_balance = models.DecimalField(
        max_digits=24,
        decimal_places=8,
        default=ZERO,
        validators=[MinValueValidator(ZERO)],
    )

    purchased_balance = models.DecimalField(
        max_digits=24,
        decimal_places=8,
        default=ZERO,
        validators=[MinValueValidator(ZERO)],
    )

    earnings_balance = models.DecimalField(
        max_digits=24,
        decimal_places=8,
        default=ZERO,
        validators=[MinValueValidator(ZERO)],
    )

    lifetime_rewarded = models.DecimalField(
        max_digits=24,
        decimal_places=8,
        default=ZERO,
        validators=[MinValueValidator(ZERO)],
    )

    lifetime_purchased = models.DecimalField(
        max_digits=24,
        decimal_places=8,
        default=ZERO,
        validators=[MinValueValidator(ZERO)],
    )

    lifetime_earned = models.DecimalField(
        max_digits=24,
        decimal_places=8,
        default=ZERO,
        validators=[MinValueValidator(ZERO)],
    )

    lifetime_spent = models.DecimalField(
        max_digits=24,
        decimal_places=8,
        default=ZERO,
        validators=[MinValueValidator(ZERO)],
    )

    lifetime_withdrawn = models.DecimalField(
        max_digits=24,
        decimal_places=8,
        default=ZERO,
        validators=[MinValueValidator(ZERO)],
    )

    class Meta:
        ordering = ["-created_at"]

    @property
    def total_balance(self):
        return (
            self.reward_balance
            + self.purchased_balance
            + self.earnings_balance
        )

    @property
    def withdrawable_balance(self):
        """
        Total potential withdrawal balance.

        Actual withdrawal eligibility must still be
        enforced by the withdrawal service.
        """
        return (
            self.reward_balance
            + self.earnings_balance
        )

    def __str__(self):
        return f"TRBC Account: {self.user_id}"


class TribeCoinPurchase(TimeStampedModel):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="tribe_coin_purchases",
    )

    coins = models.DecimalField(
        max_digits=24,
        decimal_places=8,
    )

    payment_amount = models.DecimalField(
        max_digits=18,
        decimal_places=2,
    )

    payment_currency = models.CharField(
        max_length=3,
    )

    payment_provider = models.CharField(
        max_length=30,
    )

    provider_reference = models.CharField(
        max_length=150,
        unique=True,
    )

    status = models.CharField(
        max_length=20,
        default="pending",
    )

    exchange_rate = models.DecimalField(
        max_digits=24,
        decimal_places=12,
        null=True,
        blank=True,
    )

    metadata = models.JSONField(
        default=dict,
        blank=True,
    )

    completed_at = models.DateTimeField(
        null=True,
        blank=True,
    )

class TribeCoinTransaction(TimeStampedModel):
    """
    Immutable-style ledger for every Tribe Coin movement.

    The account balance is the current state.
    This transaction table explains how that balance changed.
    """

    TYPE_REWARD = "reward"
    TYPE_PURCHASE = "purchase"
    TYPE_EARNINGS = "earnings"
    TYPE_SPEND = "spend"
    TYPE_WITHDRAWAL = "withdrawal"
    TYPE_REFUND = "refund"
    TYPE_REVERSAL = "reversal"
    TYPE_ADMIN_ADJUSTMENT = "admin_adjustment"
    TYPE_EXPIRED = "expired"
    TYPE_GIFT = "gift"

    TYPE_CHOICES = [
        (TYPE_REWARD, "Reward"),
        (TYPE_PURCHASE, "Purchase"),
        (TYPE_EARNINGS, "Earnings"),
        (TYPE_SPEND, "Spend"),
        (TYPE_WITHDRAWAL, "Withdrawal"),
        (TYPE_REFUND, "Refund"),
        (TYPE_REVERSAL, "Reversal"),
        (TYPE_ADMIN_ADJUSTMENT, "Admin Adjustment"),
        (TYPE_EXPIRED, "Expired"),
        (TYPE_GIFT, "Gift"),
    ]

    SOURCE_REWARD = "reward"
    SOURCE_PURCHASE = "purchase"
    SOURCE_EARNINGS = "earnings"
    SOURCE_BOOST = "boost"
    SOURCE_GIFT = "gift"
    SOURCE_PREMIUM = "premium"
    SOURCE_CHALLENGE = "challenge"
    SOURCE_WITHDRAWAL = "withdrawal"
    SOURCE_ADMIN = "admin"
    SOURCE_OTHER = "other"

    SOURCE_CHOICES = [
        (SOURCE_REWARD, "Reward"),
        (SOURCE_PURCHASE, "Purchase"),
        (SOURCE_EARNINGS, "Earnings"),
        (SOURCE_BOOST, "Boost"),
        (SOURCE_GIFT, "Gift"),
        (SOURCE_PREMIUM, "Premium"),
        (SOURCE_CHALLENGE, "Challenge"),
        (SOURCE_WITHDRAWAL, "Withdrawal"),
        (SOURCE_ADMIN, "Admin"),
        (SOURCE_OTHER, "Other"),
    ]

    BALANCE_REWARD = "reward"
    BALANCE_PURCHASED = "purchased"
    BALANCE_EARNINGS = "earnings"
    
    BALANCE_CHOICES = [
        (BALANCE_REWARD, "Reward Balance"),
        (BALANCE_PURCHASED, "Purchased Balance"),
        (BALANCE_EARNINGS, "Earnings Balance"),
    ]

    DIRECTION_CREDIT = "credit"
    DIRECTION_DEBIT = "debit"

    DIRECTION_CHOICES = [
        (DIRECTION_CREDIT, "Credit"),
        (DIRECTION_DEBIT, "Debit"),
    ]

    account = models.ForeignKey(
        TribeCoinAccount,
        on_delete=models.PROTECT,
        related_name="transactions",
    )

    transaction_type = models.CharField(
        max_length=30,
        choices=TYPE_CHOICES,
    )

    source = models.CharField(
        max_length=30,
        choices=SOURCE_CHOICES,
    )

    balance_type = models.CharField(
        max_length=20,
        choices=BALANCE_CHOICES,
    )

    direction = models.CharField(
        max_length=10,
        choices=DIRECTION_CHOICES,
    )

    amount = models.DecimalField(
        max_digits=24,
        decimal_places=8,
        validators=[MinValueValidator(Decimal("0.00000001"))],
    )

    description = models.CharField(
        max_length=255,
        blank=True,
    )

    reference = models.CharField(
        max_length=100,
        unique=True,
        db_index=True,
    )

    # Useful for linking a reward to a post, challenge,
    # engagement calculation, purchase, etc.
    source_type = models.CharField(
        max_length=100,
        blank=True,
    )

    source_id = models.CharField(
        max_length=100,
        blank=True,
    )

    metadata = models.JSONField(
        default=dict,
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
                fields=["account", "-created_at"]
            ),
            models.Index(
                fields=["account", "transaction_type"]
            ),
            models.Index(
                fields=["account", "source"]
            ),
            models.Index(
                fields=["source_type", "source_id"]
            ),
        ]

    def __str__(self):
        sign = "+" if self.direction == self.DIRECTION_CREDIT else "-"
        return (
            f"{self.account.user_id} "
            f"{sign}{self.amount} TRBC "
            f"({self.transaction_type})"
        )


class CoinConversionRate(TimeStampedModel):
  """
  Stable fiat conversion rate for Tribe Coin.
  
  This model is specifically for monetization conversion
  rates controlled by the platform.
  
  Example purchase rate:
  
      100 TRBC = $1.00
      100 TRBC = ₦X
      100 TRBC = £X
      100 TRBC = €X
  
  Purchase and withdrawal rates are kept separate.
  """
  
  RATE_PURCHASE = "purchase"
  RATE_WITHDRAWAL = "withdrawal"
  
  RATE_TYPE_CHOICES = [
      (RATE_PURCHASE, "Purchase"),
      (RATE_WITHDRAWAL, "Withdrawal"),
  ]
  
  CURRENCY_NGN = "NGN"
  CURRENCY_USD = "USD"
  CURRENCY_EUR = "EUR"
  CURRENCY_GBP = "GBP"
  
  CURRENCY_CHOICES = [
      (CURRENCY_NGN, "Nigerian Naira"),
      (CURRENCY_USD, "US Dollar"),
      (CURRENCY_EUR, "Euro"),
      (CURRENCY_GBP, "British Pound"),
  ]
  
  rate_type = models.CharField(
      max_length=20,
      choices=RATE_TYPE_CHOICES,
      default=RATE_PURCHASE,
      db_index=True,
  )
  
  currency = models.CharField(
      max_length=3,
      choices=CURRENCY_CHOICES,
  )
  
  coins = models.DecimalField(
      max_digits=24,
      decimal_places=8,
      validators=[
          MinValueValidator(
              Decimal("0.00000001")
          )
      ],
      help_text=(
          "Number of TRBC represented by "
          "the fiat amount."
      ),
  )
  
  fiat_amount = models.DecimalField(
      max_digits=18,
      decimal_places=2,
      validators=[
          MinValueValidator(
              Decimal("0.01")
          )
      ],
      help_text=(
          "Fiat amount required for the "
          "specified number of TRBC."
      ),
  )
  
  is_active = models.BooleanField(
      default=True,
      db_index=True,
  )
  
  effective_from = models.DateTimeField(
      null=True,
      blank=True,
  )
  
  effective_until = models.DateTimeField(
      null=True,
      blank=True,
  )
  
  class Meta:
      ordering = [
          "rate_type",
          "currency",
          "-created_at",
      ]
  
      constraints = [
          models.UniqueConstraint(
              fields=[
                  "rate_type",
                  "currency",
              ],
              condition=Q(is_active=True),
              name=(
                  "unique_active_coin_rate_per_type_currency"
              ),
          ),
      ]
  
      indexes = [
          models.Index(
              fields=[
                  "rate_type",
                  "currency",
                  "is_active",
              ]
          ),
      ]
  
  def __str__(self):
      return (
          f"{self.coins} TRBC = "
          f"{self.fiat_amount} "
          f"{self.currency} "
          f"({self.rate_type})"
      )


class CoinRewardPool(TimeStampedModel):
    """
    Fixed pool of Reward Coins distributed for a reward period.

    Example:

        Daily pool:
            1,000,000 TRBC

    The pool is divided among eligible creators based on
    their weighted contribution.
    """

    STATUS_DRAFT = "draft"
    STATUS_OPEN = "open"
    STATUS_DISTRIBUTED = "distributed"
    STATUS_CANCELLED = "cancelled"

    STATUS_CHOICES = [
        (STATUS_DRAFT, "Draft"),
        (STATUS_OPEN, "Open"),
        (STATUS_DISTRIBUTED, "Distributed"),
        (STATUS_CANCELLED, "Cancelled"),
    ]

    PERIOD_DAILY = "daily"
    PERIOD_WEEKLY = "weekly"
    PERIOD_CAMPAIGN = "campaign"

    PERIOD_CHOICES = [
        (PERIOD_DAILY, "Daily"),
        (PERIOD_WEEKLY, "Weekly"),
        (PERIOD_CAMPAIGN, "Campaign"),
    ]

    name = models.CharField(
        max_length=150,
    )

    period_type = models.CharField(
        max_length=20,
        choices=PERIOD_CHOICES,
        default=PERIOD_DAILY,
    )

    total_coins = models.DecimalField(
        max_digits=24,
        decimal_places=8,
        validators=[MinValueValidator(ZERO)],
    )

    distributed_coins = models.DecimalField(
        max_digits=24,
        decimal_places=8,
        default=ZERO,
        validators=[MinValueValidator(ZERO)],
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default=STATUS_DRAFT,
        db_index=True,
    )

    starts_at = models.DateTimeField()

    ends_at = models.DateTimeField()

    distributed_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    metadata = models.JSONField(
        default=dict,
        blank=True,
    )

    class Meta:
        ordering = ["-starts_at"]
        indexes = [
            models.Index(
                fields=["status", "starts_at"]
            ),
            models.Index(
                fields=["starts_at", "ends_at"]
            ),
        ]

    @property
    def remaining_coins(self):
        return max(
            ZERO,
            self.total_coins - self.distributed_coins,
        )

    def __str__(self):
        return f"{self.name} — {self.total_coins} TRBC"

class TribeRewardContribution(TimeStampedModel):
    """
    Records contribution events that determine a creator's
    share of a Tribe Coin reward pool.

    This is NOT a coin transaction.

    It represents contribution weight.
    """

    creator = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="tribe_reward_contributions",
    )

    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="tribe_reward_actions",
    )

    event_type = models.CharField(
        max_length=50,
    )

    weight = models.DecimalField(
        max_digits=24,
        decimal_places=8,
    )

    post_id = models.CharField(
        max_length=100,
        blank=True,
    )

    source_type = models.CharField(
        max_length=100,
        blank=True,
    )

    source_id = models.CharField(
        max_length=100,
        blank=True,
    )

    reward_pool = models.ForeignKey(
        CoinRewardPool,
        on_delete=models.PROTECT,
        related_name="contributions",
    )

    metadata = models.JSONField(
        default=dict,
        blank=True,
    )

    class Meta:
        ordering = ["-created_at"]

        indexes = [
            models.Index(
                fields=[
                    "creator",
                    "-created_at",
                ]
            ),
            models.Index(
                fields=[
                    "reward_pool",
                    "creator",
                ]
            ),
            models.Index(
                fields=[
                    "event_type",
                    "created_at",
                ]
            ),
        ]

class PostBoost(TimeStampedModel):
    STATUS_PENDING = "pending"
    STATUS_ACTIVE = "active"
    STATUS_PAUSED = "paused"
    STATUS_COMPLETED = "completed"
    STATUS_CANCELLED = "cancelled"
    STATUS_FAILED = "failed"

    STATUS_CHOICES = [
        (STATUS_PENDING, "Pending"),
        (STATUS_ACTIVE, "Active"),
        (STATUS_PAUSED, "Paused"),
        (STATUS_COMPLETED, "Completed"),
        (STATUS_CANCELLED, "Cancelled"),
        (STATUS_FAILED, "Failed"),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="post_boosts",
    )

    post = models.ForeignKey(
        "post.Post",
        on_delete=models.CASCADE,
        related_name="boosts",
    )

    # The campaign that created this delivery record.
    campaign = models.OneToOneField(
        BoostCampaign,
        on_delete=models.PROTECT,
        related_name="post_boost",
        null=True,
        blank=True,
    )

    # TRBC budget allocated to this promotion
    budget = models.DecimalField(
        max_digits=24,
        decimal_places=8,
        validators=[
            MinValueValidator(
                Decimal("0.00000001")
            )
        ],
    )

    # TRBC already consumed by the promotion
    spent = models.DecimalField(
        max_digits=24,
        decimal_places=8,
        default=ZERO,
        validators=[
            MinValueValidator(ZERO)
        ],
    )

    currency = models.CharField(
        max_length=10,
        default="TRBC",
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default=STATUS_PENDING,
        db_index=True,
    )

    # ID/reference returned by Superior
    superior_campaign_id = models.CharField(
        max_length=150,
        blank=True,
        null=True,
        unique=True,
    )

    # Reference used between Tribe and Superior.
    reference = models.CharField(
        max_length=100,
        unique=True,
        db_index=True,
    )

    started_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    ends_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    completed_at = models.DateTimeField(
        null=True,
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
                fields=["user", "-created_at"]
            ),
            models.Index(
                fields=["post", "status"]
            ),
            models.Index(
                fields=["status", "-created_at"]
            ),
        ]

    @property
    def remaining_budget(self):
        return max(
            ZERO,
            self.budget - self.spent,
        )

    def __str__(self):
        return (
            f"Boost {self.id} - "
            f"Post {self.post_id} - "
            f"{self.budget} TRBC"
        )

class TribeCoinGift(TimeStampedModel):
    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="sent_tribe_coin_gifts",
    )

    recipient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="received_tribe_coin_gifts",
    )

    amount = models.DecimalField(
        max_digits=24,
        decimal_places=8,
        validators=[
            MinValueValidator(Decimal("0.00000001"))
        ],
    )

    message = models.CharField(
        max_length=180,
        blank=True,
    )

    reference = models.CharField(
        max_length=100,
        unique=True,
        db_index=True,
    )

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["sender", "-created_at"]),
            models.Index(fields=["recipient", "-created_at"]),
        ]

    def __str__(self):
        return (
            f"Gift {self.amount} TRBC "
            f"from {self.sender_id} to {self.recipient_id}"
        )

class TribeCoinWithdrawal(TimeStampedModel):
    """
      Converts eligible Reward TRBC or Earnings TRBC
      into real wallet currency.
      
      Purchased TRBC can never be withdrawn.
      """

    STATUS_PENDING = "pending"
    STATUS_PROCESSING = "processing"
    STATUS_COMPLETED = "completed"
    STATUS_FAILED = "failed"
    STATUS_CANCELLED = "cancelled"

    STATUS_CHOICES = [
        (STATUS_PENDING, "Pending"),
        (STATUS_PROCESSING, "Processing"),
        (STATUS_COMPLETED, "Completed"),
        (STATUS_FAILED, "Failed"),
        (STATUS_CANCELLED, "Cancelled"),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="tribe_coin_withdrawals",
    )

    tribe_coin_account = models.ForeignKey(
        TribeCoinAccount,
        on_delete=models.PROTECT,
        related_name="withdrawals",
    )

    wallet = models.ForeignKey(
        "wallets.Wallet",
        on_delete=models.PROTECT,
        related_name="tribe_coin_conversions",
    )

    trbc_amount = models.DecimalField(
        max_digits=24,
        decimal_places=8,
        validators=[
            MinValueValidator(
                Decimal("0.00000001")
            )
        ],
    )

    trbc_rate_usd = models.DecimalField(
        max_digits=18,
        decimal_places=8,
    )

    usd_amount = models.DecimalField(
        max_digits=18,
        decimal_places=2,
    )

    usd_ngn_rate = models.DecimalField(
        max_digits=24,
        decimal_places=8,
    )

    wallet_amount = models.DecimalField(
        max_digits=18,
        decimal_places=2,
    )

    wallet_currency = models.CharField(
        max_length=3,
        default="NGN",
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default=STATUS_PENDING,
        db_index=True,
    )

    reference = models.CharField(
        max_length=100,
        unique=True,
        db_index=True,
    )

    failure_reason = models.TextField(
        blank=True,
    )

    completed_at = models.DateTimeField(
        null=True,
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
                fields=["user", "-created_at"]
            ),
            models.Index(
                fields=["user", "status"]
            ),
            models.Index(
                fields=["status", "-created_at"]
            ),
        ]

    def __str__(self):
        return (
            f"{self.reference} - "
            f"{self.trbc_amount} TRBC -> "
            f"{self.wallet_amount} {self.wallet_currency}"
        )