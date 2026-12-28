from rest_framework import generics, status, permissions, viewsets, serializers
from rest_framework.decorators import api_view, permission_classes, action
from rest_framework.response import Response
from django.utils.text import slugify
from django.shortcuts import redirect
from django.urls import reverse
from rest_framework.exceptions import PermissionDenied
from django.db.models import Q
from django.http import JsonResponse
from django.utils.encoding import force_bytes
from django.utils.http import (
    urlsafe_base64_encode,
    urlsafe_base64_decode,
)
from rest_framework.parsers import JSONParser, FormParser, MultiPartParser
from django.core.exceptions import ValidationError as DjangoValidationError
from .utils import get_user_avatar
from django.db import OperationalError, close_old_connections, transaction, IntegrityError, models

from referrals.services.registration import (
    validate_referral_code,
    attribute_new_user,
    process_verified_user_referrals,
)
from django.utils.crypto import get_random_string
from users.services.reputation import ReputationService
from wallets.tribe_coins.models import TribeCoinAccount
from wallets.utils.rewards import TribeRewardService
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.views import APIView
from urllib.parse import quote
from django.core.cache import cache
import logging
import os
import secrets
import time
from django.conf import settings
from itertools import chain
from operator import attrgetter
from notifications.createNotification import create_notification
from notifications.serializers import NotificationSerializer
from django.contrib.auth import get_user_model
from .status import set_user_online, set_user_offline, get_presence_receivers, get_user_status
from rest_framework.exceptions import AuthenticationFailed
from django.contrib.auth.tokens import PasswordResetTokenGenerator
from rest_framework.pagination import PageNumberPagination
from rest_framework.authtoken.models import Token
from django.contrib.auth.models import User
from django.utils import timezone
from datetime import timedelta
import json, uuid
import hashlib
from hashlib import sha256
from .ip_address import get_location
from django.contrib.auth import login
from django.contrib.auth import authenticate
from rest_framework_simplejwt.tokens import RefreshToken
import requests
from post.models import Post, Repost, Like, Share
from feedback.models import Report
from post.serializers import PostSerializer
from django.utils.encoding import force_bytes
from django_ratelimit.decorators import ratelimit
from django.utils.decorators import method_decorator
from sib_api_v3_sdk import ApiClient, Configuration
from sib_api_v3_sdk.api import transactional_emails_api
from sib_api_v3_sdk.models import SendSmtpEmail
from users.email_service import *
from .models import Star, ConnectionRequest, UserDevice, SavedLoginDevice, PrivacySettings, BlockedUser, MutedUser, ProfileView as ProfileViewModel, BoostSession, BoostHandoff, AccountDeletionRequest
from .utils import redis_client
from django.db.models import Count, Exists, OuterRef, F
from django.conf import settings
from math import radians, sin, cos, sqrt, atan2

from .serializers import RegisterSerializer, ProfileSerializer, GoogleAuthSerializer, CustomTokenObtainPairSerializer, PublicProfileSerializer, MiniUserSerializer, PrivacySettingsSerializer, MutedUserSerializer, BlockedUserSerializer, ChangePasswordSerializer
from notifications.models import (
    DevicePushToken,
)
from communities.models import Tribe, CommunityMembership, Community, CommunityJoinRequest, CommunityBan
from communities.serializers import TribeDetailSerializer

User = get_user_model()
logger = logging.getLogger(__name__)

def get_safe_internal_next(value):
    """
    Accept only safe internal frontend paths.
    Prevent external and protocol-relative redirects.
    """
    if not isinstance(value, str):
        return ""

    value = value.strip()

    if (
        not value.startswith("/")
        or value.startswith("//")
        or "\\" in value
        or any(ord(char) < 32 for char in value)
    ):
        return ""

    return value

class ConnectedUsersPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 50

def get_block_filters(user):
    muted_ids = user.muted_users.values_list(
        "muted_user_id",
        flat=True
    )

    blocked_ids = user.blocked_users.values_list(
        "blocked_user_id",
        flat=True
    )

    blocked_me_ids = BlockedUser.objects.filter(
        blocked_user=user
    ).values_list(
        "user_id",
        flat=True
    )

    return muted_ids, blocked_ids, blocked_me_ids

def distance(lat1, lon1, lat2, lon2):
    R = 6371  # km

    dlat = radians(lat2 - lat1)
    dlon = radians(lon2 - lon1)

    a = sin(dlat/2)**2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(dlon/2)**2
    c = 2 * atan2(sqrt(a), sqrt(1 - a))

    return R * c

def issue_tokens(user, response=None):
    refresh = RefreshToken.for_user(user)

    access_token = str(refresh.access_token)
    refresh_token = str(refresh)

    return {
        "access": access_token,
         "refresh": refresh_token,
        "user": {
            "id": user.id,
            "email": user.email,
            "username": user.username,
            "onboarding_step": user.onboarding_step,
        }
    }

def get_client_ip(request):
    x_forwarded_for = request.META.get("HTTP_X_FORWARDED_FOR")

    if x_forwarded_for:
        ip = x_forwarded_for.split(",")[0].strip()
    else:
        ip = request.META.get("REMOTE_ADDR")

    print("X_FORWARDED_FOR:", request.META.get("HTTP_X_FORWARDED_FOR"))
    print("REMOTE_ADDR:", request.META.get("REMOTE_ADDR"))
    return ip

def update_user_location(request, user):
    ip = get_client_ip(request)

    user.last_login_ip = ip

    lat, lon, city, country = get_location(ip)

    if lat is not None and lon is not None:
        user.latitude = lat
        user.longitude = lon
        user.save(
            update_fields=[
                "latitude",
                "longitude",
                "last_login_ip",
            ]
        )

    location = "Unknown"

    if city and country:
        location = f"{city}, {country}"
    elif country:
        location = country

    return ip, location

def can_view_profile(viewer, profile_user):

    settings, _ = PrivacySettings.objects.get_or_create(
        user=profile_user
    )

    if viewer == profile_user:
        return True

    if settings.profile_visibility == "public":
        return True

    if settings.profile_visibility == "members":
        return viewer.is_authenticated

    if settings.profile_visibility == "private":
        return ConnectionRequest.objects.filter(
            from_user=viewer,
            to_user=profile_user,
            status="accepted"
        ).exists()

    return False

def enforce_profile_visibility(viewer, profile_user):
    if not can_view_profile(viewer, profile_user):
        return Response(
            {
                "detail": "Profile is private",
                "code": "private_profile"
            },
            status=403
        )
    return None

def create_session(user, request, refresh_token):

    fingerprint = request.headers.get("X-Device-Fingerprint")

    if not fingerprint:
        fingerprint = request.META.get("HTTP_USER_AGENT", "")

    session, created = SavedLoginDevice.objects.update_or_create(
        user=user,
        device_id=fingerprint,
        defaults={
            "session_id": str(uuid.uuid4()),
            "refresh_token_hash": sha256(refresh_token.encode()).hexdigest(),
            "device_fingerprint": fingerprint,
            "ip_address": get_client_ip(request),
            "device_name": request.META.get("HTTP_USER_AGENT", "")[:120],
            "is_active": True,
            "last_used": timezone.now(),
        },
    )

    return session, created

class ProfilePostPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = "page_size"

class GoogleLoginView(generics.GenericAPIView):
    permission_classes = [AllowAny]
    parser_classes = [JSONParser]

    @method_decorator(ratelimit(key='ip', rate='10/m', method='POST', block=True))
    def post(self, request):
        print("1. Request received")
        token = request.data.get("token")

        if not token:
            return Response({"error": "Missing Google token"}, status=400)

        from google.oauth2 import id_token
        from google.auth.transport import requests as google_requests

        try:
            idinfo = id_token.verify_oauth2_token(token, google_requests.Request())
            print("3. Google token verified")
        except Exception as e:
          import traceback
          traceback.print_exc()
          print(e)
          return Response({"error": str(e)}, status=400)

        email = idinfo.get("email")
        if not email:
            return Response({"error": "Login failed"}, status=400)

        if idinfo.get("email_verified") is not True:
            return Response(
                {"error": "Google has not verified this email address."},
                status=400,
            )

        username_base = email.split("@")[0]
        referral_code = request.data.get("referral_code")

        # Check whether this is an existing account.
        existing_user = User.objects.filter(email=email).first()

        # Referral attribution is allowed only for a new account.
        if existing_user is None:
            try:
                referral_code = validate_referral_code(referral_code)
            except DjangoValidationError as exc:
                return Response(
                    {"referral_code": exc.messages},
                    status=400,
                )

        try:
            with transaction.atomic():
                user, created = User.objects.get_or_create(
                    email=email,
                    defaults={
                        "username": (
                            f"{username_base}_{uuid.uuid4().hex[:6]}"
                        ),
                        "email_verified": True,
                    },
                )

                if created and referral_code:
                    attribute_new_user(
                        user=user,
                        referral_code=referral_code,
                    )

        except DjangoValidationError as exc:
            return Response(
                {"referral_code": exc.messages},
                status=400,
            )

        if created and referral_code:
            process_verified_user_referrals(user)

        ip, location = update_user_location(request, user)
        print("5. Location updated")
        response = Response()

        data = issue_tokens(user)
        print("6. JWT created")
        
        # 🔥 CREATE SESSION HERE
        session, is_new_device = create_session(user, request, data["refresh"])
        print("7. Session created")

        if is_new_device:
          send_login_alert_email(
            email=user.email,
            device=request.META.get("HTTP_USER_AGENT", "Unknown Device"),
            location=location,
            ip_address=ip,
            login_time=timezone.localtime().strftime("%d %b %Y %I:%M %p"),
            reset_password_link=f"{settings.FRONTEND_URL}/auth/forgot-password",
          )
          print("8. Sending login alert")
        
        response.data = data
        return response

# -----------------------------
# NORMAL LOGIN
# -----------------------------
class NormalLoginView(generics.GenericAPIView):
    permission_classes = [AllowAny]
    parser_classes = [JSONParser]
    authentication_classes = []

    @method_decorator(ratelimit(key='ip', rate='10/m', method='POST', block=True))
    def post(self, request):
        email = request.data.get("email")
        password = request.data.get("password")

        user = authenticate(request, email=email, password=password)

        if not user:
            return Response(
                {"error": "Invalid credentials"},
                status=401
            )

        ip, location = update_user_location(request, user)

        data = issue_tokens(user)

        # Create session
        session, is_new_device = create_session(
            user,
            request,
            data["refresh"]
        )

        # Send new-device login alert without interrupting login
        if is_new_device:
            try:
                send_login_alert_email(
                    email=user.email,
                    device=request.META.get(
                        "HTTP_USER_AGENT",
                        "Unknown Device"
                    ),
                    location=location,
                    ip_address=ip,
                    login_time=timezone.localtime().strftime(
                        "%d %b %Y %I:%M %p"
                    ),
                    reset_password_link=(
                        f"{settings.FRONTEND_URL}/auth/forgot-password"
                    ),
                )

            except Exception:
                logger.exception(
                    "Failed to send login alert for user_id=%s",
                    user.pk
                )

        return Response(data, status=200)

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def change_password(request):
    serializer = ChangePasswordSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    user = request.user
    old_password = serializer.validated_data["old_password"]
    new_password = serializer.validated_data["new_password"]

    # check old password
    if not user.check_password(old_password):
        return Response(
            {"error": "Old password is incorrect"},
            status=400
        )

    user.set_password(new_password)
    user.save()
  
    reset_link = f"{settings.FRONTEND_URL}/auth/forgot-password"

    send_password_changed_email(
      email=user.email,
      reset_password_link=reset_link,
    )

    return Response({"message": "Password changed successfully"})

class RefreshView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        refresh_token = request.data.get("refresh")

        if not refresh_token:
            return Response({"error": "Missing refresh"}, status=401)

        try:
            refresh = RefreshToken(refresh_token)

            user_id = refresh["user_id"]
            user = User.objects.get(id=user_id)

            new_refresh = RefreshToken.for_user(user)

            return Response({
                "access": str(new_refresh.access_token),
                "refresh": str(new_refresh)
            })

        except Exception:
            return Response({"error": "Invalid refresh"}, status=401)

# -----------------------------
# NORMAL REGISTRATION
# -----------------------------

@method_decorator(
    ratelimit(key="ip", rate="5/m", method="POST", block=True),
    name="dispatch",
)
class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request, *args, **kwargs):
        # Optional referral code.
        referral_code = request.data.get("referral_code")

        # Preserve only a safe internal destination.
        next_url = get_safe_internal_next(
            request.data.get("next", "")
        )

        # Validate referral code.
        try:
            referral_code = validate_referral_code(referral_code)
        except DjangoValidationError as exc:
            return Response(
                {"referral_code": exc.messages},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Remove custom fields before serializer validation.
        registration_data = request.data.copy()
        registration_data.pop("referral_code", None)
        registration_data.pop("next", None)

        serializer = self.get_serializer(data=registration_data)

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            with transaction.atomic():
                user = serializer.save()

                if referral_code:
                    attribute_new_user(
                        user=user,
                        referral_code=referral_code,
                    )

        except DjangoValidationError as exc:
            return Response(
                {"referral_code": exc.messages},
                status=status.HTTP_400_BAD_REQUEST,
            )

        verification_url = (
            f"{settings.FRONTEND_URL}/auth/verify-email"
            f"?code={user.verification_code}"
            f"&email={quote(user.email)}"
        )

        if next_url:
            verification_url += f"&next={quote(next_url, safe='/')}"

        send_verification_email(
            email=user.email,
            verification_link=verification_url,
        )

        return Response(
            {
                "message": "Check your email to verify your account."
            },
            status=status.HTTP_201_CREATED,
        )


# -----------------------------
# EMAIL VERIFICATION
# -----------------------------
class VerifyEmailView(generics.GenericAPIView):
    permission_classes = [AllowAny]

    def get(self, request):
        code = request.query_params.get("code")

        if not code:
            return Response(
                {"error": "Invalid verification link"},
                status=400
            )

        try:
            user = User.objects.get(
                verification_code=code
            )

            user.email_verified = True
            user.verification_code = ""
            user.save()

            process_verified_user_referrals(user)
            send_welcome_email(user.email)

            data = issue_tokens(user)

            return Response(data)

        except User.DoesNotExist:
            return Response(
                {"error": "Verification link has expired."},
                status=400
            )


# -----------------------------
# FORGOT PASSWORD
# -----------------------------
class ForgotPasswordView(generics.GenericAPIView):
    permission_classes = [AllowAny]

    @method_decorator(ratelimit(key='ip', rate='3/m', method='POST', block=True))
    def post(self, request):
        email = request.data.get("email")
        if not email:
            return Response({"error": "Email is required"}, status=400)

        try:
            user = User.objects.get(email=email)
            token = PasswordResetTokenGenerator().make_token(user)
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            reset_url = f"{settings.FRONTEND_URL}/auth/reset-password?uid={uid}&token={token}"
            send_reset_email(
              email=user.email,
              reset_link=reset_url,
            )
        except User.DoesNotExist:
            pass

        return Response({"message": "If this email is registered, a reset link has been sent."})


# -----------------------------
# RESET PASSWORD
# -----------------------------
class ResetPasswordView(generics.GenericAPIView):
    permission_classes = [AllowAny]

    def post(self, request):
        uidb64 = request.data.get("uid")
        token = request.data.get("token")
        password = request.data.get("password")

        if not uidb64 or not token or not password:
            return Response({"error": "Missing parameters"}, status=400)

        try:
            uid = urlsafe_base64_decode(uidb64).decode()
            user = User.objects.get(pk=uid)
        except Exception:
            return Response({"error": "Invalid link"}, status=400)

        if not PasswordResetTokenGenerator().check_token(user, token):
            return Response({"error": "Token expired or invalid"}, status=400)

        user.set_password(password)
        user.save()
        reset_link = f"{settings.FRONTEND_URL}/auth/forgot-password"

        send_password_changed_email(
          email=user.email,
          reset_password_link=reset_link,
        )
        return Response({"message": "Password reset successfully"})

# -----------------------------
# MULTI-ACCOUNT LOGOUT
# -----------------------------
class MultiAccountLogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        SavedLoginDevice.objects.filter(
            user=request.user
        ).update(is_active=False)

        res = Response({"success": True})
        res.delete_cookie("access")
        res.delete_cookie("refresh", path="/api/")

        return res

# -----------------------------------------
# EXTERNAL ACCOUNT DELETION REQUEST
# SUPERIOR MASTER WEBSITE
# -----------------------------------------

class ExternalDeleteAccountRequestView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):

        expected_token = getattr(
            settings,
            "SUPERIOR_ACCOUNT_DELETION_SERVICE_TOKEN",
            "",
        ).strip()

        supplied_token = request.headers.get(
            "X-Tribe-Service-Token",
            "",
        ).strip()

        # Authenticate Superior Master's backend.
        if (
            not expected_token
            or not supplied_token
            or not secrets.compare_digest(
                supplied_token,
                expected_token,
            )
        ):
            return Response(
                {
                    "success": False,
                    "message": "Service authentication failed.",
                },
                status=status.HTTP_401_UNAUTHORIZED,
            )

        email = str(
            request.data.get("email", "")
        ).strip().lower()

        username = str(
            request.data.get("username", "")
        ).strip()

        full_name = str(
            request.data.get("full_name", "")
        ).strip()

        if not email or len(email) > 254:
            return Response(
                {
                    "success": False,
                    "message": "Please provide a valid account email.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not username and not full_name:
            return Response(
                {
                    "success": False,
                    "message": (
                        "Provide your Tribe username or "
                        "your full name together with your email."
                    ),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if len(username) > 150 or len(full_name) > 120:
            return Response(
                {
                    "success": False,
                    "message": "The supplied account details are invalid.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:

            account_query = User.objects.filter(
                email__iexact=email,
                is_deactivated=False,
                is_active=True,
            ).exclude(
                role__in=["admin", "superadmin"],
            )

            if username:
                account_query = account_query.filter(
                    username__iexact=username,
                )

            if full_name:
                account_query = account_query.filter(
                    full_name__iexact=full_name,
                )

            user = account_query.first()
            print("User foind", user)

            if user:

                deletion_request = None

                try:
                    # Generate a new one-time verification token.
                    deletion_request, raw_token = (
                        AccountDeletionRequest.create_for_user(
                            user=user,
                            lifetime_hours=24,
                        )
                    )

                    uid = urlsafe_base64_encode(
                        force_bytes(user.pk)
                    )

                    verification_link = (
                        f"{settings.FRONTEND_URL}"
                        f"/auth/delete-account"
                        f"?uid={uid}&token={raw_token}"
                    )

                    # Send verification email to the registered address.
                    send_account_deletion_email(
                        email=user.email,
                        verification_link=verification_link,
                    )

                    logger.info(
                        "Account deletion verification email "
                        "processed for user ID: %s",
                        user.pk,
                    )

                except Exception:

                    # Do not leave an unusable active token.
                    if deletion_request:
                        deletion_request.revoked_at = timezone.now()
                        deletion_request.save(
                            update_fields=["revoked_at"]
                        )

                    logger.exception(
                        "Account deletion verification email failed."
                    )

                finally:
                    # Do not retain the raw token in application variables.
                    raw_token = None

            # Same response whether an eligible account exists or not.
            return Response(
                {
                    "success": True,
                    "message": (
                        "Your Tribe account deletion request "
                        "has been received. If the supplied "
                        "details match an eligible account, "
                        "deletion instructions will be sent "
                        "to its registered email address."
                    ),
                },
                status=status.HTTP_202_ACCEPTED,
            )

        except Exception:

            logger.exception(
                "External account deletion request failed."
            )

            return Response(
                {
                    "success": False,
                    "message": (
                        "We could not process your request "
                        "right now. Please try again later."
                    ),
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

# -----------------------------------------
# CONFIRM EXTERNAL ACCOUNT DELETION
# -----------------------------------------

class ConfirmAccountDeletionView(APIView):

    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):

        uidb64 = request.data.get("uid")
        raw_token = request.data.get("token")

        if not uidb64 or not raw_token:
            return Response(
                {
                    "success": False,
                    "message": "Invalid or incomplete deletion link.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            uid = urlsafe_base64_decode(
                uidb64
            ).decode("utf-8")

        except Exception:
            return Response(
                {
                    "success": False,
                    "message": "Invalid deletion link.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        token_hash = AccountDeletionRequest.hash_token(
            raw_token
        )

        try:

            with transaction.atomic():

                # Lock the matching request to prevent
                # simultaneous confirmation attempts.
                deletion_request = (
                    AccountDeletionRequest.objects
                    .select_for_update()
                    .select_related("user")
                    .filter(
                        user_id=uid,
                        token_hash=token_hash,
                    )
                    .first()
                )

                if not deletion_request:
                    return Response(
                        {
                            "success": False,
                            "message": (
                                "This deletion link is invalid "
                                "or has already been used."
                            ),
                        },
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                user = deletion_request.user

                if not deletion_request.is_valid():
                    return Response(
                        {
                            "success": False,
                            "message": (
                                "This deletion link has expired "
                                "or is no longer valid."
                            ),
                        },
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                if user.role in ["admin", "superadmin"]:
                    return Response(
                        {
                            "success": False,
                            "message": (
                                "Administrator accounts cannot "
                                "be deleted through this process."
                            ),
                        },
                        status=status.HTTP_403_FORBIDDEN,
                    )

                # Lock the user record too.
                user = User.objects.select_for_update().get(
                    pk=user.pk
                )

                if not user.is_active or user.is_deactivated:
                    return Response(
                        {
                            "success": False,
                            "message": "This account is no longer active.",
                        },
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                # The user has explicitly confirmed deletion.
                deletion_request.verified_at = timezone.now()

                # Disable all saved login sessions.
                SavedLoginDevice.objects.filter(
                    user=user
                ).update(
                    is_active=False,
                    refresh_token_hash=None,
                )

                # Disable registered devices.
                UserDevice.objects.filter(
                    user=user
                ).update(
                    is_active=False,
                    public_key="",
                )

                # Remove social relationships.
                user.stars.clear()

                # Anonymise personal information.
                user.username = f"deleted_user_{user.pk}"
                user.email = (
                    f"deleted_{user.pk}@deleted.tribe.invalid"
                )

                user.full_name = ""
                user.bio = ""
                user.avatar = ""
                user.cover_photo = ""

                user.country = ""
                user.country_code = ""
                user.city = ""

                user.website = ""
                user.gender = ""
                user.what_do_you_do = ""

                user.date_of_birth = None

                user.latitude = None
                user.longitude = None
                user.last_login_ip = None

                user.fcm_token = None
                user.verification_code = None

                user.verified = False
                user.email_verified = False

                user.is_creator = False
                user.is_deactivated = True
                user.is_active = False

                user.set_unusable_password()

                user.save()

                # Mark the request as completed.
                deletion_request.completed_at = timezone.now()

                deletion_request.save(
                    update_fields=[
                        "verified_at",
                        "completed_at",
                    ]
                )

            logger.info(
                "External account deletion completed. User ID: %s",
                uid,
            )

            return Response(
                {
                    "success": True,
                    "message": (
                        "Your Tribe account has been deleted successfully."
                    ),
                },
                status=status.HTTP_200_OK,
            )

        except Exception:

            logger.exception(
                "External account deletion confirmation failed."
            )

            return Response(
                {
                    "success": False,
                    "message": (
                        "We could not complete your deletion request. "
                        "Please try again."
                    ),
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

# -----------------------------------------
# DELETE ACCOUNT
# -----------------------------------------

class DeleteAccountView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request):
        user = request.user

        if user.role in ["admin", "superadmin"]:
            return Response(
                {
                    "error": "Administrator accounts cannot be deleted through this endpoint."
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        try:
            with transaction.atomic():

                # Disable all saved login sessions.
                SavedLoginDevice.objects.filter(
                    user=user
                ).update(
                    is_active=False,
                    refresh_token_hash=None,
                )

                # Disable registered devices.
                UserDevice.objects.filter(
                    user=user
                ).update(
                    is_active=False,
                    public_key="",
                )

                # Remove social relationships.
                user.stars.clear()

                # Anonymise the account while preserving
                # financial and other records that may
                # require retention.

                user.username = f"deleted_user_{user.pk}"
                user.email = f"deleted_{user.pk}@deleted.tribe.invalid"

                user.full_name = ""
                user.bio = ""
                user.avatar = ""
                user.cover_photo = ""

                user.country = ""
                user.country_code = ""
                user.city = ""

                user.website = ""
                user.gender = ""
                user.what_do_you_do = ""

                user.date_of_birth = None

                user.latitude = None
                user.longitude = None
                user.last_login_ip = None

                user.fcm_token = None
                user.verification_code = None

                user.verified = False
                user.email_verified = False

                user.is_creator = False
                user.is_deactivated = True
                user.is_active = False

                user.set_unusable_password()

                user.save()

            logger.info(
                "Account anonymised and disabled. User ID: %s",
                user.pk,
            )

            return Response(
                {
                    "success": True,
                    "message": "Your Tribe account has been deleted.",
                },
                status=status.HTTP_200_OK,
            )

        except Exception:
            logger.exception(
                "Account deletion failed for user %s",
                user.pk,
            )

            return Response(
                {
                    "error": "We could not delete your account. Please try again."
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

@method_decorator(ratelimit(key='ip', rate='3/m', method='POST', block=True), name='dispatch')
class ResendVerificationView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get("email")
        if not email:
            return Response({"error": "Email is required"}, status=400)

        try:
            user = User.objects.get(email=email)
            if user.email_verified:
                return Response({"message": "Email is already verified."})

            # Regenerate verification code
            user.generate_verification_code()

            verification_url = (
              f"{settings.FRONTEND_URL}/auth/verify-email"
              f"?code={user.verification_code}"
              f"&email={user.email}"
            )
            
            send_verification_email(
              email=user.email,
              verification_link=verification_url,
            )

            return Response({"message": "Verification link sent successfully."})
        except User.DoesNotExist:
            return Response({"error": "Email not found."}, status=404)

def get_relationship(request_user, target_user):
    if request_user == target_user:
        return {
            "is_me": True,
            "is_star": False,
            "is_connected": False,
            "request_pending": False
        }

    # STAR
    is_star = Star.objects.filter(
        star=request_user,
        starred_user=target_user
    ).exists()

    # CONNECTION REQUEST
    pending_sent = ConnectionRequest.objects.filter(
        from_user=request_user,
        to_user=target_user,
        status="pending"
    ).exists()

    pending_received = ConnectionRequest.objects.filter(
        from_user=target_user,
        to_user=request_user,
        status="pending"
    ).exists()

    # ACCEPTED CONNECTION (chat allowed)
    is_connected = ConnectionRequest.objects.filter(
        from_user=request_user,
        to_user=target_user,
        status="accepted"
    ).exists() or ConnectionRequest.objects.filter(
        from_user=target_user,
        to_user=request_user,
        status="accepted"
    ).exists()

    return {
        "is_me": False,
        "is_star": is_star,
        "is_connected": is_connected,
        "request_sent": pending_sent,
        "request_received": pending_received
    }

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def profile_view(request, username):

    try:
        user = User.objects.get(username=username)
    except User.DoesNotExist:
        return Response({"error": "User not found"}, status=404)

    muted_ids, blocked_ids, blocked_me_ids = get_block_filters(request.user)

    if user.id in blocked_ids:
        return Response(
            {"error": "User not found"},
            status=404
        )
  
    if user.id in blocked_me_ids:
        return Response(
            {"error": "User not found"},
            status=404
        )

    if request.user.id != user.id:

      cooldown = timezone.now() - timedelta(minutes=30)
  
      already_viewed = ProfileViewModel.objects.filter(
          profile=user,
          viewer=request.user,
          created_at__gte=cooldown,
      ).exists()
  
      if not already_viewed:
          ProfileViewModel.objects.create(
              profile=user,
              viewer=request.user,
          )

    cache_key = (
        f"profile:{username}:stats:"
        f"{request.user.id}"
    )
    cached = redis_client.get(cache_key)

    relationship = get_relationship(request.user, user)

    if cached:
        data = json.loads(cached)
        data["relationship"] = relationship
        return Response(data)

    posts_count = Post.objects.filter(
        user=user,
        is_deleted=False,
        is_approved=True
    ).count()

    reposts_count = Repost.objects.filter(
        user=user,
        is_deleted=False
    ).count()

    total_posts = posts_count + reposts_count

    privacy_settings = PrivacySettings.objects.filter(user=user).first()

    is_private = (
        privacy_settings.profile_visibility == "private"
        if privacy_settings else False
    )
  
    if request.user == user:
        is_private = False

    cache_payload = {
        "profile": ProfileSerializer(user).data,
        "stats": {
            "posts": total_posts,
            "reposts": reposts_count,
            "stars": user.starred_count if hasattr(user, "starred_count") else 0,
        },
        "is_private": is_private,
    }

    redis_client.setex(
        cache_key,
        300,
        json.dumps(cache_payload, default=str)
    )

    return Response({
        **cache_payload,
        "relationship": relationship
    })

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def profile_posts(request, username):

    page = int(request.query_params.get("page", 1))

    cache_key = (
        f"profile:{username}:feed:"
        f"{request.user.id}:{page}"
    )

    cached = redis_client.get(cache_key)

    if cached:
        return Response(json.loads(cached))

    try:
        user = User.objects.get(username=username)
    except User.DoesNotExist:
        return Response(
            {"error": "User not found"},
            status=404
        )

    muted_ids, blocked_ids, blocked_me_ids = get_block_filters(
        request.user
    )

    if user.id in blocked_ids or user.id in blocked_me_ids:
        return Response(
            {"error": "User not found"},
            status=404
        )

    privacy_response = enforce_profile_visibility(
        request.user,
        user
    )

    if privacy_response:
        return privacy_response

    posts_qs = (
        Post.objects.filter(
            user=user,
            is_deleted=False,
            is_approved=True
        )
        .annotate(
            likes_count=Count(
                "likes",
                distinct=True
            ),

            comments_count=Count(
                "comments",
                filter=Q(
                    comments__is_deleted=False
                ),
                distinct=True
            ),

            shares_count=Count(
                "shares",
                filter=Q(
                    shares__is_deleted=False,
                    shares__status="approved"
                ),
                distinct=True
            ),

            repost_count=Count(
                "reposts",
                filter=Q(
                    reposts__is_deleted=False
                ),
                distinct=True
            ),

            is_liked=Exists(
                Like.objects.filter(
                    post=OuterRef("pk"),
                    user=request.user
                )
            ),

            is_pinned=F("profile_pinned"),
            pin_order=F("profile_pin_order")
        )
        .select_related(
            "user",
            "community"
        )
        .prefetch_related(
            "media_files__asset"
        )
        .order_by(
            "-profile_pinned",
            "profile_pin_order",
            "-created_at"
        )
    )

    reposts = (
        Repost.objects.filter(
            user=user,
            is_deleted=False,
            post__is_deleted=False,
            post__is_approved=True,
        )
        .select_related(
            "user",
            "post",
            "post__user",
            "post__community"
        )
        .prefetch_related(
            "post__media_files__asset"
        )
    )

    post_items = [
        {
            "type": "post",
            "created_at": p.created_at,
            "data": p
        }
        for p in posts_qs
    ]

    repost_items = [
        {
            "type": "repost",
            "created_at": r.created_at,
            "data": r
        }
        for r in reposts
    ]

    combined = sorted(
        post_items + repost_items,
        key=lambda x: x["created_at"],
        reverse=True
    )

    PAGE_SIZE = 20

    start = (page - 1) * PAGE_SIZE
    end = start + PAGE_SIZE

    paged = combined[start:end]

    results = []

    for item in paged:

        if item["type"] == "post":

            results.append({
                "type": "post",

                "data": PostSerializer(
                    item["data"],
                    context={
                        "request": request
                    }
                ).data
            })

        elif item["type"] == "repost":

            r = item["data"]

            post_obj = (
                Post.objects.filter(
                    id=r.post_id,
                    is_deleted=False,
                    is_approved=True
                )
                .select_related(
                    "user",
                    "community"
                )
                .annotate(
                    likes_count=Count(
                        "likes",
                        distinct=True
                    ),

                    comments_count=Count(
                        "comments",
                        filter=Q(
                            comments__is_deleted=False
                        ),
                        distinct=True
                    ),

                    shares_count=Count(
                        "shares",
                        filter=Q(
                            shares__is_deleted=False,
                            shares__status="approved"
                        ),
                        distinct=True
                    ),

                    repost_count=Count(
                        "reposts",
                        filter=Q(
                            reposts__is_deleted=False
                        ),
                        distinct=True
                    ),

                    is_liked=Exists(
                        Like.objects.filter(
                            post=OuterRef("pk"),
                            user=request.user
                        )
                    )
                )
                .first()
            )

            if post_obj:

                results.append({
                    "type": "repost",

                    "data": {
                        "id": r.id,
                        "created_at": r.created_at,
                        "repost_type": r.repost_type,
                        "quote_text": r.quote_text,

                        "user": MiniUserSerializer(
                            r.user,
                            context={
                                "request": request
                            }
                        ).data,

                        "post": PostSerializer(
                            post_obj,
                            context={
                                "request": request
                            }
                        ).data
                    }
                })

    response = {
        "results": results,

        "next": (
            f"?page={page + 1}"
            if len(combined) > end
            else None
        ),

        "previous": (
            page - 1
            if page > 1
            else None
        )
    }

    redis_client.setex(
        cache_key,
        60,
        json.dumps(
            response,
            default=str
        )
    )

    return Response(response)

BOOST_HANDOFF_LIFETIME = 15 * 60
BOOST_SESSION_LIFETIME = 15 * 60

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def my_boost_posts(request):
    """
    Return the authenticated user's own eligible posts
    for the Superior Master boost manager.

    Reposts are intentionally excluded.
    """

    try:
        page = max(1, int(request.query_params.get("page", 1)))
    except (TypeError, ValueError):
        page = 1

    try:
        page_size = int(request.query_params.get("limit", 20))
    except (TypeError, ValueError):
        page_size = 20

    # Keep requests within a reasonable limit.
    page_size = max(1, min(page_size, 50))

    posts_qs = (
        Post.objects.filter(
            user=request.user,
            is_deleted=False,
            is_approved=True,
        )
        .select_related(
            "user",
            "community",
        )
        .prefetch_related(
            "media_files__asset",
        )
        .order_by("-created_at")
    )

    search = request.query_params.get("search", "").strip()

    if search:
        posts_qs = posts_qs.filter(caption__icontains=search)

    total = posts_qs.count()

    start = (page - 1) * page_size
    end = start + page_size

    page_posts = posts_qs[start:end]

    results = [
        {
            "type": "post",
            "data": PostSerializer(
                post,
                context={"request": request},
            ).data,
        }
        for post in page_posts
    ]

    return Response({
        "results": results,
        "count": total,
        "next": (
            f"?page={page + 1}&limit={page_size}"
            if end < total
            else None
        ),
        "previous": (
            f"?page={page - 1}&limit={page_size}"
            if page > 1
            else None
        ),
    })

@api_view(["GET"])
@permission_classes([AllowAny])
def boost_session_posts(request):
    """
    Return eligible posts belonging to the user associated
    with a valid Boost session.

    GET /api/users/boost-session/posts/

    Supported query parameters:
      - page
      - limit
      - search
    """

    raw_token = request.headers.get(
        "X-Boost-Session",
        "",
    ).strip()

    if not raw_token:
        return Response(
            {
                "success": False,
                "message": "Boost session authentication is required.",
            },
            status=status.HTTP_401_UNAUTHORIZED,
        )

    token_hash = hashlib.sha256(
        raw_token.encode("utf-8")
    ).hexdigest()

    session = (
        BoostSession.objects
        .select_related("user")
        .filter(token_hash=token_hash)
        .first()
    )

    if not session or not session.is_valid():
        return Response(
            {
                "success": False,
                "message": "Boost session is invalid or expired.",
            },
            status=status.HTTP_401_UNAUTHORIZED,
        )

    authenticated_user = session.user

    coin_account, _ = TribeCoinAccount.objects.get_or_create(
        user=authenticated_user
    )

    trbc_balance = coin_account.total_balance

    tribes = (
        Tribe.objects
        .all()
        .order_by("name")
    )
  
    tribe_data = [
        {
            "id": tribe.id,
            "name": tribe.name,
        }
        for tribe in tribes
    ]

    try:
        page = max(
            1,
            int(request.query_params.get("page", 1)),
        )
    except (TypeError, ValueError):
        page = 1

    try:
        page_size = int(
            request.query_params.get("limit", 20)
        )
    except (TypeError, ValueError):
        page_size = 20

    page_size = max(1, min(page_size, 50))

    posts_qs = (
        Post.objects.filter(
            user=authenticated_user,
            is_deleted=False,
            is_approved=True,
        )
        .select_related(
            "user",
            "community",
        )
        .prefetch_related(
            "media_files__asset",
        )
        .order_by("-created_at")
    )

    search = request.query_params.get(
        "search",
        "",
    ).strip()

    if search:
        posts_qs = posts_qs.filter(
            caption__icontains=search
        )

    total = posts_qs.count()

    start = (page - 1) * page_size
    end = start + page_size

    page_posts = posts_qs[start:end]

    results = [
        {
            "type": "post",
            "data": PostSerializer(
                post,
                context={
                    "request": request,
                    "user": authenticated_user,
                },
            ).data,
        }
        for post in page_posts
    ]

    return Response(
        {
            "success": True,
            "results": results,
            "count": total,
            "trbc_balance": str(trbc_balance),
            "tribes": tribe_data,
            "page": page,
            "limit": page_size,
            "next": (
                f"?page={page + 1}&limit={page_size}"
                if end < total
                else None
            ),
            "previous": (
                f"?page={page - 1}&limit={page_size}"
                if page > 1
                else None
            ),
        },
        status=status.HTTP_200_OK,
    )

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def create_boost_handoff(request):
    """
    Create a short-lived, one-time authentication handoff
    for moving an authenticated Tribe user to Superior.
    """

    post_id = request.data.get("post_id")

    if not post_id:
        return Response(
            {
                "success": False,
                "message": "Post ID is required.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        post_id = int(post_id)
    except (TypeError, ValueError):
        return Response(
            {
                "success": False,
                "message": "Invalid post ID.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    post = Post.objects.filter(
        id=post_id,
        user=request.user,
        is_deleted=False,
        is_approved=True,
    ).first()

    if not post:
        return Response(
            {
                "success": False,
                "message": (
                    "This post is not available for Boost."
                ),
            },
            status=status.HTTP_404_NOT_FOUND,
        )

    # Short lifetime: 2 minutes.
    expires_at = timezone.now() + timedelta(
        seconds=BOOST_HANDOFF_LIFETIME
    )

    handoff = BoostHandoff.objects.create(
        code=get_random_string(64),
        user=request.user,
        post_id=post.id,
        expires_at=expires_at,
    )

    return Response(
        {
            "success": True,
            "handoff_code": handoff.code,
            "expires_in": BOOST_HANDOFF_LIFETIME,
        },
        status=status.HTTP_201_CREATED,
    )

@api_view(["POST"])
@permission_classes([AllowAny])
def exchange_boost_handoff(request):
    """
    Exchange a short-lived, one-time Boost handoff.

    Only the authorized Superior backend may call this endpoint.
    The handoff identifies the Tribe user and selected post.
    """

    expected_token = getattr(
        settings,
        "SUPERIOR_API_SERVICE_TOKEN",
        "",
    ).strip()

    supplied_token = request.headers.get(
        "X-Tribe-Service-Token",
        "",
    ).strip()

    # Fail closed if the secret is missing or incorrect.
    if (
        not expected_token
        or not supplied_token
        or not secrets.compare_digest(
            supplied_token,
            expected_token,
        )
    ):
        return Response(
            {
                "success": False,
                "message": "Service authentication failed.",
            },
            status=status.HTTP_401_UNAUTHORIZED,
        )

    code = request.data.get("handoff_code")

    if not isinstance(code, str) or not code.strip():
        return Response(
            {
                "success": False,
                "message": "Handoff code is required.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    code = code.strip()

    try:
        handoff = (
            BoostHandoff.objects
            .select_related("user")
            .filter(code=code)
            .first()
        )
    
        if not handoff:
            return Response(
                {
                    "success": False,
                    "message": "Invalid handoff.",
                },
                status=status.HTTP_401_UNAUTHORIZED,
            )
    
        if handoff.used_at is not None:
            return Response(
                {
                    "success": False,
                    "message": "Handoff has already been used.",
                },
                status=status.HTTP_401_UNAUTHORIZED,
            )
    
        if timezone.now() >= handoff.expires_at:
            return Response(
                {
                    "success": False,
                    "message": "Handoff has expired.",
                },
                status=status.HTTP_401_UNAUTHORIZED,
            )
    
        user = handoff.user
  
        coin_account, _ = TribeCoinAccount.objects.get_or_create(
            user=user
        )
  
        trbc_balance = coin_account.total_balance
  
        tribes = (
            Tribe.objects
            .all()
            .order_by("name")
        )
  
        tribe_data = [
            {
                "id": tribe.id,
                "name": tribe.name,
            }
            for tribe in tribes
        ]
    
        post = (
            Post.objects
            .filter(
                id=handoff.post_id,
                user=user,
                is_deleted=False,
                is_approved=True,
            )
            .select_related("user", "community")
            .prefetch_related("media_files__asset")
            .first()
        )
    
        if not post:
            return Response(
                {
                    "success": False,
                    "message": (
                        "The selected post is no longer "
                        "available for Boost."
                    ),
                },
                status=status.HTTP_404_NOT_FOUND,
            )
    
        now = timezone.now()
    
        updated = (
            BoostHandoff.objects
            .filter(
                id=handoff.id,
                used_at__isnull=True,
            )
            .update(
                used_at=now,
            )
        )
    
        if updated != 1:
            return Response(
                {
                    "success": False,
                    "message": "Handoff has already been used.",
                },
                status=status.HTTP_401_UNAUTHORIZED,
            )
    
        serialized_post = PostSerializer(
            post,
            context={
                "request": request,
                "user": user,
            },
        ).data
    
        boost_session, boost_session_token = (
            BoostSession.create_for_user(
                user=user,
                lifetime_seconds=BOOST_SESSION_LIFETIME,
            )
        )
    
        return Response(
            {
                "success": True,
                "user": {
                    "id": user.id,
                    "username": user.username,
                },
                "tribes": tribe_data,
                "post_id": post.id,
                "post": serialized_post,
                "trbc_balance": str(trbc_balance),
                "boost_session_token": boost_session_token,
                "expires_in": BOOST_SESSION_LIFETIME,
            },
            status=status.HTTP_200_OK,
        )
    
    except OperationalError as exc:
        if "database is locked" in str(exc).lower():
            logger.exception(
                "Database locked during Boost handoff exchange."
            )
    
            return Response(
                {
                    "success": False,
                    "available": True,
                    "message": (
                        "Database is temporarily busy. "
                        "Please try again."
                    ),
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
    
        logger.exception(
            "Boost handoff exchange failed."
        )
    
        response = Response(
            {
                "success": False,
                "message": "Unable to exchange handoff.",
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )
  
        print("handoff", response)
  
        return response
    
    except Exception:
        logger.exception(
            "Boost handoff exchange failed."
        )
    
        response = Response(
            {
                "success": False,
                "message": "Unable to exchange handoff.",
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )
        print("handoff2", response)

        return response

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def refresh_boost_handoff(request):
    """
    Create a completely new Boost handoff for an authenticated
    Tribe user.

    The previous handoff/session is not reused.
    """

    post_id = request.data.get("post_id")

    if not post_id:
        return Response(
            {
                "success": False,
                "message": "Post ID is required.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        post_id = int(post_id)
    except (TypeError, ValueError):
        return Response(
            {
                "success": False,
                "message": "Invalid post ID.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    post = (
        Post.objects
        .filter(
            id=post_id,
            user=request.user,
            is_deleted=False,
            is_approved=True,
        )
        .first()
    )

    if not post:
        return Response(
            {
                "success": False,
                "message": (
                    "This post is not available for Boost."
                ),
            },
            status=status.HTTP_404_NOT_FOUND,
        )

    expires_at = timezone.now() + timedelta(
        seconds=BOOST_HANDOFF_LIFETIME
    )

    handoff = BoostHandoff.objects.create(
        code=get_random_string(64),
        user=request.user,
        post_id=post.id,
        expires_at=expires_at,
    )

    return Response(
        {
            "success": True,
            "handoff_code": handoff.code,
            "expires_in": BOOST_HANDOFF_LIFETIME,
        },
        status=status.HTTP_201_CREATED,
    )

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def connect_user(request, user_id):

    user = request.user

    target = User.objects.filter(
        id=user_id,
        is_active=True,
        is_deactivated=False,
    ).first()

    if not target:
        return Response(
            {"error": "User not found."},
            status=404
        )

    if target == user:
        return Response(
            {"error": "You cannot connect with yourself."},
            status=400
        )

    obj, created = ConnectionRequest.objects.get_or_create(
        from_user=user,
        to_user=target,
        defaults={"status": "pending"}
    )

    return Response({
        "status": "request_sent" if created else "already_exists"
    })

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def remove_connection(request, user_id):
    user = request.user
    target = User.objects.get(id=user_id)

    ConnectionRequest.objects.filter(
        from_user=user,
        to_user=target
    ).delete()

    ConnectionRequest.objects.filter(
        from_user=target,
        to_user=user
    ).delete()

    return Response({"status": "removed"})

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def cancel_connection(request, user_id):
    user = request.user

    ConnectionRequest.objects.filter(
        from_user=user,
        to_user_id=user_id,
        status="pending"
    ).delete()

    return Response({"status": "cancelled"})

def get_connected_users(user):
    sent = ConnectionRequest.objects.filter(
        from_user=user,
        status="accepted",
        to_user__is_active=True,
        to_user__is_deactivated=False,
    ).values_list("to_user_id", flat=True)

    received = ConnectionRequest.objects.filter(
        to_user=user,
        status="accepted",
        from_user__is_active=True,
        from_user__is_deactivated=False,
    ).values_list("from_user_id", flat=True)

    return User.objects.filter(
        id__in=list(sent) + list(received),
        is_active=True,
        is_deactivated=False,
    )

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def connected_users(request):
    user = request.user

    muted_ids, blocked_ids, blocked_me_ids = get_block_filters(user)

    connections = (
        get_connected_users(user)
        .exclude(id__in=muted_ids)
        .exclude(id__in=blocked_ids)
        .exclude(id__in=blocked_me_ids)
        .order_by("username")
    )

    paginator = ConnectedUsersPagination()
    page = paginator.paginate_queryset(
        connections,
        request
    )

    data = [
        {
            "id": u.id,
            "username": u.username,
            "avatar": get_user_avatar(u),
            "bio": u.bio,
        }
        for u in page
    ]

    return paginator.get_paginated_response(
        data
    )

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def discover_people(request):
    user = request.user

    # =========================
    # EXCLUSIONS
    # =========================
    muted_ids, blocked_ids, blocked_me_ids = get_block_filters(user)
  
    connected_ids = get_connected_users(user).values_list("id", flat=True)

    pending_sent_ids = ConnectionRequest.objects.filter(
      from_user=user,
      status="pending"
    ).values_list("to_user_id", flat=True)
  
    excluded_ids = set(
      list(connected_ids) +
      list(pending_sent_ids) +
      [user.id]
    )

    # =========================
    # BASE QUERYSET
    # =========================
    users = User.objects.filter(
        is_active=True,
        is_deactivated=False,
    ).exclude(
        id__in=excluded_ids
    ).exclude(
        id__in=muted_ids
    ).exclude(
        id__in=blocked_ids
    ).exclude(
        id__in=blocked_me_ids
    ).annotate(

        # popularity
        stars_received_count=Count('starred_by'),

        # already starred
        is_starred=Exists(
            Star.objects.filter(
                star=user,
                starred_user=OuterRef('pk')
            )
        )
    )

    # =========================
    # OPTIONAL FILTERS
    # =========================
    country = request.query_params.get("country")

    if country:
        users = users.filter(
            country__iexact=country
        )
    
    joined_communities = CommunityMembership.objects.filter(
      user=user
    ).values_list("community_id", flat=True)
  
    users = users.annotate(
      mutual_communities_count=Count(
          "communitymembership",
          filter=Q(
              communitymembership__community_id__in=joined_communities
          ),
          distinct=True,
      )
    )

    # =========================
    # SERIALIZE
    # =========================
    results = []

    for u in users:

        # -------------------------
        # RELATIONSHIP
        # -------------------------
        rel = get_relationship(user, u)

        # -------------------------
        # DISTANCE
        # -------------------------
        distance_km = None
        user_type = "suggested"

        if (
            user.latitude and
            user.longitude and
            u.latitude and
            u.longitude
        ):

            distance_km = round(
                distance(
                    user.latitude,
                    user.longitude,
                    u.latitude,
                    u.longitude
                ),
                2
            )

            if distance_km <= 5:
                user_type = "nearby"

        same_country = (
          user.country
          and u.country
          and user.country.lower() == u.country.lower()
        )

        # -------------------------
        # SERIALIZE
        # -------------------------
        results.append({
            "id": u.id,
            "username": u.username,
            "avatar": get_user_avatar(u),
            "bio": u.bio,
            "country": u.country,
            "sameCountry": same_country,
            "mutualCommunities": u.mutual_communities_count,
            "distance": distance_km,
            "type": user_type,
            "stars_count": u.stars_received_count,
            # star system
            "starred": u.is_starred,
            # connect system
            "connected": rel["is_connected"],
            "requestPending": rel["request_sent"],
            "requestReceived": rel["request_received"],
        })

    # =========================
    # SORTING PRIORITY
    # =========================
    results.sort(
      key=lambda x: (
          x["type"] != "nearby",
          -x["mutualCommunities"],
          -x["stars_count"],
          not x["sameCountry"],
      )
    )

    # =========================
    # LIMIT TO 15
    # =========================
    return Response(results[:15])

class NearbyPagination(PageNumberPagination):
    page_size = 20

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def discover_connect(request):
    user = request.user
  
    has_location = (
        user.latitude is not None and
        user.longitude is not None
    )

    # =========================
    # EXCLUSIONS
    # =========================
    muted_ids, blocked_ids, blocked_me_ids = get_block_filters(user)

    connected_ids = ConnectionRequest.objects.filter(
        from_user=user,
        status="accepted"
    ).values_list("to_user_id", flat=True)

    connected_ids2 = ConnectionRequest.objects.filter(
        to_user=user,
        status="accepted"
    ).values_list("from_user_id", flat=True)

    pending_ids = ConnectionRequest.objects.filter(
        from_user=user,
        status="pending"
    ).values_list("to_user_id", flat=True)

    excluded_ids = set(
        list(connected_ids) +
        list(connected_ids2) +
        list(pending_ids) +
        [user.id]
    )
  
    # =========================
    # FILTER USERS ON DB LEVEL
    # =========================
    users = User.objects.filter(
        is_active=True,
        is_deactivated=False,
    ).exclude(
        id__in=excluded_ids
    ).exclude(
        id__in=muted_ids
    ).exclude(
        id__in=blocked_ids
    ).exclude(
        id__in=blocked_me_ids
    )
  
    # Convert once → avoid queryset surprises
    users = list(users)

    # =========================
    # HELPER
    # =========================
    def get_avatar(u):
        return get_user_avatar(u)

    # =========================
    # NEARBY
    # =========================
    nearby = []

    if has_location:
      for u in users:
          if not u.latitude or not u.longitude:
              print("Skipped because no coordinates")
              continue
  
          dist = distance(
              user.latitude,
              user.longitude,
              u.latitude,
              u.longitude
          )
  
          if dist < 5:
              rel = get_relationship(user, u)
  
              nearby.append({
                  "id": u.id,
                  "username": u.username,
                  "avatar": get_avatar(u),
                  "bio": u.bio,
                  "distance": round(dist, 2),
                  "connected": rel["is_connected"],
                  "requestPending": rel["request_sent"],
                  "requestReceived": rel["request_received"],
              })

    # =========================
    # FALLBACK (FIXED)
    # =========================
    if not nearby:
      fallback = []
  
      for u in users:
          rel = get_relationship(user, u)
  
          fallback.append({
              "id": u.id,
              "username": u.username,
              "avatar": get_avatar(u),
              "bio": u.bio,
              "distance": None,
              "connected": rel["is_connected"],
              "requestPending": rel["request_sent"],
              "requestReceived": rel["request_received"],
          })
  
      paginator = NearbyPagination()
      page = paginator.paginate_queryset(
          fallback,
          request
      )
  
      return paginator.get_paginated_response(page)

    paginator = NearbyPagination()
    page = paginator.paginate_queryset(
        nearby,
        request
    )
    
    return paginator.get_paginated_response(page)

class RequestsPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 50

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def sent_requests(request):
    user = request.user

    requests = (
        ConnectionRequest.objects.filter(
            from_user=user,
            status="pending",
            to_user__is_active=True,
            to_user__is_deactivated=False,
        )
        .select_related(
            "to_user",
            "to_user__avatar_asset"
        )
        .order_by("-created_at")
    )

    muted_ids, blocked_ids, blocked_me_ids = get_block_filters(user)

    requests = requests.exclude(
        to_user_id__in=blocked_ids
    ).exclude(
        to_user_id__in=blocked_me_ids
    )

    paginator = RequestsPagination()
    page = paginator.paginate_queryset(
        requests,
        request
    )

    data = [
        {
            "id": r.to_user.id,
            "username": r.to_user.username,
            "avatar": get_user_avatar(r.to_user),
            "bio": r.to_user.bio,
        }
        for r in page
    ]

    return paginator.get_paginated_response(
        data
    )

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def pending_requests(request):
    user = request.user

    requests = (
        ConnectionRequest.objects.filter(
            to_user=user,
            status="pending",
            from_user__is_active=True,
            from_user__is_deactivated=False,
        )
        .select_related(
            "from_user",
            "from_user__avatar_asset"
        )
        .order_by("-created_at")
    )

    muted_ids, blocked_ids, blocked_me_ids = get_block_filters(user)

    requests = requests.exclude(
        from_user_id__in=blocked_ids
    ).exclude(
        from_user_id__in=blocked_me_ids
    )

    paginator = RequestsPagination()
    page = paginator.paginate_queryset(
        requests,
        request
    )

    data = [
        {
            "id": r.from_user.id,
            "username": r.from_user.username,
            "avatar": get_user_avatar(r.from_user),
            "bio": r.from_user.bio,
        }
        for r in page
    ]

    return paginator.get_paginated_response(
        data
    )

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def accept_connection(request, user_id):
    user = request.user
    target = User.objects.filter(
        id=user_id,
        is_active=True,
        is_deactivated=False,
    ).first()
    
    if not target:
        return Response(
            {"error": "User not found."},
            status=404
        )

    try:
        conn = ConnectionRequest.objects.get(
            from_user=target,
            to_user=user,
            status="pending"
        )
        conn.status = "accepted"
        conn.save()

        return Response({"status": "accepted"})

    except ConnectionRequest.DoesNotExist:
        return Response({"error": "Request not found"}, status=404)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def decline_connection(request, user_id):
    user = request.user
    target = User.objects.get(id=user_id)

    deleted_count, _ = ConnectionRequest.objects.filter(
        from_user=target,
        to_user=user,
        status="pending"
    ).delete()

    # ONLY notify if something was actually declined
    if deleted_count > 0:

        create_notification(
            type="connection_declined",
            recipient=target,
            actors=[user]
        )

    return Response({"status": "declined"})

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def complete_onboarding(request):
    user = request.user
    user.onboarding_step = 3
    user.save()
    return Response({"message": "Onboarding complete"})

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def onboarding_status(request):
    user = request.user

    profile_completed = all([
        user.full_name,
        user.username,
        user.email,
        user.country,
        user.gender,
    ])

    discover_completed = CommunityMembership.objects.filter(
      user=user
    ).exists()

    star_completed = user.onboarding_step >= 3

    return Response({
        "profileCompleted": profile_completed,
        "discoverCompleted": discover_completed,
        "starCompleted": star_completed,
        "completed": (
            profile_completed and
            discover_completed and
            star_completed
        ),
    })

class StarViewSet(viewsets.ViewSet):
    permission_classes = [IsAuthenticated]

    @action(detail=False, methods=["get"])
    def my_stars(self, request):
    
        stars = Star.objects.filter(
            star=request.user,
            starred_user__is_active=True,
            starred_user__is_deactivated=False,
        ).select_related("starred_user").distinct()
    
        data = [
            {
                "id": s.starred_user.id,
                "username": s.starred_user.username,
                "avatar": get_user_avatar(s.starred_user),
            }
            for s in stars
        ]
    
        return Response(data)

    @action(detail=False, methods=["get"])
    def starred_me(self, request):
    
        stars = Star.objects.filter(
            starred_user=request.user,
            star__is_active=True,
            star__is_deactivated=False,
        ).select_related("star").distinct()
    
        data = [
            {
                "id": s.star.id,
                "username": s.star.username,
                "avatar": get_user_avatar(s.star),
            }
            for s in stars
        ]
    
        return Response(data)

    @action(detail=True, methods=["post"])
    def toggle(self, request, pk=None):
        user = request.user
    
        try:
            target_user = User.objects.get(pk=pk)
        except User.DoesNotExist:
            return Response({"error": "User not found"}, status=404)
    
        if (
            not target_user.is_active
            or target_user.is_deactivated
        ):
            return Response(
                {"error": "User not found."},
                status=404
            )

        if target_user == user:
            return Response({"error": "You cannot star yourself"}, status=400)
    
        star, created = Star.objects.get_or_create(
            star=user,
            starred_user=target_user
        )
    
        # IF ALREADY EXISTS → UNSTAR
        if not created:
            star.delete()
    
            cache.delete(f"starred:{user.id}")
    
            return Response({"starred": False})
    
        ReputationService.award(
            user=target_user,
            event_type="star_received",
            actor=user,
            metadata={
                "star_id": star.id,
            },
        )
  
        TribeRewardService.record(
            creator=target_user,
            event_type="star_received",
            actor=user,
            source_type="user_star",
            source_id=star.id,
            metadata={
                "star_id": star.id,
            },
        )
    
        cache.delete(f"starred:{user.id}")
    
        user.onboarding_step = max(user.onboarding_step, 3)
        user.save(update_fields=["onboarding_step"])
    
        return Response({
          "starred": True,
          "target_user_id": target_user.id
      })

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def get_starred_users(request):
    user = request.user
    cache_key = f"starred:{user.id}"

    # ✅ 1. Try cache first
    cached = cache.get(cache_key)
    if cached is not None:
        return Response({"starred_users": cached})

    try:
        # ✅ 2. Query DB
        starred_ids = list(
            Star.objects.filter(
                star=user,
                starred_user__is_active=True,
                starred_user__is_deactivated=False,
            ).values_list(
                "starred_user_id",
                flat=True
            )
        )

        # ✅ 3. Store in cache (5m)
        cache.set(cache_key, starred_ids, 300)

        return Response({"starred_users": starred_ids})

    except Exception as e:
        logger.error(f"get_starred_users failed: {e}")
        return Response({"starred_users": []})

# -----------------------------
# PROFILE
# -----------------------------
class ProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = ProfileSerializer
    queryset = User.objects.all()
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user

        if (
            not request.user.is_active
            or request.user.is_deactivated
        ):
            return Response(
                {
                    "detail": "This account is no longer active."
                },
                status=401,
            )
  
        if not can_view_profile(request.user, user):
            return Response(
                {"detail": "This profile is private"},
                status=403
            )

        serializer = ProfileSerializer(user)
        return Response(serializer.data)

    def patch(self, request, *args, **kwargs):
      serializer = self.get_serializer(
          request.user,
          data=request.data,
          partial=True,
      )
  
      if not serializer.is_valid():
          print(serializer.errors)
          return Response(serializer.errors, status=400)
  
      serializer.save()

      user = request.user

      pipe = redis_client.pipeline()

      for key in redis_client.scan_iter(f"profile:{user.username}:stats:*"):
          pipe.delete(key)
      
      for key in redis_client.scan_iter(f"profile:{user.username}:feed:*"):
          pipe.delete(key)
      
      pipe.execute()
  
      user.onboarding_step = max(
          user.onboarding_step,
          1,
      )
      user.save(update_fields=["onboarding_step"])
  
      return Response(serializer.data)

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def discover_communities(request):
    queryset = (
        Tribe.objects
        .order_by("name")
    )

    paginator = PageNumberPagination()
    paginator.page_size = 10

    page = paginator.paginate_queryset(queryset, request)

    data = [
        {
            "id": tribe.id,
            "name": tribe.name,
            "description": tribe.description,
            "allow_reels": tribe.allow_reels,
            "community_count": tribe.communities.count(),
        }
        for tribe in page
    ]

    return paginator.get_paginated_response(data)

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def tribe_communities(request, tribe_id):
    queryset = (
        Community.objects
        .filter(tribe_id=tribe_id)
        .order_by("name")
    )

    paginator = PageNumberPagination()
    paginator.page_size = 20

    page = paginator.paginate_queryset(queryset, request)

    data = [
        {
            "id": community.id,
            "name": community.name,
            "members": community.memberships.count(),
            "cover_image": community.cover_image,
        }
        for community in page
    ]

    return paginator.get_paginated_response(data)

def join_community(user, community):
    ban = CommunityBan.objects.filter(
        community=community,
        user=user,
    ).first()
  
    if ban and ban.is_active:
        return

    membership = CommunityMembership.objects.filter(
        user=user,
        community=community,
    ).first()

    if membership:
        return

    if community.join_approval_required:
        CommunityJoinRequest.objects.get_or_create(
            community=community,
            user=user,
        )
        
        recipients = {community.owner.id: community.owner}

        staff_members = CommunityMembership.objects.filter(
          community=community,
          role__in=["admin", "moderator"]
        ).exclude(
          user=community.owner
        )

        for member in staff_members:
          recipients[member.user.id] = member.user

        for recipient in recipients.values():
          create_notification(
            type="join_request",
            recipient=recipient,
            actors=[user],
            community=community
          )
        return

    CommunityMembership.objects.create(
        user=user,
        community=community,
        role="owner" if user == community.owner else "member",
    )

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def discover_join(request):
    ids = request.data.get("community_ids", [])

    communities = Community.objects.filter(
        id__in=ids
    )

    for community in communities:
        join_community(
            request.user,
            community,
        )

    request.user.onboarding_step = max(
        request.user.onboarding_step,
        2,
    )
    request.user.save(
        update_fields=["onboarding_step"]
    )

    return Response({
        "success": True
    })

class PublicProfileView(generics.RetrieveAPIView):

    serializer_class = PublicProfileSerializer
    queryset = User.objects.all()
    lookup_field = "username"
    permission_classes = [AllowAny]

# -----------------------------
# PROTECTED TEST ROUTE
# -----------------------------
class ProtectedView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):
        print("COOKIES:", request.COOKIES)
        print("User:", request.user)

        return Response({
            "message": f"Hello {request.user.username}, you are authenticated."
        })

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def socket_auth(request):
    user = request.user

    refresh = RefreshToken.for_user(user)

    return Response({
        "user_id": user.id,
        "username": user.username,
        "avatar": getattr(user, "avatar", None),
        "token": str(refresh.access_token),
    })

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def get_presence(request, user_id):
    data = get_user_status(user_id)
    return Response(data)

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def presence_receivers(request):
    return Response(
        get_presence_receivers(
            request.user
        )
    )

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def set_online(request):
    set_user_online(request.user.id)

    return Response({
        "status": "online"
    })

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def set_offline(request):
    set_user_offline(request.user.id)

    return Response(
        get_user_status(
            request.user.id
        )
    )
  
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def heartbeat(request):
    user = request.user

    # live presence
    redis_client.set(
        f"user:{user.id}:status",
        "online",
        ex=30
    )

    return Response({"status": "alive"})

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def register_device(request):
    user = request.user

    device_id = request.data.get("device_id")
    device_name = request.data.get("device_name")
    public_key = request.data.get("public_key")

    if not all([device_id, public_key]):
        return Response({"error": "missing fields"}, status=400)

    device, _ = UserDevice.objects.update_or_create(
        user=user,
        device_id=device_id,
        defaults={
            "device_name": device_name,
            "public_key": public_key,
            "is_active": True
        }
    )

    return Response({"status": "device registered"})

class RotateDeviceKey(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        device_id = request.data["device_id"]
        new_key = request.data["public_key"]

        UserDevice.objects.filter(
            user=request.user,
            device_id=device_id
        ).update(public_key=new_key)

        return Response({"status": "rotated"})

class DeviceListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        sessions = SavedLoginDevice.objects.filter(
            user=request.user,
            is_active=True
        )

        return Response([
            {
                "id": s.session_id,
                "device": s.device_name,
                "ip": s.ip_address,
                "last_seen": s.last_used
            }
            for s in sessions
        ])


class RevokeSessionView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        session_id = request.data.get("session_id")

        SavedLoginDevice.objects.filter(
            user=request.user,
            session_id=session_id
        ).update(is_active=False)

        return Response({"success": True})

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def report_user(request, username):
    try:
        user = User.objects.get(username=username)

    except User.DoesNotExist:
        return Response(
            {"error": "User not found"},
            status=404
        )

    report, created = Report.objects.get_or_create(
        reporter=request.user,
        report_type="user",
        target_user=user,
        defaults={
            "reason": request.data.get("reason"),
            "details": request.data.get("details", "")
        }
    )

    if not created:
        return Response(
            {"message": "You already reported this user"},
            status=400
        )

    return Response({
        "success": True,
        "message": "User reported successfully"
    })

class PrivacySettingsView(generics.RetrieveUpdateAPIView):
    serializer_class = PrivacySettingsSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        obj, _ = PrivacySettings.objects.get_or_create(
            user=self.request.user
        )
        return obj

class SmallPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 50

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def block_user(request, user_id):
    try:
        target = User.objects.get(id=user_id)
    except User.DoesNotExist:
        return Response({"error": "User not found"}, status=404)

    if target == request.user:
        return Response({"error": "You cannot block yourself"}, status=400)

    obj, created = BlockedUser.objects.get_or_create(
        user=request.user,
        blocked_user=target
    )

    return Response({"success": True, "blocked": True})

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def unblock_user(request, user_id):
    BlockedUser.objects.filter(
        user=request.user,
        blocked_user_id=user_id
    ).delete()

    return Response({"success": True, "blocked": False})

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def blocked_users_list(request):
    search = request.query_params.get("search", "").strip()

    qs = (
        BlockedUser.objects
        .filter(user=request.user)
        .select_related("blocked_user")
        .order_by("-created_at")
    )

    if search:
        qs = qs.filter(
            Q(blocked_user__username__icontains=search) |
            Q(blocked_user__full_name__icontains=search)
        )

    paginator = SmallPagination()
    page = paginator.paginate_queryset(qs, request)

    serializer = BlockedUserSerializer(page, many=True)

    return paginator.get_paginated_response(serializer.data)

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def mute_user(request, user_id):
    try:
        target = User.objects.get(id=user_id)
    except User.DoesNotExist:
        return Response({"error": "User not found"}, status=404)

    if target == request.user:
        return Response({"error": "You cannot mute yourself"}, status=400)

    obj, created = MutedUser.objects.get_or_create(
        user=request.user,
        muted_user=target
    )

    return Response({"success": True, "muted": True})

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def unmute_user(request, user_id):
    MutedUser.objects.filter(
        user=request.user,
        muted_user_id=user_id
    ).delete()

    return Response({"success": True, "muted": False})

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def muted_users_list(request):
    search = request.query_params.get("search", "").strip()

    qs = (
        MutedUser.objects
        .filter(user=request.user)
        .select_related("muted_user")
        .order_by("-created_at")
    )
    qs = MutedUser.objects.filter(user=request.user).select_related("muted_user")

    if search:
        qs = qs.filter(
            Q(muted_user__username__icontains=search) |
            Q(muted_user__full_name__icontains=search)
        )

    paginator = SmallPagination()
    page = paginator.paginate_queryset(qs, request)

    serializer = MutedUserSerializer(page, many=True)

    return paginator.get_paginated_response(serializer.data)

@api_view(["GET"])
@permission_classes([AllowAny])
def ping(request):
    return JsonResponse({
        "status": "ok"
    })

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def save_fcm_token(request):

    token = request.data.get("token")
    platform = request.data.get("platform", "web")
    browser = request.data.get("browser", "")

    if not isinstance(token, str) or not token.strip():
        return Response(
            {"detail": "A valid token is required"},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if platform not in dict(DevicePushToken.PLATFORM_CHOICES):
        return Response(
            {"detail": "Invalid platform"},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if not isinstance(browser, str):
        return Response(
            {"detail": "Invalid browser"},
            status=status.HTTP_400_BAD_REQUEST,
        )

    token = token.strip()

    for attempt in range(3):

        try:
            with transaction.atomic():

                # Find this exact token for this user/platform.
                device = DevicePushToken.objects.filter(
                    user=request.user,
                    platform=platform,
                    token=token,
                ).first()

                # Deactivate every other active token
                # belonging to this user on this platform.
                DevicePushToken.objects.filter(
                    user=request.user,
                    platform=platform,
                    is_active=True,
                ).exclude(
                    token=token,
                ).update(
                    is_active=False,
                )

                created = False

                if device is None:

                    device = DevicePushToken.objects.create(
                        user=request.user,
                        token=token,
                        platform=platform,
                        browser=browser,
                        is_active=True,
                    )

                    created = True

                else:

                    device.token = token
                    device.platform = platform
                    device.browser = browser
                    device.is_active = True

                    device.save(
                        update_fields=[
                            "token",
                            "platform",
                            "browser",
                            "is_active",
                            "last_seen_at",
                            "updated_at",
                        ]
                    )

                return Response({
                    "success": True,
                    "created": created,
                    "device_id": device.id,
                    "platform": device.platform,
                })

        except OperationalError as exc:

            if "database is locked" not in str(exc).lower():
                raise

            close_old_connections()

            if attempt == 2:
                return Response(
                    {
                        "detail": "Database is temporarily busy. Try again."
                    },
                    status=status.HTTP_503_SERVICE_UNAVAILABLE,
                )

            time.sleep(0.2 * (2 ** attempt))

        except IntegrityError:

            close_old_connections()

            if attempt == 2:
                return Response(
                    {"detail": "Unable to register device token"},
                    status=status.HTTP_503_SERVICE_UNAVAILABLE,
                )

            time.sleep(0.2 * (2 ** attempt))

    return Response(
        {"detail": "Unable to save token"},
        status=status.HTTP_503_SERVICE_UNAVAILABLE,
    )

class MyReputationView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        reputation = ReputationService.get_reputation(
            request.user
        )

        return Response(reputation)