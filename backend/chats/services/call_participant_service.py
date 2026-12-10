from django.contrib.auth import get_user_model
from django.db import transaction
from django.utils import timezone

from rest_framework.exceptions import (
    PermissionDenied,
    ValidationError,
)

from chats.models import (
    Call,
    CallParticipant,
)

from chats.services.call_validation import (
    validate_authenticated_user,
    get_call_for_user,
    get_call_participant,
    validate_call_is_active,
    validate_call_initiator,
)

from chats.services.call_state import (
    transition_participant,
    start_call,
    mark_participant_disconnected as disconnect_participant_state,
    mark_participant_reconnected as reconnect_participant_state,
    check_group_call_completion,
)


User = get_user_model()


# =========================================================
# INTERNAL HELPERS
# =========================================================

def lock_call(call_id):
    """
    Retrieve and lock a call before changing
    participant information.
    """

    try:
        return (
            Call.objects
            .select_for_update()
            .get(pk=call_id)
        )

    except Call.DoesNotExist:
        raise ValidationError(
            "Call does not exist."
        )


def lock_participant(call, user):
    """
    Retrieve and lock a participant record.
    """

    try:
        return (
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


def validate_participant_can_join(participant):
    """
    Check whether a participant has accepted
    an invitation and can join the media room.
    """

    if participant.status != "accepted":
        raise ValidationError(
            "You must accept the call before joining."
        )

    return participant


def validate_camera_for_call(call, camera_on):
    """
    Prevent camera activation in audio-only calls.
    """

    if camera_on and call.call_type != "video":
        raise ValidationError(
            "Camera cannot be enabled in an audio call."
        )


# =========================================================
# JOIN CALL
# =========================================================

@transaction.atomic
def join_call(user, call_id):
    """
    Mark an accepted participant as joined.

    The client must call this endpoint only after
    successfully connecting to the LiveKit room.

    The initiator joining alone does not start the call.

    The first invited participant to join starts
    the call.
    """

    validate_authenticated_user(user)

    call = lock_call(call_id)

    validate_call_is_active(call)

    participant = lock_participant(
        call=call,
        user=user,
    )

    validate_participant_can_join(participant)

    if call.chat_id:
        from chats.models import ChatParticipant

        is_member = ChatParticipant.objects.filter(
            chat_id=call.chat_id,
            user=user,
            deleted=False,
        ).exists()

        if not is_member:
            raise PermissionDenied(
                "You are no longer an active member of this chat."
            )

    # Mark participant as joined.
    participant = transition_participant(
        call_id=call.id,
        user_id=user.id,
        new_status="joined",
    )

    # The first invited participant to join starts
    # either a private or group/community call.
    if (
        call.status == "ringing"
        and user.id != call.initiator_id
    ):
        call = start_call(
            call_id=call.id
        )
    else:
        call.refresh_from_db()

    return {
        "call": call,
        "participant": participant,
        "status": participant.status,
    }


# =========================================================
# DISCONNECT PARTICIPANT
# =========================================================

@transaction.atomic
def mark_participant_disconnected(
    user,
    call_id,
):
    """
    Mark a participant as temporarily disconnected.

    This should be called when the signaling/media
    layer confirms a connection interruption.

    Do not call it merely because a mobile app enters
    the background.
    """

    validate_authenticated_user(user)

    call = lock_call(call_id)

    validate_call_is_active(call)

    if call.status != "ongoing":
        raise ValidationError(
            "Only ongoing calls support reconnection."
        )

    participant = lock_participant(
        call=call,
        user=user,
    )

    if participant.status != "joined":
        raise ValidationError(
            "Only joined participants can disconnect."
        )

    participant = disconnect_participant_state(
        call_id=call.id,
        user_id=user.id,
    )

    return {
        "call": call,
        "participant": participant,
        "status": participant.status,
    }


# =========================================================
# RECONNECT PARTICIPANT
# =========================================================

@transaction.atomic
def reconnect_participant(
    user,
    call_id,
):
    """
    Restore a disconnected participant.

    The call must remain ongoing and the participant
    must still be authorized to join.
    """

    validate_authenticated_user(user)

    call = lock_call(call_id)

    validate_call_is_active(call)

    if call.status != "ongoing":
        raise ValidationError(
            "This call is no longer available."
        )

    participant = lock_participant(
        call=call,
        user=user,
    )

    if call.chat_id:
        from chats.models import ChatParticipant

        is_member = ChatParticipant.objects.filter(
            chat_id=call.chat_id,
            user=user,
            deleted=False,
        ).exists()

        if not is_member:
            raise PermissionDenied(
                "You are no longer an active member of this chat."
            )

    if participant.status != "disconnected":
        raise ValidationError(
            "You do not have a disconnected call session."
        )

    participant = reconnect_participant_state(
        call_id=call.id,
        user_id=user.id,
    )

    return {
        "call": call,
        "participant": participant,
        "status": participant.status,
    }


# =========================================================
# REMOVE PARTICIPANT
# =========================================================

@transaction.atomic
def remove_participant(
    user,
    call_id,
    participant_user_id,
):
    """
    Remove a participant from a group call.

    Only the call initiator can remove participants
    through this operation.

    A removed participant cannot rejoin the same call.
    """

    validate_authenticated_user(user)

    call = lock_call(call_id)

    validate_call_is_active(call)

    if call.call_scope != "group":
        raise ValidationError(
            "Participants cannot be individually removed from private calls."
        )

    validate_call_initiator(
        user=user,
        call=call,
    )

    if participant_user_id == user.id:
        raise ValidationError(
            "You cannot remove yourself. Use the leave operation."
        )

    participant = (
        CallParticipant.objects
        .select_for_update()
        .filter(
            call=call,
            user_id=participant_user_id,
        )
        .first()
    )

    if not participant:
        raise ValidationError(
            "Participant does not exist in this call."
        )

    if participant.status in {
        "declined",
        "missed",
        "left",
        "removed",
    }:
        raise ValidationError(
            "This participant is no longer active in the call."
        )

    participant = transition_participant(
        call_id=call.id,
        user_id=participant.user_id,
        new_status="removed",
    )

    call = check_group_call_completion(
        call_id=call.id
    )

    return {
        "call": call,
        "participant": participant,
        "status": participant.status,
        "call_status": call.status,
    }


# =========================================================
# MICROPHONE STATE
# =========================================================

@transaction.atomic
def update_microphone_state(
    user,
    call_id,
    mic_on,
):
    """
    Update the participant's microphone state.

    This records the desired/current application state.
    The actual microphone must also be changed through
    the LiveKit client SDK.
    """

    validate_authenticated_user(user)

    if not isinstance(mic_on, bool):
        raise ValidationError(
            "mic_on must be a boolean."
        )

    call = lock_call(call_id)

    validate_call_is_active(call)

    participant = lock_participant(
        call=call,
        user=user,
    )

    if participant.status not in {
        "accepted",
        "joined",
        "disconnected",
    }:
        raise PermissionDenied(
            "You cannot change microphone settings in this state."
        )

    participant.mic_on = mic_on

    participant.save(
        update_fields=["mic_on"]
    )

    return {
        "call": call,
        "participant": participant,
        "mic_on": participant.mic_on,
    }


# =========================================================
# CAMERA STATE
# =========================================================

@transaction.atomic
def update_camera_state(
    user,
    call_id,
    camera_on,
):
    """
    Update the participant's camera state.

    Camera activation is only allowed for video calls.
    """

    validate_authenticated_user(user)

    if not isinstance(camera_on, bool):
        raise ValidationError(
            "camera_on must be a boolean."
        )

    call = lock_call(call_id)

    validate_call_is_active(call)

    validate_camera_for_call(
        call=call,
        camera_on=camera_on,
    )

    participant = lock_participant(
        call=call,
        user=user,
    )

    if participant.status not in {
        "accepted",
        "joined",
        "disconnected",
    }:
        raise PermissionDenied(
            "You cannot change camera settings in this state."
        )

    participant.camera_on = camera_on

    participant.save(
        update_fields=["camera_on"]
    )

    return {
        "call": call,
        "participant": participant,
        "camera_on": participant.camera_on,
    }


# =========================================================
# PARTICIPANT DETAILS
# =========================================================

def get_call_participants(user, call_id):
    """
    Retrieve participants for a call.

    Only call participants can access this information.
    """

    validate_authenticated_user(user)

    call = get_call_for_user(
        user=user,
        call_id=call_id,
    )

    return (
        CallParticipant.objects
        .filter(call=call)
        .select_related("user")
        .order_by("invited_at")
    )


# =========================================================
# PARTICIPANT SUMMARY
# =========================================================

def get_participant_summary(user, call_id):
    """
    Return a structured summary of call participants.
    """

    call = get_call_for_user(
        user=user,
        call_id=call_id,
    )

    participants = get_call_participants(
        user=user,
        call_id=call_id,
    )

    return {
        "call_id": call.id,
        "call_status": call.status,
        "call_scope": call.call_scope,
        "call_type": call.call_type,
        "participants": [
            {
                "user_id": participant.user_id,
                "username": participant.user.username,
                "status": participant.status,
                "mic_on": participant.mic_on,
                "camera_on": participant.camera_on,
                "invited_at": participant.invited_at,
                "answered_at": participant.answered_at,
                "joined_at": participant.joined_at,
                "left_at": participant.left_at,
            }
            for participant in participants
        ],
    }