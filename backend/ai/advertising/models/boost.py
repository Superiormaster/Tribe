from django.conf import settings
from django.db import models
from django.db.models import F, Q
from django.utils import timezone
import uuid


class BoostCampaign(models.Model):
    OBJECTIVE_ENGAGEMENT = "engagement"
    OBJECTIVE_REACH = "reach"
    OBJECTIVE_TRAFFIC = "traffic"

    OBJECTIVE_CHOICES = (
        (OBJECTIVE_ENGAGEMENT, "Engagement"),
        (OBJECTIVE_REACH, "Reach"),
        (OBJECTIVE_TRAFFIC, "Traffic"),
    )

    STATUS_DRAFT = "draft"
    STATUS_PENDING_PAYMENT = "pending_payment"
    STATUS_PENDING_REVIEW = "pending_review"
    STATUS_SCHEDULED = "scheduled"
    STATUS_ACTIVE = "active"
    STATUS_PAUSED = "paused"
    STATUS_COMPLETED = "completed"
    STATUS_CANCELLED = "cancelled"
    STATUS_REJECTED = "rejected"

    STATUS_CHOICES = (
        (STATUS_DRAFT, "Draft"),
        (STATUS_PENDING_PAYMENT, "Pending Payment"),
        (STATUS_PENDING_REVIEW, "Pending Review"),
        (STATUS_SCHEDULED, "Scheduled"),
        (STATUS_ACTIVE, "Active"),
        (STATUS_PAUSED, "Paused"),
        (STATUS_COMPLETED, "Completed"),
        (STATUS_CANCELLED, "Cancelled"),
        (STATUS_REJECTED, "Rejected"),
    )

    AUDIENCE_ALL = "all"
    AUDIENCE_CUSTOM = "custom"

    AUDIENCE_CHOICES = (
        (AUDIENCE_ALL, "All eligible users"),
        (AUDIENCE_CUSTOM, "Custom audience"),
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="boost_campaigns",
    )

    post = models.ForeignKey(
        "post.Post",
        on_delete=models.CASCADE,
        related_name="boost_campaigns",
    )

    objective = models.CharField(
        max_length=30,
        choices=OBJECTIVE_CHOICES,
        default=OBJECTIVE_ENGAGEMENT,
    )

    # TRBC budget committed to this Boost.
    budget_trbc = models.DecimalField(
        max_digits=24,
        decimal_places=8,
    )

    # Amount actually deducted.
    spent_trbc = models.DecimalField(
        max_digits=24,
        decimal_places=8,
        default=0,
    )

    currency = models.CharField(
        max_length=10,
        default="TRBC",
    )

    delivery_metadata = models.JSONField(
        default=dict,
        blank=True,
    )

    audience_type = models.CharField(
        max_length=20,
        choices=AUDIENCE_CHOICES,
        default=AUDIENCE_ALL,
    )

    audience_countries = models.JSONField(
        default=list,
        blank=True,
    )

    audience_tribes = models.JSONField(
        default=list,
        blank=True,
    )

    audience_age_min = models.PositiveIntegerField(
        default=18,
    )

    audience_age_max = models.PositiveIntegerField(
        default=65,
    )

    audience_gender = models.CharField(
        max_length=20,
        default="all",
    )

    start_date = models.DateField()

    end_date = models.DateField()

    status = models.CharField(
        max_length=30,
        choices=STATUS_CHOICES,
        default=STATUS_PENDING_PAYMENT,
    )

    # Useful for your AI delivery system.
    delivery_config = models.JSONField(
        default=dict,
        blank=True,
    )

    # Information describing what the AI agent should optimize.
    ai_instructions = models.JSONField(
        default=dict,
        blank=True,
    )

    # Transaction reference after TRBC payment.
    payment_transaction_id = models.CharField(
        max_length=100,
        blank=True,
        null=True,
        db_index=True,
    )

    paid_at = models.DateTimeField(
        blank=True,
        null=True,
    )

    activated_at = models.DateTimeField(
        blank=True,
        null=True,
    )

    completed_at = models.DateTimeField(
        blank=True,
        null=True,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        indexes = [
            models.Index(
                fields=["user", "status", "created_at"]
            ),
            models.Index(
                fields=["post", "status"]
            ),
            models.Index(
                fields=["status", "start_date", "end_date"]
            ),
        ]

    def __str__(self):
        return (
            f"Boost #{self.id} - "
            f"{self.post_id} - "
            f"{self.status}"
        )

class TribeBoostEvent(models.Model):
    """
    Idempotent record of a Tribe boost delivery or engagement event.

    Tribe supplies event_id. The same ID must be reused when retrying
    delivery of the same event.

    BoostCampaign is the authoritative campaign reference.
    """

    event_id = models.CharField(
        max_length=150,
        unique=True,
        db_index=True,
    )

    campaign = models.ForeignKey(
        BoostCampaign,
        on_delete=models.PROTECT,
        related_name="tracking_events",
    )

    # Identifiers from Tribe's delivery context.
    tribe_campaign_id = models.BigIntegerField(
        db_index=True,
    )

    tribe_user_id = models.BigIntegerField(
        db_index=True,
    )

    tribe_post_id = models.BigIntegerField(
        db_index=True,
    )

    event_type = models.CharField(
        max_length=30,
        db_index=True,
    )

    event_date = models.DateField(
        db_index=True,
    )

    metadata = models.JSONField(
        default=dict,
        blank=True,
    )

    created_at = models.DateTimeField(
        default=timezone.now,
        db_index=True,
    )

    class Meta:
        db_table = "tribe_boost_events"

        indexes = [
            models.Index(
                fields=["campaign", "event_date"],
                name="tbe_campaign_date_idx",
            ),
            models.Index(
                fields=["campaign", "event_type", "event_date"],
                name="tbe_campaign_type_date_idx",
            ),
        ]

        constraints = [
            models.CheckConstraint(
                condition=~Q(event_id=""),
                name="tbe_event_id_not_empty",
            ),
        ]

    def __str__(self):
        return (
            f"Boost event {self.event_id} "
            f"(campaign={self.campaign_id}, "
            f"type={self.event_type})"
        )


class TribeBoostReach(models.Model):
    """
    One row per campaign and distinct Tribe user.

    The database uniqueness constraint prevents the same user
    from being counted as new reach more than once per campaign.
    """

    campaign = models.ForeignKey(
        BoostCampaign,
        on_delete=models.PROTECT,
        related_name="tracking_reach",
    )

    tribe_user_id = models.BigIntegerField(
        db_index=True,
    )

    first_event_id = models.CharField(
        max_length=150,
    )

    reached_at = models.DateTimeField(
        default=timezone.now,
    )

    class Meta:
        db_table = "tribe_boost_reach"

        constraints = [
            models.UniqueConstraint(
                fields=["campaign", "tribe_user_id"],
                name="uq_tbr_campaign_user",
            ),
        ]

        indexes = [
            models.Index(
                fields=["campaign", "reached_at"],
                name="tbr_campaign_reached_idx",
            ),
        ]

    def __str__(self):
        return (
            f"Campaign {self.campaign_id} "
            f"reached Tribe user {self.tribe_user_id}"
        )


class TribeBoostDailyDelivery(models.Model):
    """
    Authoritative daily delivery accounting for Tribe boosts.

    One row per campaign per delivery date.

    Updates to impressions, qualified views, engagements and spending
    must be performed atomically by the delivery service.
    """

    campaign = models.ForeignKey(
        BoostCampaign,
        on_delete=models.PROTECT,
        related_name="daily_delivery",
    )

    delivery_date = models.DateField(
        db_index=True,
    )

    impressions = models.PositiveBigIntegerField(
        default=0,
    )

    qualified_views = models.PositiveBigIntegerField(
        default=0,
    )

    engagements = models.PositiveBigIntegerField(
        default=0,
    )

    spend_trbc = models.DecimalField(
        max_digits=24,
        decimal_places=8,
        default=0,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        db_table = "tribe_boost_daily_delivery"

        constraints = [
            models.UniqueConstraint(
                fields=["campaign", "delivery_date"],
                name="uq_tbd_campaign_date",
            ),
            models.CheckConstraint(
                condition=Q(spend_trbc__gte=0),
                name="tbd_spend_nonnegative",
            ),
        ]

        indexes = [
            models.Index(
                fields=["delivery_date", "campaign"],
                name="tbd_date_campaign_idx",
            ),
        ]

    def __str__(self):
        return (
            f"Campaign {self.campaign_id} "
            f"delivery for {self.delivery_date}"
        )

class TribeBoostReservation(models.Model):
    STATUS_RESERVED = "reserved"
    STATUS_IMPRESSION = "impression"
    STATUS_EXPIRED = "expired"

    STATUS_CHOICES = [
        (STATUS_RESERVED, "Reserved"),
        (STATUS_IMPRESSION, "Impression Recorded"),
        (STATUS_EXPIRED, "Expired"),
    ]

    delivery_id = models.UUIDField(
        default=uuid.uuid4,
        unique=True,
        editable=False,
    )

    campaign = models.ForeignKey(
        BoostCampaign,
        on_delete=models.PROTECT,
        related_name="delivery_reservations",
    )

    post = models.ForeignKey(
        "post.Post",
        on_delete=models.PROTECT,
        related_name="boost_delivery_reservations",
    )

    tribe_user_id = models.BigIntegerField(db_index=True)

    placement = models.CharField(max_length=30)

    delivery_date = models.DateField(db_index=True)

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default=STATUS_RESERVED,
        db_index=True,
    )

    expires_at = models.DateTimeField(db_index=True)

    impression_event_id = models.UUIDField(
        default=uuid.uuid4,
        unique=True,
        editable=False,
    )

    qualified_view_event_id = models.UUIDField(
        default=uuid.uuid4,
        unique=True,
        editable=False,
    )

    engagement_event_id = models.UUIDField(
        default=uuid.uuid4,
        unique=True,
        editable=False,
    )

    created_at = models.DateTimeField(
        default=timezone.now,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        db_table = "tribe_boost_reservations"

        indexes = [
            models.Index(
                fields=["campaign", "delivery_date", "status"],
                name="tbr_campaign_day_status_idx",
            ),
            models.Index(
                fields=["campaign", "expires_at", "status"],
                name="tbr_campaign_expiry_idx",
            ),
            models.Index(
                fields=["tribe_user_id", "delivery_date"],
                name="tbr_user_delivery_day_idx",
            ),
        ]

    def __str__(self):
        return (
            f"Boost reservation {self.delivery_id} "
            f"(campaign={self.campaign_id}, "
            f"user={self.tribe_user_id})"
        )