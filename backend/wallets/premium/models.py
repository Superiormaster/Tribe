from django.conf import settings
from django.db import models
from django.utils import timezone
from media.models import MediaAsset

class PremiumPlan(models.Model):
    """
    A subscription plan sold by Tribe.
    """

    PERIOD_MONTHLY = "monthly"
    PERIOD_YEARLY = "yearly"

    BILLING_PERIOD_CHOICES = [
        (PERIOD_MONTHLY, "Monthly"),
        (PERIOD_YEARLY, "Yearly"),
    ]

    name = models.CharField(max_length=100)
    slug = models.SlugField(unique=True)

    description = models.TextField(blank=True)

    price = models.DecimalField(
        max_digits=12,
        decimal_places=2,
    )

    currency = models.CharField(
        max_length=3,
        default="NGN",
    )

    billing_period = models.CharField(
        max_length=20,
        choices=BILLING_PERIOD_CHOICES,
        default=PERIOD_MONTHLY,
    )

    is_active = models.BooleanField(default=True)

    features = models.JSONField(
        default=list,
        blank=True,
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["price"]

    def __str__(self):
        return self.name

class PremiumSubscription(models.Model):
    STATUS_ACTIVE = "active"
    STATUS_CANCELLED = "cancelled"
    STATUS_EXPIRED = "expired"
    STATUS_PAST_DUE = "past_due"

    STATUS_CHOICES = [
        (STATUS_ACTIVE, "Active"),
        (STATUS_CANCELLED, "Cancelled"),
        (STATUS_EXPIRED, "Expired"),
        (STATUS_PAST_DUE, "Past Due"),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="premium_subscriptions",
    )

    plan = models.ForeignKey(
        PremiumPlan,
        on_delete=models.PROTECT,
        related_name="subscriptions",
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default=STATUS_ACTIVE,
    )

    started_at = models.DateTimeField(
        default=timezone.now,
    )

    current_period_start = models.DateTimeField()

    current_period_end = models.DateTimeField()

    cancelled_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    payment_provider = models.CharField(
        max_length=30,
        blank=True,
    )

    provider_reference = models.CharField(
        max_length=150,
        blank=True,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        indexes = [
            models.Index(fields=["user", "status"]),
            models.Index(fields=["current_period_end"]),
        ]

    def __str__(self):
        return f"{self.user} - {self.plan}"

class CreatorPremium(models.Model):
    TYPE_SINGLE = "single"
    TYPE_COLLECTION = "collection"
    TYPE_COURSE = "course"
    TYPE_PROGRAM = "program"

    TYPE_CHOICES = [
        (TYPE_SINGLE, "Single Content"),
        (TYPE_COLLECTION, "Collection"),
        (TYPE_COURSE, "Course"),
        (TYPE_PROGRAM, "Program"),
    ]

    STATUS_DRAFT = "draft"
    STATUS_PUBLISHED = "published"
    STATUS_ARCHIVED = "archived"

    STATUS_CHOICES = [
        (STATUS_DRAFT, "Draft"),
        (STATUS_PUBLISHED, "Published"),
        (STATUS_ARCHIVED, "Archived"),
    ]

    creator = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="creator_premiums",
    )

    title = models.CharField(max_length=200)

    slug = models.SlugField(
        max_length=220,
    )

    description = models.TextField()

    premium_type = models.CharField(
        max_length=20,
        choices=TYPE_CHOICES,
        default=TYPE_SINGLE,
    )

    price = models.DecimalField(
        max_digits=12,
        decimal_places=2,
    )

    currency = models.CharField(
        max_length=3,
        default="NGN",
    )

    cover_image = models.URLField(
        blank=True,
    )

    cover_media = models.ForeignKey(
        MediaAsset,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="creator_premium_covers",
    )

    video_media = models.ForeignKey(
        MediaAsset,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="creator_premium_videos",
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default=STATUS_DRAFT,
    )

    published_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["creator", "slug"],
                name="unique_creator_premium_slug",
            ),
        ]

    def __str__(self):
        return self.title

class CreatorPremiumItem(models.Model):
    premium = models.ForeignKey(
        CreatorPremium,
        on_delete=models.CASCADE,
        related_name="items",
    )

    post = models.ForeignKey(
        "post.Post",
        on_delete=models.CASCADE,
        related_name="premium_items",
    )

    position = models.PositiveIntegerField(
        default=0,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    class Meta:
        ordering = ["position", "created_at"]

        constraints = [
            models.UniqueConstraint(
                fields=["premium", "post"],
                name="unique_premium_post",
            ),
        ]

class CreatorPremiumPurchase(models.Model):
    STATUS_PENDING = "pending"
    STATUS_PAID = "paid"
    STATUS_FAILED = "failed"
    STATUS_REFUNDED = "refunded"

    STATUS_CHOICES = [
        (STATUS_PENDING, "Pending"),
        (STATUS_PAID, "Paid"),
        (STATUS_FAILED, "Failed"),
        (STATUS_REFUNDED, "Refunded"),
    ]

    buyer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="premium_purchases",
    )

    premium = models.ForeignKey(
        CreatorPremium,
        on_delete=models.PROTECT,
        related_name="purchases",
    )

    creator = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="premium_sales",
    )

    amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
    )

    currency = models.CharField(
        max_length=3,
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default=STATUS_PENDING,
    )

    trbc_amount = models.DecimalField(
        max_digits=24,
        decimal_places=8,
        null=True,
        blank=True,
    )

    payment_provider = models.CharField(
        max_length=30,
        blank=True,
    )

    payment_reference = models.CharField(
        max_length=150,
        unique=True,
    )

    purchased_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    refunded_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    class Meta:
        indexes = [
            models.Index(fields=["buyer", "status"]),
            models.Index(fields=["creator", "status"]),
            models.Index(fields=["premium", "status"]),
        ]

    def __str__(self):
        return f"{self.buyer} → {self.premium}"

class CreatorEarning(models.Model):
    STATUS_PENDING = "pending"
    STATUS_AVAILABLE = "available"
    STATUS_WITHDRAWN = "withdrawn"
    STATUS_REVERSED = "reversed"

    STATUS_CHOICES = [
        (STATUS_PENDING, "Pending"),
        (STATUS_AVAILABLE, "Available"),
        (STATUS_WITHDRAWN, "Withdrawn"),
        (STATUS_REVERSED, "Reversed"),
    ]

    creator = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="creator_earnings",
    )

    purchase = models.OneToOneField(
        CreatorPremiumPurchase,
        on_delete=models.PROTECT,
        related_name="earning",
    )

    gross_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
    )

    platform_fee = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0,
    )

    payment_fee = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0,
    )

    creator_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
    )

    currency = models.CharField(
        max_length=3,
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default=STATUS_PENDING,
    )

    available_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        indexes = [
            models.Index(fields=["creator", "status"]),
        ]

    def __str__(self):
        return f"{self.creator} - {self.creator_amount}"

class CreatorSubscriptionPlan(models.Model):
    creator = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="creator_subscription_plans",
    )

    name = models.CharField(
        max_length=100,
    )

    description = models.TextField(
        blank=True,
    )

    price = models.DecimalField(
        max_digits=12,
        decimal_places=2,
    )

    currency = models.CharField(
        max_length=3,
        default="NGN",
    )

    billing_period = models.CharField(
        max_length=20,
        default="monthly",
    )

    is_active = models.BooleanField(
        default=True,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

class CreatorSubscription(models.Model):
    subscriber = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="creator_subscriptions",
    )

    creator = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="subscribers",
    )

    plan = models.ForeignKey(
        CreatorSubscriptionPlan,
        on_delete=models.PROTECT,
        related_name="subscriptions",
    )

    status = models.CharField(
        max_length=20,
        default="active",
    )

    current_period_start = models.DateTimeField()
    current_period_end = models.DateTimeField()

    payment_reference = models.CharField(
        max_length=150,
        unique=True,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

class PaymentTransaction(models.Model):
    STATUS_PENDING = "pending"
    STATUS_SUCCESS = "success"
    STATUS_FAILED = "failed"
    STATUS_REFUNDED = "refunded"

    status = models.CharField(
        max_length=20,
        choices=[
            (STATUS_PENDING, "Pending"),
            (STATUS_SUCCESS, "Success"),
            (STATUS_FAILED, "Failed"),
            (STATUS_REFUNDED, "Refunded"),
        ],
        default=STATUS_PENDING,
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="payment_transactions",
    )

    reference = models.CharField(
        max_length=150,
        unique=True,
    )

    amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
    )

    currency = models.CharField(
        max_length=3,
    )

    transaction_type = models.CharField(
        max_length=50,
    )

    provider = models.CharField(
        max_length=30,
    )

    provider_reference = models.CharField(
        max_length=150,
        blank=True,
    )

    provider_response = models.JSONField(
        default=dict,
        blank=True,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    completed_at = models.DateTimeField(
        null=True,
        blank=True,
    )
