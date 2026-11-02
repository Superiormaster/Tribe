from datetime import timedelta

from django.db import IntegrityError, transaction
from django.db.models import Count, Exists, OuterRef, Q, F
from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response

from ai.advertising.comment_events import broadcast_campaign_ad_comment
from communities.models import Community, CommunityMembership

from ai.advertising.models import (
    CampaignAdLike,
    CampaignAdComment,
    CampaignAdCommentLike,
    CampaignAdShare,
    CampaignAdView,
    CampaignAdBookmark,
)

from ai.advertising.serializers import (
    CampaignAdCommentSerializer,
    CampaignAdShareSerializer,
)


ALLOWED_CAMPAIGN_SHARE_PLATFORMS = {
    "copy_link",
    "whatsapp",
    "telegram",
    "facebook",
    "x",
    "messenger",
    "native",
    "community",
}

CAMPAIGN_AD_MIN_QUALIFIED_WATCH_TIME = 3.0


class CampaignAdInteractionViewSet(viewsets.ViewSet):
    """
    Interactions for ordinary Superior Ads campaigns shown in Tribe.

    campaign_id refers to the external Superior Ads campaign ID.
    It is never interpreted as a Tribe Post ID.

    These endpoints record engagement only.
    They do not award Reputation or TRBC.
    """

    permission_classes = [permissions.IsAuthenticated]

    # ------------------------------------------------------
    # Shared helpers
    # ------------------------------------------------------

    def get_campaign_id(self):
        campaign_id = self.kwargs.get("campaign_id")

        try:
            campaign_id = int(campaign_id)
        except (TypeError, ValueError):
            return None

        if campaign_id <= 0:
            return None

        return campaign_id

    def require_campaign_id(self):
        campaign_id = self.get_campaign_id()

        if campaign_id is None:
            return Response(
                {"detail": "A valid campaign_id is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return campaign_id

    def get_comment_queryset(self, campaign_id):
        return (
            CampaignAdComment.objects
            .filter(
                campaign_id=campaign_id,
                is_deleted=False,
            )
            .select_related(
                "user",
                "parent",
                "parent__user",
            )
        )

    def get_comment_or_404(self, campaign_id, comment_id):
        return get_object_or_404(
            self.get_comment_queryset(campaign_id),
            pk=comment_id,
        )

    def get_engagement_counts(self, campaign_id):
        return {
            "likes_count": CampaignAdLike.objects.filter(
                campaign_id=campaign_id,
            ).count(),

            "comments_count": CampaignAdComment.objects.filter(
                campaign_id=campaign_id,
                is_deleted=False,
            ).count(),

            "shares_count": CampaignAdShare.objects.filter(
                campaign_id=campaign_id,
                is_deleted=False,
                status="approved",
            ).count(),

            "views_count": CampaignAdView.objects.filter(
                campaign_id=campaign_id,
            ).count(),

            "bookmarks_count": CampaignAdBookmark.objects.filter(
                campaign_id=campaign_id,
            ).count(),
        }

    # ------------------------------------------------------
    # LIKE
    # POST /<campaign_id>/like/
    # ------------------------------------------------------

    @action(
        detail=False,
        methods=["post"],
        url_path=r"(?P<campaign_id>\d+)/like",
    )
    def like(self, request, campaign_id=None):
        campaign_id = self.require_campaign_id()

        if isinstance(campaign_id, Response):
            return campaign_id

        user = request.user

        with transaction.atomic():
            existing = (
                CampaignAdLike.objects
                .select_for_update()
                .filter(
                    campaign_id=campaign_id,
                    user=user,
                )
                .first()
            )

            if existing:
                existing.delete()
                liked = False

            else:
                try:
                    CampaignAdLike.objects.create(
                        campaign_id=campaign_id,
                        user=user,
                    )
                    liked = True

                except IntegrityError:
                    # Protect against concurrent duplicate likes.
                    liked = CampaignAdLike.objects.filter(
                        campaign_id=campaign_id,
                        user=user,
                    ).exists()

        return Response({
            "liked": liked,
            "campaign_id": campaign_id,
            "likes_count": CampaignAdLike.objects.filter(
                campaign_id=campaign_id,
            ).count(),
        })

    # ------------------------------------------------------
    # COMMENTS LIST
    # GET /<campaign_id>/comments/
    # ------------------------------------------------------

    @action(
        detail=False,
        methods=["get"],
        url_path=r"(?P<campaign_id>\d+)/comments",
    )
    def comments(self, request, campaign_id=None):
        campaign_id = self.require_campaign_id()

        if isinstance(campaign_id, Response):
            return campaign_id

        queryset = (
            self.get_comment_queryset(campaign_id)
            .filter(parent__isnull=True)
            .annotate(
                likes_count=Count("likes", distinct=True),
                is_liked=Exists(
                    CampaignAdCommentLike.objects.filter(
                        comment=OuterRef("pk"),
                        user=request.user,
                    )
                ),
            )
            .order_by("-created_at")
        )

        serializer = CampaignAdCommentSerializer(
            queryset,
            many=True,
            context={
                "request": request,
                "campaign_id": campaign_id,
            },
        )

        return Response({
            "campaign_id": campaign_id,
            "comments": serializer.data,
        })

    # ------------------------------------------------------
    # CREATE COMMENT OR REPLY
    # POST /<campaign_id>/comment/
    # ------------------------------------------------------

    @action(
        detail=False,
        methods=["post"],
        url_path=r"(?P<campaign_id>\d+)/comment",
    )
    def create_comment(self, request, campaign_id=None):
        campaign_id = self.require_campaign_id()

        if isinstance(campaign_id, Response):
            return campaign_id

        parent_id = request.data.get("parent")
        parent = None

        if parent_id:
            parent = get_object_or_404(
                self.get_comment_queryset(campaign_id),
                pk=parent_id,
            )

        serializer = CampaignAdCommentSerializer(
            data=request.data,
            context={
                "request": request,
                "campaign_id": campaign_id,
            },
        )

        serializer.is_valid(raise_exception=True)

        comment = serializer.save(
            campaign_id=campaign_id,
            user=request.user,
            parent=parent,
        )
  
        comment_data = CampaignAdCommentSerializer(
            comment,
            context={
                "request": request,
                "campaign_id": campaign_id,
            },
        ).data
  
        comments_count = CampaignAdComment.objects.filter(
            campaign_id=campaign_id,
            is_deleted=False,
        ).count()
  
        broadcast_campaign_ad_comment(
            event_type="new_comment",
            campaign_id=campaign_id,
            comment=comment_data,
            comments_count=comments_count,
        )

        return Response(
            {
                "success": True,
                "campaign_id": campaign_id,
                "comment": CampaignAdCommentSerializer(
                    comment,
                    context={
                        "request": request,
                        "campaign_id": campaign_id,
                    },
                ).data,
                "comments_count": CampaignAdComment.objects.filter(
                    campaign_id=campaign_id,
                    is_deleted=False,
                ).count(),
            },
            status=status.HTTP_201_CREATED,
        )

    # ------------------------------------------------------
    # EDIT COMMENT
    # PATCH /<campaign_id>/comments/<comment_id>/
    # ------------------------------------------------------

    @action(
        detail=False,
        methods=["patch"],
        url_path=(
            r"(?P<campaign_id>\d+)/comments/"
            r"(?P<comment_id>\d+)"
        ),
    )
    def edit_comment(
        self,
        request,
        campaign_id=None,
        comment_id=None,
    ):
        campaign_id = self.require_campaign_id()

        if isinstance(campaign_id, Response):
            return campaign_id

        comment = self.get_comment_or_404(
            campaign_id,
            comment_id,
        )

        if comment.user_id != request.user.id:
            raise PermissionDenied(
                "You cannot edit another user's comment."
            )

        text = request.data.get("text")

        if not isinstance(text, str) or not text.strip():
            return Response(
                {"detail": "Comment text is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        comment.text = text.strip()
        comment.save(update_fields=["text"])
        comment_data = CampaignAdCommentSerializer(
            comment,
            context={
                "request": request,
                "campaign_id": campaign_id,
            },
        ).data

        comments_count = CampaignAdComment.objects.filter(
            campaign_id=campaign_id,
            is_deleted=False,
        ).count()
        
        broadcast_campaign_ad_comment(
            event_type="comment_updated",
            campaign_id=campaign_id,
            comment=comment_data,
            comments_count=comments_count,
        )

        return Response({
            "success": True,
            "comment": CampaignAdCommentSerializer(
                comment,
                context={
                    "request": request,
                    "campaign_id": campaign_id,
                },
            ).data,
        })

    # ------------------------------------------------------
    # DELETE COMMENT
    # DELETE /<campaign_id>/comments/<comment_id>/
    # ------------------------------------------------------

    @action(
        detail=False,
        methods=["delete"],
        url_path=(
            r"(?P<campaign_id>\d+)/comments/"
            r"(?P<comment_id>\d+)"
        ),
    )
    def delete_comment(
        self,
        request,
        campaign_id=None,
        comment_id=None,
    ):
        campaign_id = self.require_campaign_id()

        if isinstance(campaign_id, Response):
            return campaign_id

        comment = self.get_comment_or_404(
            campaign_id,
            comment_id,
        )

        if comment.user_id != request.user.id:
            raise PermissionDenied(
                "You cannot delete another user's comment."
            )

        comment.text = "[deleted]"
        comment.is_deleted = True
        comment.save(
            update_fields=["text", "is_deleted"]
        )
        comment_data = CampaignAdCommentSerializer(
            comment,
            context={
                "request": request,
                "campaign_id": campaign_id,
            },
        ).data
        
        comments_count = CampaignAdComment.objects.filter(
            campaign_id=campaign_id,
            is_deleted=False,
        ).count()
        
        broadcast_campaign_ad_comment(
            event_type="comment_deleted",
            campaign_id=campaign_id,
            comment=comment_data,
            comments_count=comments_count,
        )

        return Response({
            "success": True,
            "status": "deleted",
            "campaign_id": campaign_id,
            "comments_count": CampaignAdComment.objects.filter(
                campaign_id=campaign_id,
                is_deleted=False,
            ).count(),
        })

    # ------------------------------------------------------
    # COMMENT LIKE
    # POST /<campaign_id>/comments/<comment_id>/like/
    # ------------------------------------------------------

    @action(
        detail=False,
        methods=["post"],
        url_path=(
            r"(?P<campaign_id>\d+)/comments/"
            r"(?P<comment_id>\d+)/like"
        ),
    )
    def comment_like(
        self,
        request,
        campaign_id=None,
        comment_id=None,
    ):
        campaign_id = self.require_campaign_id()

        if isinstance(campaign_id, Response):
            return campaign_id

        comment = self.get_comment_or_404(
            campaign_id,
            comment_id,
        )

        user = request.user

        with transaction.atomic():
            existing = (
                CampaignAdCommentLike.objects
                .select_for_update()
                .filter(
                    comment=comment,
                    user=user,
                )
                .first()
            )

            if existing:
                existing.delete()
                is_liked = False

            else:
                try:
                    CampaignAdCommentLike.objects.create(
                        comment=comment,
                        user=user,
                    )
                    is_liked = True

                except IntegrityError:
                    is_liked = CampaignAdCommentLike.objects.filter(
                        comment=comment,
                        user=user,
                    ).exists()

        return Response({
            "is_liked": is_liked,
            "campaign_id": campaign_id,
            "comment_id": comment.id,
            "likes_count": CampaignAdCommentLike.objects.filter(
                comment=comment,
            ).count(),
        })

    # ------------------------------------------------------
    # SHARE
    # POST /<campaign_id>/share/
    # ------------------------------------------------------

    @action(
        detail=False,
        methods=["post"],
        url_path=r"(?P<campaign_id>\d+)/share",
    )
    def share(self, request, campaign_id=None):
        campaign_id = self.require_campaign_id()

        if isinstance(campaign_id, Response):
            return campaign_id

        platform = request.data.get(
            "platform",
            "copy_link",
        )

        if platform not in ALLOWED_CAMPAIGN_SHARE_PLATFORMS:
            return Response(
                {"detail": "Invalid sharing platform."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        community_id = request.data.get("community_id")
        share_text = request.data.get("share_text", "")

        if not isinstance(share_text, str):
            return Response(
                {"detail": "share_text must be a string."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        community = None
        share_status = "approved"

        if platform == "community" or community_id:
            if not community_id:
                return Response(
                    {
                        "detail": (
                            "community_id is required "
                            "for a community share."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            community = get_object_or_404(
                Community,
                pk=community_id,
            )

            is_member = CommunityMembership.objects.filter(
                community=community,
                user=request.user,
            ).exists()

            if not is_member:
                raise PermissionDenied(
                    "You must be a member of this community."
                )

            if getattr(community, "require_post_approval", False):
                share_status = "pending"

        existing = CampaignAdShare.objects.filter(
            campaign_id=campaign_id,
            user=request.user,
            community=community,
            platform=platform,
            is_deleted=False,
        ).first()

        if existing:
            return Response({
                "shared": False,
                "campaign_id": campaign_id,
                "share_id": existing.id,
                "status": existing.status,
                "shares_count": CampaignAdShare.objects.filter(
                    campaign_id=campaign_id,
                    is_deleted=False,
                    status="approved",
                ).count(),
            })

        share = CampaignAdShare.objects.create(
            campaign_id=campaign_id,
            user=request.user,
            community=community,
            platform=platform,
            status=share_status,
            share_text=share_text.strip() or None,
        )

        return Response(
            {
                "shared": True,
                "campaign_id": campaign_id,
                "share": CampaignAdShareSerializer(share).data,
                "status": share.status,
                "shares_count": CampaignAdShare.objects.filter(
                    campaign_id=campaign_id,
                    is_deleted=False,
                    status="approved",
                ).count(),
            },
            status=status.HTTP_201_CREATED,
        )

    # ------------------------------------------------------
    # VIEWING SESSION
    # POST /<campaign_id>/view/
    #
    # This does not register an ad impression with Superior Ads.
    # ------------------------------------------------------

    @action(
        detail=False,
        methods=["post"],
        url_path=r"(?P<campaign_id>\d+)/view",
    )
    def view(self, request, campaign_id=None):
        campaign_id = self.require_campaign_id()

        if isinstance(campaign_id, Response):
            return campaign_id

        try:
            watch_time = max(
                0.0,
                float(request.data.get("watch_time") or 0),
            )
        except (TypeError, ValueError):
            watch_time = 0.0

        def parse_bool(value):
            if isinstance(value, bool):
                return value

            if isinstance(value, str):
                return value.strip().lower() in {
                    "true",
                    "1",
                    "yes",
                    "on",
                }

            return value == 1

        completed = parse_bool(
            request.data.get("completed", False)
        )
        skipped = parse_bool(
            request.data.get("skipped", False)
        )

        now = timezone.now()
        recent_limit = now - timedelta(minutes=30)

        with transaction.atomic():
            existing = (
                CampaignAdView.objects
                .select_for_update()
                .filter(
                    campaign_id=campaign_id,
                    user=request.user,
                    last_viewed_at__gte=recent_limit,
                )
                .order_by("-last_viewed_at")
                .first()
            )

            is_new_view = existing is None

            qualified = (
                not skipped
                and watch_time >= (
                    CAMPAIGN_AD_MIN_QUALIFIED_WATCH_TIME
                )
            )

            if is_new_view:
                view_record = CampaignAdView.objects.create(
                    campaign_id=campaign_id,
                    user=request.user,
                    watch_time=watch_time,
                    completed=completed,
                    skipped=skipped,
                    replay_count=0,
                    qualified=qualified,
                    last_viewed_at=now,
                )

            else:
                view_record = existing

                view_record.watch_time = max(
                    view_record.watch_time,
                    watch_time,
                )

                view_record.completed = (
                    view_record.completed or completed
                )

                view_record.skipped = (
                    view_record.skipped or skipped
                )

                view_record.qualified = (
                    view_record.qualified or qualified
                )

                view_record.last_viewed_at = now

                view_record.save(
                    update_fields=[
                        "watch_time",
                        "completed",
                        "skipped",
                        "qualified",
                        "last_viewed_at",
                    ]
                )

        return Response({
            "status": "view recorded",
            "campaign_id": campaign_id,
            "view_id": view_record.id,
            "is_new_view": is_new_view,
            "qualified": view_record.qualified,
            "watch_time": view_record.watch_time,
        })

    # ------------------------------------------------------
    # BOOKMARK
    # POST /<campaign_id>/bookmark/
    # ------------------------------------------------------
    
    @action(
        detail=False,
        methods=["post"],
        url_path=r"(?P<campaign_id>\d+)/bookmark",
    )
    def bookmark(self, request, campaign_id=None):
        campaign_id = self.require_campaign_id()
    
        if isinstance(campaign_id, Response):
            return campaign_id
    
        snapshot = request.data.get("snapshot", {})
    
        if not isinstance(snapshot, dict):
            return Response(
                {"detail": "snapshot must be an object."},
                status=status.HTTP_400_BAD_REQUEST,
            )
    
        # Do not allow a client to save an arbitrary campaign ID
        # inside a snapshot that disagrees with the URL.
        snapshot = dict(snapshot)
        snapshot["campaign_id"] = campaign_id
        snapshot["publisher"] = "tribe"
    
        # Do not retain transient tracking data in the snapshot.
        tracking = snapshot.get("tracking")
    
        if isinstance(tracking, dict):
            tracking = dict(tracking)
            tracking.pop("impression_event_id", None)
            tracking.pop("impression_url", None)
            tracking.pop("click_url", None)
            snapshot["tracking"] = tracking
    
        user = request.user
    
        with transaction.atomic():
            existing = (
                CampaignAdBookmark.objects
                .select_for_update()
                .filter(
                    campaign_id=campaign_id,
                    user=user,
                )
                .first()
            )
    
            if existing:
                existing.delete()
                bookmarked = False
                bookmark_id = None
    
            else:
                try:
                    bookmark = CampaignAdBookmark.objects.create(
                        campaign_id=campaign_id,
                        user=user,
                        snapshot=snapshot,
                    )
    
                    bookmarked = True
                    bookmark_id = bookmark.id
    
                except IntegrityError:
                    bookmark = (
                        CampaignAdBookmark.objects
                        .filter(
                            campaign_id=campaign_id,
                            user=user,
                        )
                        .first()
                    )
    
                    bookmarked = bookmark is not None
                    bookmark_id = (
                        bookmark.id if bookmark else None
                    )
    
        return Response({
            "bookmarked": bookmarked,
            "campaign_id": campaign_id,
            "bookmark_id": bookmark_id,
            "bookmarks_count": (
                CampaignAdBookmark.objects
                .filter(campaign_id=campaign_id)
                .count()
            ),
        })

    # ------------------------------------------------------
    # ENGAGEMENT STATS
    # GET /<campaign_id>/stats/
    # ------------------------------------------------------

    @action(
        detail=False,
        methods=["get"],
        url_path=r"(?P<campaign_id>\d+)/stats",
    )
    def stats(self, request, campaign_id=None):
        campaign_id = self.require_campaign_id()

        if isinstance(campaign_id, Response):
            return campaign_id

        counts = self.get_engagement_counts(campaign_id)

        return Response({
            "campaign_id": campaign_id,
            **counts,
            "is_liked": CampaignAdLike.objects.filter(
                campaign_id=campaign_id,
                user=request.user,
            ).exists(),
            "is_bookmarked": CampaignAdBookmark.objects.filter(
                campaign_id=campaign_id,
                user=request.user,
            ).exists(),
        })