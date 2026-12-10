from django.conf import settings
from django.db import models
from django.db.models import Q
from django.utils import timezone


class Ad(models.Model):

    # ========================
    # Ad Locations
    # ========================

    LOCATION_CHOICES = [
        ("in_feed", "In Feed"),
        ("community_feed", "Community Feed"),
        ("sports", "Sports"),
        ("challenges", "Challenges"),
        ("full_page", "Full Page"),
    ]

    TYPE_CHOICES = [
        ("custom", "Custom Banner"),
        ("adsense", "AdSense"),
        ("monetag", "Monetag"),
        ("adsterra", "Adsterra"),
        ("html", "HTML / JavaScript"),
    ]

    # ========================
    # Core Fields
    # ========================

    id = models.BigAutoField(primary_key=True)

    name = models.CharField(
        max_length=120,
        db_index=True
    )

    location = models.CharField(
        max_length=50,
        choices=LOCATION_CHOICES,
        db_index=True
    )

    type = models.CharField(
        max_length=30,
        choices=TYPE_CHOICES,
        default="custom"
    )

    title = models.CharField(
        max_length=255,
        blank=True,
        default=""
    )

    image_url = models.URLField(
        max_length=500,
        blank=True,
        null=True
    )

    target_url = models.URLField(
        max_length=500,
        blank=True,
        default=""
    )

    html_code = models.TextField(
        blank=True,
        null=True
    )

    # ========================
    # Status & Control
    # ========================

    active = models.BooleanField(
        default=True,
        db_index=True
    )

    priority = models.PositiveIntegerField(
        default=1,
        db_index=True
    )

    internal = models.BooleanField(
        default=False,
        db_index=True
    )

    start_date = models.DateTimeField(
        blank=True,
        null=True
    )

    end_date = models.DateTimeField(
        blank=True,
        null=True
    )

    # ========================
    # Timestamps
    # ========================

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    # ========================
    # Meta
    # ========================

    class Meta:

        db_table = "ads"

        ordering = [
            "-priority",
            "-created_at"
        ]

        indexes = [
            models.Index(
                fields=["active", "location"],
                name="idx_ad_active_location"
            ),
        ]

        constraints = [
            models.CheckConstraint(
                condition=Q(priority__gte=0),
                name="check_ad_priority_positive"
            ),
        ]

    # ========================
    # Helper Methods
    # ========================

    def is_running(self):
        """
        Check whether this advertisement
        is currently eligible to run.
        """

        now = timezone.now()

        if not self.active:
            return False

        if self.start_date and self.start_date > now:
            return False

        if self.end_date and self.end_date < now:
            return False

        return True

    def click_count(self):
        return self.clicks.count()

    def __str__(self):
        return f"{self.name} ({self.location})"


class AdClick(models.Model):

    # ========================
    # Relationships
    # ========================

    ad = models.ForeignKey(
        Ad,
        on_delete=models.CASCADE,
        related_name="clicks",
        db_index=True
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="ad_clicks"
    )

    # ========================
    # Tracking Information
    # ========================

    ip_address = models.GenericIPAddressField(
        null=True,
        blank=True
    )

    user_agent = models.CharField(
        max_length=500,
        blank=True,
        default=""
    )

    clicked_at = models.DateTimeField(
        auto_now_add=True,
        db_index=True
    )

    # ========================
    # Meta
    # ========================

    class Meta:

        db_table = "ad_clicks"

        ordering = ["-clicked_at"]

        indexes = [
            models.Index(
                fields=["ad", "clicked_at"],
                name="idx_click_ad_time"
            ),
        ]

    def __str__(self):
        return f"Click on {self.ad.name}"