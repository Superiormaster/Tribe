from django.urls import path
from rest_framework.routers import DefaultRouter
from .views import (
    RegisterView,
    change_password,
    VerifyEmailView,
    ForgotPasswordView,
    ResetPasswordView,
    profile_view,
    profile_posts,
    ProfileView,
    connected_users,
    connect_user,
    heartbeat,
    PrivacySettingsView,
    MyReputationView,
    block_user,
    create_boost_handoff,
    exchange_boost_handoff,
    refresh_boost_handoff,
    unblock_user,
    my_boost_posts,
    boost_session_posts,
    blocked_users_list,
    mute_user,
    muted_users_list,
    unmute_user,
    report_user,
    remove_connection,
    cancel_connection,
    PublicProfileView,
    discover_join,
    discover_communities,
    discover_people,
    ProtectedView,
    GoogleLoginView,
    RefreshView,
    StarViewSet,
    get_starred_users,
    decline_connection,
    accept_connection,
    pending_requests,
    sent_requests,
    complete_onboarding,
    discover_connect,
    tribe_communities,
    socket_auth,
    onboarding_status,
    ping,
    set_online,
    set_offline,
    get_presence,
    presence_receivers,
    RevokeSessionView,
    DeviceListView,
    save_fcm_token,

    # Multi-account
    NormalLoginView,
    MultiAccountLogoutView,
    DeleteAccountView,
    ExternalDeleteAccountRequestView,
    ConfirmAccountDeletionView,
)

router = DefaultRouter()
router.register(r'star', StarViewSet, basename='star')

urlpatterns = [
    # -----------------------------
    # AUTH (MULTI ACCOUNT)
    # -----------------------------
    path("login/", NormalLoginView.as_view(), name="login"),
    path("logout/", MultiAccountLogoutView.as_view(), name="logout"),
    path(
        "me/delete-account/",
        DeleteAccountView.as_view(),
        name="delete-account",
    ),
    path(
        "external/delete-account/request/",
        ExternalDeleteAccountRequestView.as_view(),
        name="external-delete-account-request",
    ),
    path(
        "confirm-account-deletion/",
        ConfirmAccountDeletionView.as_view(),
        name="confirm-account-deletion",
    ),
    path("change-password/", change_password, name="change-password"),
    path("socket-auth/", socket_auth),

    # -----------------------------
    # GOOGLE LOGIN
    # -----------------------------
    path("google-login/", GoogleLoginView.as_view(), name="google-login"),
    path("refresh/", RefreshView.as_view(), name="refresh"),
    path("revoke/", RevokeSessionView.as_view(), name="revoke"),
    path("device/", DeviceListView.as_view(), name="device"),

    # -----------------------------
    # REGISTER & EMAIL
    # -----------------------------
    path("register/", RegisterView.as_view(), name="register"),
    path("verify-email/", VerifyEmailView.as_view(), name="verify_email"),

    # -----------------------------
    # PASSWORD RESET
    # -----------------------------
    path("forgot-password/", ForgotPasswordView.as_view(), name="forgot_password"),
    path("reset-password/", ResetPasswordView.as_view(), name="reset_password"),

    # -----------------------------
    # PROFILE
    # -----------------------------
    path("me/", ProfileView.as_view(), name="current-user-profile"),
    path("profile/<str:username>/", profile_view),
    path("profile/<str:username>/posts/", profile_posts),
    path(
        "me/boost-posts/",
        my_boost_posts,
        name="my-boost-posts",
    ),
    path(
        "boost-handoff/",
        create_boost_handoff,
        name="create-boost-handoff",
    ),
    path(
        "boost-handoff/exchange/",
        exchange_boost_handoff,
        name="exchange-boost-handoff",
    ),
    path(
        "boost-session/posts/",
        boost_session_posts,
        name="boost-session-posts",
    ),
    path(
        "boost-handoff/refresh/",
        refresh_boost_handoff,
        name="refresh-boost-handoff",
    ),
    path("discover-join/", discover_join),
    path(
        "discover-communities/",
        discover_communities,
    ),
    path(
        "tribes/<int:tribe_id>/communities/",
        tribe_communities,
    ),
    path(
        "users/<str:username>/report/",
        report_user,
        name="report-user"
    ),
    path("privacy-settings/", PrivacySettingsView.as_view(), name="privacy-settings"),
    path("fcm-token/", save_fcm_token),

    # -----------------------------
    # PRESENCE (ONLINE / LAST SEEN)
    # -----------------------------
    path("ping/", ping),
    path("presence/online/", set_online),
    path("presence/offline/", set_offline),
    path("presence/<int:user_id>/", get_presence),
    path("presence/heartbeat/", heartbeat),
    path(
        "presence-receivers/",
        presence_receivers,
    ),

    # -----------------------------
    # DISCOVERY & DEBUG
    # -----------------------------
    path("pending-requests/", pending_requests),
    path("sent-requests/", sent_requests),
    path("accept/<int:user_id>/", accept_connection),
    path("decline/<int:user_id>/", decline_connection),
    path("connect/<int:user_id>/", connect_user),
    path("remove/<int:user_id>/", remove_connection),
    path("cancel/<int:user_id>/", cancel_connection),
    path("connected/", connected_users),
    path("discover-people/", discover_people),
    path("complete-onboarding/", complete_onboarding),
    path('onboarding-status/', onboarding_status),
    path('discover-connect/', discover_connect),
    path(
        "reputation/me/",
        MyReputationView.as_view(),
        name="my-reputation",
    ),
    path("starred/", get_starred_users),

    # -----------------------------
    # MUTED & BLOCKED USERS
    # -----------------------------
    path("block/<int:user_id>/", block_user),
    path("unblock/<int:user_id>/", unblock_user),
    path("blocks/", blocked_users_list),

    path("mute/<int:user_id>/", mute_user),
    path("unmute/<int:user_id>/", unmute_user),
    path("mutes/", muted_users_list),

    # -----------------------------
    # PROTECTED
    # -----------------------------
    path("protected/", ProtectedView.as_view(), name="protected"),
]

# Add DRF router URLs
urlpatterns += router.urls

urlpatterns += [
    path("<str:username>/", PublicProfileView.as_view()),
]