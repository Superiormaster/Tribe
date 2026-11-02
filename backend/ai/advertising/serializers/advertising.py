from rest_framework import serializers

from users.models import User
from users.serializers import UserSerializer
from users.utils import get_user_avatar

from ai.advertising.models import (
    CampaignAdLike,
    CampaignAdComment,
    CampaignAdCommentLike,
    CampaignAdShare,
    CampaignAdView,
    CampaignAdBookmark,
)


class CampaignAdUserMiniSerializer(serializers.ModelSerializer):
    avatar = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "avatar",
        ]

    def get_avatar(self, obj):
        return get_user_avatar(obj)


# ==========================================================
# CAMPAIGN AD LIKE
# ==========================================================

class CampaignAdLikeSerializer(serializers.ModelSerializer):
    user = CampaignAdUserMiniSerializer(read_only=True)

    class Meta:
        model = CampaignAdLike
        fields = [
            "id",
            "campaign_id",
            "user",
            "created_at",
        ]
        read_only_fields = fields


# ==========================================================
# CAMPAIGN AD COMMENT
# ==========================================================

class CampaignAdCommentSerializer(serializers.ModelSerializer):
    user = CampaignAdUserMiniSerializer(read_only=True)

    replies = serializers.SerializerMethodField()
    likes_count = serializers.IntegerField(read_only=True)
    is_liked = serializers.BooleanField(read_only=True)

    reply_to_user = serializers.SerializerMethodField()
    root_parent_id = serializers.SerializerMethodField()

    parent = serializers.PrimaryKeyRelatedField(
        queryset=CampaignAdComment.objects.filter(
            is_deleted=False,
        ),
        required=False,
        allow_null=True,
    )

    class Meta:
        model = CampaignAdComment
        fields = [
            "id",
            "campaign_id",
            "user",
            "text",
            "parent",
            "client_id",
            "created_at",
            "replies",
            "likes_count",
            "is_liked",
            "reply_to_user",
            "root_parent_id",
            "is_deleted",
        ]

        read_only_fields = [
            "id",
            "campaign_id",
            "user",
            "created_at",
            "likes_count",
            "is_liked",
            "replies",
            "reply_to_user",
            "root_parent_id",
            "is_deleted",
        ]

    def validate_text(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Comment cannot be empty."
            )

        return value

    def validate(self, attrs):
        parent = attrs.get("parent")

        # Replies must belong to the same campaign.
        if parent:
            campaign_id = self.context.get("campaign_id")

            if campaign_id is None and self.instance:
                campaign_id = self.instance.campaign_id

            if (
                campaign_id is not None
                and parent.campaign_id != int(campaign_id)
            ):
                raise serializers.ValidationError({
                    "parent": (
                        "You cannot reply to a comment "
                        "belonging to another campaign."
                    )
                })

        return attrs

    def get_replies(self, obj):
        queryset = (
            CampaignAdComment.objects
            .filter(
                parent=obj,
                is_deleted=False,
            )
            .select_related("user")
            .order_by("created_at")
        )

        return CampaignAdCommentSerializer(
            queryset,
            many=True,
            context=self.context,
        ).data

    def get_reply_to_user(self, obj):
        if not obj.parent:
            return None

        return {
            "id": obj.parent.user_id,
            "username": obj.parent.user.username,
        }

    def get_root_parent_id(self, obj):
        root = obj.get_root_parent()
        return root.id if root else None


# ==========================================================
# CAMPAIGN AD COMMENT LIKE
# ==========================================================

class CampaignAdCommentLikeSerializer(
    serializers.ModelSerializer
):
    user = CampaignAdUserMiniSerializer(read_only=True)

    class Meta:
        model = CampaignAdCommentLike
        fields = [
            "id",
            "user",
            "created_at",
        ]
        read_only_fields = fields


# ==========================================================
# CAMPAIGN AD SHARE
# ==========================================================

class CampaignAdShareSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)

    community_name = serializers.CharField(
        source="community.name",
        read_only=True,
        default=None,
    )

    class Meta:
        model = CampaignAdShare
        fields = [
            "id",
            "campaign_id",
            "user",
            "community",
            "community_name",
            "platform",
            "status",
            "share_text",
            "is_deleted",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "campaign_id",
            "user",
            "status",
            "is_deleted",
            "created_at",
        ]


# ==========================================================
# CAMPAIGN AD VIEW
# ==========================================================

class CampaignAdViewSerializer(serializers.ModelSerializer):
    class Meta:
        model = CampaignAdView
        fields = [
            "id",
            "campaign_id",
            "watch_time",
            "completed",
            "skipped",
            "replay_count",
            "qualified",
            "created_at",
            "last_viewed_at",
        ]

        read_only_fields = fields


# ==========================================================
# CAMPAIGN AD BOOKMARK
# ==========================================================

class CampaignAdBookmarkSerializer(serializers.ModelSerializer):
    type = serializers.SerializerMethodField()
    campaign_ad = serializers.SerializerMethodField()

    class Meta:
        model = CampaignAdBookmark
        fields = [
            "id",
            "type",
            "campaign_ad",
            "created_at",
        ]

    def get_type(self, obj):
        return "campaign_ad"

    def get_campaign_ad(self, obj):
        snapshot = obj.snapshot or {}

        # Return the saved snapshot, not a fresh Flask lookup.
        return {
            **snapshot,
            "campaign_id": obj.campaign_id,
            "publisher": snapshot.get(
                "publisher",
                "tribe",
            ),
            "is_bookmarked": True,
        }