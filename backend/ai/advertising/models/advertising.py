from django.conf import settings
from django.db import models
from django.db.models import Q

from communities.models import Community


class CampaignAdLike(models.Model):
    """
    A user's like on an ordinary Superior Ads campaign.

    campaign_id is the external Superior Ads campaign ID,
    NOT a Tribe Post ID.
    """

    campaign_id = models.PositiveBigIntegerField(
        db_index=True,
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="campaign_ad_likes",
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["campaign_id", "user"],
                name="uq_adlike_campaign_user",
            ),
        ]

        indexes = [
            models.Index(
                fields=["campaign_id", "created_at"],
            ),
            models.Index(
                fields=["user", "created_at"],
            ),
        ]

    def __str__(self):
        return (
            f"{self.user} liked ad campaign "
            f"{self.campaign_id}"
        )


class CampaignAdComment(models.Model):
    """
    A comment or reply on a Superior Ads campaign.

    Comments belong to the advertising campaign, not a Tribe post.
    """

    campaign_id = models.PositiveBigIntegerField(
        db_index=True,
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="campaign_ad_comments",
    )

    text = models.TextField()

    client_id = models.UUIDField(
        editable=False,
        db_index=True,
        null=True,
        blank=True,
    )

    parent = models.ForeignKey(
        "self",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="replies",
    )

    is_deleted = models.BooleanField(
        default=False,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    class Meta:
        ordering = ["-created_at"]

        indexes = [
            models.Index(
                fields=["campaign_id", "created_at"],
            ),
            models.Index(
                fields=["campaign_id", "is_deleted"],
            ),
            models.Index(
                fields=["user", "created_at"],
            ),
        ]

        constraints = [
            models.UniqueConstraint(
                fields=[
                    "campaign_id",
                    "user",
                    "client_id",
                ],
                condition=Q(client_id__isnull=False),
                name="uq_adcomment_client",
            ),
        ]

    def clean(self):
        super().clean()

        if (
            self.parent_id
            and self.campaign_id != self.parent.campaign_id
        ):
            from django.core.exceptions import ValidationError

            raise ValidationError({
                "parent": (
                    "A reply must belong to the same "
                    "advertising campaign as its parent comment."
                )
            })

    def get_root_parent(self):
        if self.parent is None:
            return self

        return self.parent.get_root_parent()

    def __str__(self):
        return (
            f"{self.user} commented on ad campaign "
            f"{self.campaign_id}"
        )


class CampaignAdCommentLike(models.Model):
    """
    A user's like on a Superior Ads campaign comment.
    """

    comment = models.ForeignKey(
        CampaignAdComment,
        on_delete=models.CASCADE,
        related_name="likes",
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="campaign_ad_comment_likes",
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["comment", "user"],
                name="uq_adcommentlike_user",
            ),
        ]

        indexes = [
            models.Index(
                fields=["comment", "created_at"],
            ),
            models.Index(
                fields=["user", "created_at"],
            ),
        ]

    def __str__(self):
        return (
            f"{self.user} liked ad comment "
            f"{self.comment_id}"
        )


class CampaignAdShare(models.Model):
    """
    Records sharing a Superior Ads campaign.

    A share is an advertising interaction. It does not create
    a Tribe Post or automatically publish the ad into a feed.
    """

    SHARE_STATUS = (
        ("pending", "Pending Approval"),
        ("approved", "Approved"),
        ("rejected", "Rejected"),
    )

    campaign_id = models.PositiveBigIntegerField(
        db_index=True,
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="campaign_ad_shares",
    )

    community = models.ForeignKey(
        Community,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="campaign_ad_shares",
    )

    platform = models.CharField(
        max_length=50,
        default="unknown",
    )

    status = models.CharField(
        max_length=20,
        choices=SHARE_STATUS,
        default="approved",
    )

    share_text = models.TextField(
        blank=True,
        null=True,
    )

    is_deleted = models.BooleanField(
        default=False,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    class Meta:
        ordering = ["-created_at"]

        indexes = [
            models.Index(
                fields=["campaign_id", "created_at"],
            ),
            models.Index(
                fields=["user", "created_at"],
            ),
            models.Index(
                fields=["community", "created_at"],
            ),
        ]

        constraints = [
            models.UniqueConstraint(
                fields=[
                    "user",
                    "campaign_id",
                    "community",
                ],
                condition=Q(
                    community__isnull=False,
                    is_deleted=False,
                ),
                name="uq_active_ad_community_share",
            ),
        ]

    def __str__(self):
        return (
            f"{self.user} shared ad campaign "
            f"{self.campaign_id}"
        )


class CampaignAdView(models.Model):
    """
    Records viewing activity for a Superior Ads campaign.

    This is separate from ordinary PostView records and
    does not award TRBC.
    """

    campaign_id = models.PositiveBigIntegerField(
        db_index=True,
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="campaign_ad_views",
    )

    watch_time = models.FloatField(
        default=0,
    )

    completed = models.BooleanField(
        default=False,
    )

    skipped = models.BooleanField(
        default=False,
    )

    replay_count = models.PositiveIntegerField(
        default=0,
    )

    qualified = models.BooleanField(
        default=False,
        db_index=True,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    last_viewed_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        indexes = [
            models.Index(
                fields=["campaign_id", "last_viewed_at"],
            ),
            models.Index(
                fields=["user", "last_viewed_at"],
            ),
            models.Index(
                fields=["qualified", "last_viewed_at"],
            ),
        ]

    def __str__(self):
        return (
            f"{self.user} viewed ad campaign "
            f"{self.campaign_id}"
        )


class CampaignAdBookmark(models.Model):
    """
    A user's saved snapshot of a Superior Ads campaign.

    Django retains the saved display data even when the campaign
    is no longer delivered to Tribe feeds or is unavailable
    through the live advertising API.
    """

    campaign_id = models.PositiveBigIntegerField(
        db_index=True,
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="campaign_ad_bookmarks",
    )

    snapshot = models.JSONField(
        default=dict,
        blank=True,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user", "campaign_id"],
                name="uq_adbookmark_user_campaign",
            ),
        ]

        indexes = [
            models.Index(
                fields=["campaign_id", "created_at"],
            ),
            models.Index(
                fields=["user", "created_at"],
            ),
        ]

    def __str__(self):
        return (
            f"{self.user} bookmarked ad campaign "
            f"{self.campaign_id}"
        )