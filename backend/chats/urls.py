from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import (
    ChatViewSet,
    MessageViewSet,
    chat_detail,
    mark_seen,
    mark_community_seen,
    mark_delivered,
    mark_all_delivered,
    react_message,
    retrieve_community_chat,
    report_community,
    report,
    unmute_chat,
    community_online_members,
    presence_communities,
    mute_chat,
    CommunityMessagePushView,
    get_or_create_community_chat,
    delete_chats,
    delete_chat,
    PrivateChatPushView,
    unread_message_count,
    CommunityMentionMembersView,
    delete_community_chat,
    delete_community_chats,
    archive_chat,
    archive_community_chat,
    archive_community_chats,
    get_or_create_chat,
    pin_chat,
    pin_community_chat,
    pin_community_message,
    unpin_community_message,
    community_pinned_messages,
    mark_community_delivered,
    VoiceRoomViewSet,
    delete_call,
    CommunityEventViewSet,
    community_timeline,
    private_chat_timeline,
    AnnouncementChannelViewSet,
    AnnouncementPostViewSet,
    block_messages,
    message_before,
    message_after,
    message_window,
    unblock_messages,
    delete_messages,
    hide_messages,
    CommunityMessageViewSet,
    community_message_after,
    community_message_before,
    community_message_window,
    community_detail,
    report_chat,
    calls_expiration_cron,
    create_call,
    accept_call,
    reject_call,
    cancel_call,
    join_call_view,
    call_livekit_token,
    leave_call_view,
    end_group_call_view,
    disconnect_from_call,
    reconnect_to_call,
    update_call_microphone,
    update_call_camera,
    remove_call_participant,
    active_calls,
    call_detail,
    call_history,
    missed_calls,
)

router = DefaultRouter()
router.register(r"", ChatViewSet, basename="chats")

router.register(
    r"voice-rooms",
    VoiceRoomViewSet,
    basename="voice-rooms"
)

router.register(
    r"events",
    CommunityEventViewSet,
    basename="events"
)

router.register(
    r"announcement-channels",
    AnnouncementChannelViewSet,
    basename="announcement-channels"
)

router.register(
    r"announcement-posts",
    AnnouncementPostViewSet,
    basename="announcement-posts"
)

urlpatterns = [
    # PRIVATE CHAT
    path("chats/<int:chat_id>/messages/", MessageViewSet.as_view({
        "get": "list",
        "post": "create"
    })),
    path(
        "<int:chat_id>/messages/before/",
        message_before,
    ),
    path(
        "<int:chat_id>/messages/after/",
        message_after,
    ),
    path(
        "<int:chat_id>/messages/window/",
        message_window,
    ),
    path("<int:chat_id>/detail/", chat_detail),
    path(
        "message-block/<int:user_id>/",
        block_messages
    ),
    
    path(
        "message-unblock/<int:user_id>/",
        unblock_messages
    ),
    path(
        "hide/",
        hide_messages
    ),
    path(
        "delete/",
        delete_messages
    ),
    path(
        "<int:chat_id>/mute/",
        mute_chat
    ),
    path(
        "<int:chat_id>/unmute/",
        unmute_chat
    ),
    path(
        "<int:chat_id>/delete-chat/",
        delete_chat
    ),
    path(
        "delete-chats/",
        delete_chats
    ),
    path(
        "<int:chat_id>/pin/",
        pin_chat
    ),
    path(
        "<int:chat_id>/archive/",
        archive_chat
    ),
    path(
        "private-chat-push/",
        PrivateChatPushView.as_view(),
        name="private-chat-push",
    ),
    path(
        "<int:chat_id>/timeline/",
        private_chat_timeline,
        name="private-chat-timeline",
    ),

    path(
        "communities/<int:community_id>/timeline/",
        community_timeline,
        name="community-timeline",
    ),
  
    # COMMUNITY CHAT
    path("chats/<int:community_id>/community-messages/", CommunityMessageViewSet.as_view({
        "get": "list",
        "post": "create"
    })),
    path(
        "<int:community_id>/mention-members/",
        CommunityMentionMembersView.as_view(),
        name="community-mention-members",
    ),
    path(
        "<int:community_id>/community-messages/before/",
        community_message_before,
    ),
    path(
        "<int:community_id>/community-messages/after/",
        community_message_after,
    ),
    path(
        "<int:community_id>/community-messages/window/",
        community_message_window,
    ),
    path("communities/<int:community_id>/community-detail/", community_detail),
    path(
        "<int:chat_id>/community-chat-delete/",
        delete_community_chat
    ),
    path(
        "communities/<int:community_id>/online-members/",
        community_online_members,
        name="community-online-members",
    ),
    path(
        "presence-communities/",
        presence_communities,
        name="presence-communities",
    ),
    path(
        "community-chats-delete/",
        delete_community_chats
    ),
    path(
        "<int:chat_id>/community-achive/",
        archive_community_chat
    ),
    path(
        "community-archive-all/",
        archive_community_chats
    ),
    path(
        "<int:chat_id>/community-pin/",
        pin_community_chat
    ),
    path(
        "<int:message_id>/community-message-unpin/",
        unpin_community_message
    ),
    path(
        "<int:message_id>/community-message-pin/",
        pin_community_message
    ),
    path(
        "communities/<int:community_id>/pinned-messages/",
        community_pinned_messages
    ),
    path(
        "messages/<int:message_id>/community-push/",
        CommunityMessagePushView.as_view(),
        name="community-message-push",
    ),
    path(
        "communities/<int:pk>/report/",
        report_community,
        name="report-community",
    ),
  
    # BASE ROUTES
    path("mark-seen/", mark_seen),
    path("mark-community-seen/", mark_community_seen),
    path(
        "unread-count/",
        unread_message_count,
        name="unread-message-count",
    ),
    path("mark-delivered/", mark_delivered),
    path("mark-all-delivered/", mark_all_delivered),
    path(
      "communities/mark-community-delivered/",
      mark_community_delivered,
    ),
    path("messages/<int:message_id>/react/", react_message),
    path("get-or-create/", get_or_create_chat),
    path("community/get-or-create/", get_or_create_community_chat),
    path("<int:chat_id>/retrieve-community-chat/", retrieve_community_chat),
    path("messages/<int:pk>/report/", report, name="report-message"),
    path(
        "<int:pk>/report/",
        report_chat,
        name="report-chat",
    ),

    path(
        "cron/expire-overdue-calls/",
        calls_expiration_cron,
        name="calls-expiration-cron",
    ),

    # =====================================================
    # CALLS
    # =====================================================

    path(
        "calls/create/",
        create_call,
        name="create-call",
    ),

    path(
        "calls/active/",
        active_calls,
        name="active-calls",
    ),

    path(
        "calls/history/",
        call_history,
        name="call-history",
    ),

    path(
        "calls/missed/",
        missed_calls,
        name="missed-calls",
    ),

    path(
        "calls/<int:call_id>/",
        call_detail,
        name="call-detail",
    ),

    path(
        "calls/<int:call_id>/accept/",
        accept_call,
        name="accept-call",
    ),

    path(
        "calls/<int:call_id>/reject/",
        reject_call,
        name="reject-call",
    ),

    path(
        "calls/<int:call_id>/cancel/",
        cancel_call,
        name="cancel-call",
    ),

    path(
        "calls/<int:call_id>/join/",
        join_call_view,
        name="join-call",
    ),

    path(
        "calls/<int:call_id>/leave/",
        leave_call_view,
        name="leave-call",
    ),

    path(
        "calls/<int:call_id>/end-group/",
        end_group_call_view,
        name="end-group-call",
    ),

    path(
        "calls/<int:call_id>/token/",
        call_livekit_token,
        name="call-livekit-token",
    ),

    path(
        "calls/<int:call_id>/disconnect/",
        disconnect_from_call,
        name="disconnect-from-call",
    ),

    path(
        "calls/<int:call_id>/reconnect/",
        reconnect_to_call,
        name="reconnect-to-call",
    ),

    path(
        "calls/<int:call_id>/microphone/",
        update_call_microphone,
        name="update-call-microphone",
    ),

    path(
        "calls/<int:call_id>/camera/",
        update_call_camera,
        name="update-call-camera",
    ),

    path(
        "calls/<int:call_id>/remove-participant/",
        remove_call_participant,
        name="remove-call-participant",
    ),

    path(
        "calls/<int:call_id>/delete/",
        delete_call,
        name="delete-call",
    ),

    path("", include(router.urls)),
]