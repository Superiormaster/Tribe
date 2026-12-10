import logging

from django.conf import settings
from django.core.exceptions import ImproperlyConfigured

from rest_framework.exceptions import (
    PermissionDenied,
    ValidationError,
)

from chats.models import Call
from chats.services.call_token_service import generate_livekit_identity


logger = logging.getLogger(__name__)


# =========================================================
# CONFIGURATION
# =========================================================

DEFAULT_EMPTY_TIMEOUT = 60
DEFAULT_MAX_PARTICIPANTS = 50


def get_room_configuration():
    """
    Validate LiveKit configuration.
    """

    api_key = getattr(settings, "LIVEKIT_API_KEY", "")
    api_secret = getattr(settings, "LIVEKIT_API_SECRET", "")
    livekit_url = getattr(settings, "LIVEKIT_URL", "")

    if not api_key or not api_secret or not livekit_url:
        raise ImproperlyConfigured(
            "LiveKit configuration is incomplete."
        )

    return {
        "url": livekit_url,
        "api_key": api_key,
        "api_secret": api_secret,
    }


# =========================================================
# LIVEKIT CLIENT
# =========================================================

def get_livekit_client():
    """
    Return the LiveKit API client.

    The caller is responsible for closing the client.
    """

    from livekit import api

    config = get_room_configuration()

    return api.LiveKitAPI(
        url=config["url"],
        api_key=config["api_key"],
        api_secret=config["api_secret"],
    )


# =========================================================
# CREATE CALL ROOM
# =========================================================

async def create_call_room(call):
    """
    Create a LiveKit room for an existing database call.

    Room creation is idempotent at the application level:
    if the room already exists, it will be reused.
    """

    from livekit import api

    if not isinstance(call, Call):
        raise ValidationError("Invalid call.")

    if not call.room_id:
        raise ValidationError("Call has no room ID.")

    if call.status not in ("ringing", "ongoing"):
        raise ValidationError(
            "Cannot create a room for an inactive call."
        )

    participant_count = call.participants.count()

    if participant_count < 2:
        raise ValidationError(
            "A call must have at least two participants."
        )

    max_participants = max(
        participant_count,
        DEFAULT_MAX_PARTICIPANTS if call.call_scope == "group"
        else 2,
    )

    lkapi = get_livekit_client()

    try:
        room = await lkapi.room.create_room(
            api.CreateRoomRequest(
                name=call.room_id,
                empty_timeout=DEFAULT_EMPTY_TIMEOUT,
                max_participants=max_participants,
            )
        )

        logger.info(
            "Created LiveKit room %s for call %s.",
            call.room_id,
            call.id,
        )

        return room

    finally:
        await lkapi.aclose()


# =========================================================
# DELETE CALL ROOM
# =========================================================

async def delete_call_room(call):
    """
    Delete a LiveKit room and disconnect its participants.

    Only terminal calls can have their rooms deleted.
    """

    if not isinstance(call, Call):
        raise ValidationError("Invalid call.")

    if call.status in ("ringing", "ongoing"):
        raise ValidationError(
            "Cannot delete the room while the call is active."
        )

    if not call.room_id:
        return False

    lkapi = get_livekit_client()

    try:
        from livekit import api

        await lkapi.room.delete_room(
            api.DeleteRoomRequest(
                room=call.room_id
            )
        )

        logger.info(
            "Deleted LiveKit room %s for call %s.",
            call.room_id,
            call.id,
        )

        return True

    except Exception as exc:
        # A room may already have been removed automatically.
        logger.warning(
            "Could not delete LiveKit room %s: %s",
            call.room_id,
            str(exc),
        )

        return False

    finally:
        await lkapi.aclose()


# =========================================================
# LIST ROOM PARTICIPANTS
# =========================================================

async def list_call_room_participants(call):
    """
    Return participants currently connected to a LiveKit room.
    """

    from livekit import api

    if not isinstance(call, Call):
        raise ValidationError("Invalid call.")

    if not call.room_id:
        raise ValidationError("Call has no room ID.")

    lkapi = get_livekit_client()

    try:
        result = await lkapi.room.list_participants(
            api.ListParticipantsRequest(
                room=call.room_id
            )
        )

        return result.participants

    finally:
        await lkapi.aclose()


# =========================================================
# REMOVE PARTICIPANT FROM LIVEKIT ROOM
# =========================================================

async def remove_call_room_participant(
    call,
    participant_user,
    requested_by,
):
    """
    Remove a participant from a LiveKit room.

    Only the call initiator can remove another participant.
    This operation is intended for group calls.
    """

    from livekit import api

    if not isinstance(call, Call):
        raise ValidationError("Invalid call.")

    if call.call_scope != "group":
        raise ValidationError(
            "Participant removal is only available for group calls."
        )

    if call.status not in ("ringing", "ongoing"):
        raise ValidationError("Call is no longer active.")

    if requested_by.pk != call.initiator_id:
        raise PermissionDenied(
            "Only the call initiator can remove participants."
        )

    participant = call.participants.filter(
        user=participant_user
    ).first()

    if not participant:
        raise ValidationError(
            "User is not a participant in this call."
        )

    if participant.user_id == call.initiator_id:
        raise ValidationError(
            "The call initiator cannot remove themselves."
        )

    identity = generate_livekit_identity(
        participant_user
    )

    lkapi = get_livekit_client()

    try:
        await lkapi.room.remove_participant(
            api.RoomParticipantIdentity(
                room=call.room_id,
                identity=identity,
            )
        )

        logger.info(
            "Removed user %s from LiveKit room %s.",
            participant_user.pk,
            call.room_id,
        )

        return True

    finally:
        await lkapi.aclose()


# =========================================================
# CHECK ROOM PARTICIPANTS
# =========================================================

async def is_user_in_call_room(call, user):
    """
    Check whether a user is currently connected to the room.
    """

    participants = await list_call_room_participants(call)

    identity = generate_livekit_identity(user)

    return any(
        participant.identity == identity
        for participant in participants
    )