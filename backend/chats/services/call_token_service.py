import hashlib
import hmac
import logging

from datetime import timedelta

from django.conf import settings
from django.db import transaction

from rest_framework.exceptions import (
    APIException,
    PermissionDenied,
    ValidationError,
)

from chats.models import (
    Call,
    CallParticipant,
)

from chats.services.call_validation import (
    validate_authenticated_user,
    validate_livekit_access,
)


logger = logging.getLogger(__name__)


# =========================================================
# CONFIGURATION
# =========================================================

DEFAULT_TOKEN_TTL_SECONDS = 600  # 10 minutes

TOKEN_TTL_SECONDS = getattr(
    settings,
    "LIVEKIT_TOKEN_TTL_SECONDS",
    DEFAULT_TOKEN_TTL_SECONDS,
)


# =========================================================
# LIVEKIT CONFIGURATION
# =========================================================

def get_livekit_configuration():
    """
    Retrieve and validate LiveKit configuration.
    """

    api_key = getattr(
        settings,
        "LIVEKIT_API_KEY",
        "",
    )

    api_secret = getattr(
        settings,
        "LIVEKIT_API_SECRET",
        "",
    )

    server_url = getattr(
        settings,
        "LIVEKIT_URL",
        "",
    )

    if not api_key or not api_secret or not server_url:
        logger.error(
            "LiveKit configuration is incomplete."
        )

        raise APIException(
            "Calling service is temporarily unavailable."
        )

    return {
        "api_key": api_key,
        "api_secret": api_secret,
        "server_url": server_url,
    }


# =========================================================
# PARTICIPANT IDENTITY
# =========================================================

def generate_livekit_identity(user):
    """
    Generate a stable, opaque LiveKit identity.

    Do not expose usernames, emails, phone numbers,
    or other personal information in LiveKit identities.

    The same Tribe user receives the same LiveKit
    identity across calls.
    """

    secret = settings.SECRET_KEY.encode("utf-8")

    message = f"tribe-livekit-user:{user.pk}".encode("utf-8")

    digest = hmac.new(
        secret,
        message,
        hashlib.sha256,
    ).hexdigest()

    return f"tribe-{digest[:32]}"


# =========================================================
# TOKEN GENERATION
# =========================================================

def create_livekit_token(
    user,
    call,
):
    """
    Generate a LiveKit access token for an authorized
    participant.

    The room is always taken from the database.

    The client cannot choose:
        - LiveKit room
        - Participant identity
        - API key
        - API secret
        - Permissions
    """

    validate_authenticated_user(user)

    # Validate LiveKit configuration first.
    config = get_livekit_configuration()

    # Import here so a missing optional dependency
    # does not prevent Django from loading this module.
    try:
        from livekit import api

    except ImportError:
        logger.exception(
            "The livekit-api package is not installed."
        )

        raise APIException(
            "Calling service is temporarily unavailable."
        )

    # Verify participant authorization.
    participant = validate_livekit_access(
        user=user,
        call=call,
    )

    # Do not issue tokens for invalid room records.
    if not call.room_id:
        raise ValidationError(
            "This call has no valid media room."
        )

    # -----------------------------------------------------
    # ALLOWED MEDIA SOURCES
    # -----------------------------------------------------

    if call.call_type == "audio":
        allowed_sources = [
            "microphone",
        ]

    elif call.call_type == "video":
        allowed_sources = [
            "microphone",
            "camera",
        ]

    else:
        raise ValidationError(
            "Unsupported call type."
        )

    # -----------------------------------------------------
    # PARTICIPANT IDENTITY
    # -----------------------------------------------------

    identity = generate_livekit_identity(user)

    # -----------------------------------------------------
    # VIDEO GRANTS
    # -----------------------------------------------------

    grants = api.VideoGrants(
        room_join=True,

        room=call.room_id,

        can_publish=True,

        can_subscribe=True,

        can_publish_data=False,

        can_publish_sources=allowed_sources,

        # No room administration permissions.
        room_admin=False,

        room_create=False,

        room_list=False,

        room_record=False,
    )

    # -----------------------------------------------------
    # GENERATE TOKEN
    # -----------------------------------------------------

    try:
        access_token = (
            api.AccessToken(
                config["api_key"],
                config["api_secret"],
            )
            .with_identity(identity)
            .with_grants(grants)
            .with_ttl(
                timedelta(
                    seconds=TOKEN_TTL_SECONDS
                )
            )
        )

        token = access_token.to_jwt()

    except Exception:
        logger.exception(
            "Failed to generate LiveKit access token. "
            "call_id=%s user_id=%s",
            call.id,
            user.id,
        )

        raise APIException(
            "Unable to generate call access token."
        )

    return {
        "token": token,
        "server_url": config["server_url"],
        "room_id": call.room_id,
        "identity": identity,
        "call_id": call.id,
        "call_type": call.call_type,
        "call_scope": call.call_scope,
        "call_status": call.status,
        "participant_status": participant.status,
        "expires_in": TOKEN_TTL_SECONDS,
    }


# =========================================================
# AUTHORIZED TOKEN REQUEST
# =========================================================

@transaction.atomic
def get_call_access_token(
    user,
    call_id,
):
    """
    Main service function for requesting a LiveKit token.

    Security checks:
        1. User must be authenticated.
        2. Call must exist.
        3. Call must still be active.
        4. User must be a participant.
        5. Participant must have accepted.
        6. User must still belong to the chat.
        7. Token must be restricted to the stored room.
    """

    validate_authenticated_user(user)

    # Lock the call before checking authorization.
    try:
        call = (
            Call.objects
            .select_for_update()
            .get(pk=call_id)
        )

    except Call.DoesNotExist:
        raise ValidationError(
            "Call does not exist."
        )

    # Lock the participant record.
    try:
        participant = (
            CallParticipant.objects
            .select_for_update()
            .get(
                call=call,
                user=user,
            )
        )

    except CallParticipant.DoesNotExist:
        raise PermissionDenied(
            "You are not a participant in this call."
        )

    # The participant must still belong to the chat.
    if call.chat_id:
        from chats.models import ChatParticipant

        is_active_member = ChatParticipant.objects.filter(
            chat_id=call.chat_id,
            user=user,
            deleted=False,
        ).exists()

        if not is_active_member:
            raise PermissionDenied(
                "You are no longer authorized to join this call."
            )

    # Verify the call and participant states.
    if call.status not in {
        "ringing",
        "ongoing",
    }:
        raise ValidationError(
            "This call is no longer active."
        )

    if participant.status not in {
        "accepted",
        "joined",
        "disconnected",
    }:
        raise PermissionDenied(
            "Accept the call before requesting media access."
        )

    return create_livekit_token(
        user=user,
        call=call,
    )