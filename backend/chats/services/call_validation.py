from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.db.models import Q

from rest_framework.exceptions import (
    PermissionDenied,
    NotFound,
    ValidationError as DRFValidationError,
)

from chats.models import (
    Chat,
    ChatParticipant,
    Call,
    CallParticipant,
)


User = get_user_model()


# =========================================================
# CONSTANTS
# =========================================================

ACTIVE_CALL_STATUSES = (
    "ringing",
    "ongoing",
)

ACTIVE_PARTICIPANT_STATUSES = (
    "invited",
    "ringing",
    "accepted",
    "joined",
    "disconnected",
)

SUPPORTED_CHAT_TYPES = (
    "private",
    "group",
    "community",
)


# =========================================================
# AUTHENTICATION VALIDATION
# =========================================================

def validate_authenticated_user(user):
    """
    Ensure the request belongs to an authenticated,
    active user.
    """

    if not user or not user.is_authenticated:
        raise PermissionDenied(
            "Authentication is required to use calling."
        )

    if not user.is_active:
        raise PermissionDenied(
            "Your account is not active."
        )

    return user


# =========================================================
# CHAT VALIDATION
# =========================================================

def get_chat_for_call(chat_id):
    """
    Retrieve a chat or raise a controlled error.
    """

    try:
        return Chat.objects.get(pk=chat_id)

    except Chat.DoesNotExist:
        raise NotFound(
            "Chat does not exist."
        )


def get_active_chat_participants(chat):
    """
    Return users who are currently active members
    of the chat.

    Deleted chat memberships are excluded.
    """

    return User.objects.filter(
        chat_participations__chat=chat,
        chat_participations__deleted=False,
    ).distinct()


def validate_chat_membership(user, chat):
    """
    Ensure the user belongs to the chat and has
    not deleted their membership.
    """

    membership = ChatParticipant.objects.filter(
        chat=chat,
        user=user,
        deleted=False,
    ).first()

    if not membership:
        raise PermissionDenied(
            "You are not an active member of this chat."
        )

    return membership


def validate_chat_for_call(user, chat_id):
    """
    Validate that a user can initiate a call
    from a particular chat.

    Supports:
        - Private chats
        - Group chats
        - Community chats
    """

    validate_authenticated_user(user)

    chat = get_chat_for_call(chat_id)

    validate_chat_membership(
        user=user,
        chat=chat,
    )

    if chat.chat_type not in SUPPORTED_CHAT_TYPES:
        raise DRFValidationError(
            "Calls are not supported for this chat type."
        )

    participants = list(
        get_active_chat_participants(chat)
    )

    if chat.chat_type == "private":

        if len(participants) != 2:
            raise DRFValidationError(
                "A private call requires exactly two active chat members."
            )

        if user.id not in {
            participant.id for participant in participants
        }:
            raise PermissionDenied(
                "You cannot initiate a call in this chat."
            )

    elif chat.chat_type in ("group", "community"):

        if len(participants) < 2:
            raise DRFValidationError(
                "A group call requires at least two active members."
            )

    return chat, participants


# =========================================================
# CALL TYPE VALIDATION
# =========================================================

def validate_call_type(call_type):
    """
    Ensure the requested call type is supported.
    """

    allowed_types = {
        choice[0]
        for choice in Call.CALL_TYPE
    }

    if call_type not in allowed_types:
        raise DRFValidationError(
            "Invalid call type. Choose audio or video."
        )

    return call_type


def validate_call_scope(call_scope):
    """
    Ensure the call scope is supported.
    """

    allowed_scopes = {
        choice[0]
        for choice in Call.CALL_SCOPE
    }

    if call_scope not in allowed_scopes:
        raise DRFValidationError(
            "Invalid call scope."
        )

    return call_scope


def validate_chat_call_scope(chat, call_scope):
    """
    Ensure the call scope matches the chat type.

    Community chats use group-call functionality.
    """

    expected_scope = {
        "private": "private",
        "group": "group",
        "community": "group",
    }.get(chat.chat_type)

    if expected_scope is None:
        raise DRFValidationError(
            "Calls are not supported for this chat type."
        )

    if expected_scope != call_scope:
        raise DRFValidationError(
            "Call scope does not match the chat type."
        )

    return call_scope


# =========================================================
# CALL RETRIEVAL
# =========================================================

def get_call_for_user(user, call_id):
    """
    Retrieve a call only if the user is one of
    its participants.
    """

    validate_authenticated_user(user)

    call = (
        Call.objects
        .filter(
            pk=call_id,
            participants__user=user,
        )
        .distinct()
        .first()
    )

    if not call:
        raise NotFound(
            "Call not found."
        )

    return call


def validate_call_is_active(call):
    """
    Ensure a call is still active.
    """

    if call.status not in ACTIVE_CALL_STATUSES:
        raise DRFValidationError(
            "This call is no longer active."
        )

    return call


# =========================================================
# PARTICIPANT VALIDATION
# =========================================================

def get_call_participant(call, user):
    """
    Retrieve a user's participant record for a call.
    """

    participant = CallParticipant.objects.filter(
        call=call,
        user=user,
    ).first()

    if not participant:
        raise PermissionDenied(
            "You are not a participant in this call."
        )

    return participant


def validate_call_participant(
    user,
    call,
    allowed_statuses=None,
):
    """
    Validate that the user belongs to a call.

    Optionally restrict access to specific participant
    statuses.
    """

    validate_authenticated_user(user)

    participant = get_call_participant(
        call=call,
        user=user,
    )

    if allowed_statuses is not None:
        if participant.status not in allowed_statuses:
            raise PermissionDenied(
                "You are not allowed to perform this action."
            )

    return participant


def validate_call_initiator(user, call):
    """
    Only the user who initiated a call can perform
    initiator-only operations.
    """

    validate_authenticated_user(user)

    if call.initiator_id != user.id:
        raise PermissionDenied(
            "Only the caller can perform this action."
        )

    return call


def validate_invited_participant(user, call):
    """
    Ensure the user has an invitation that can be
    accepted.
    """

    participant = validate_call_participant(
        user=user,
        call=call,
        allowed_statuses=(
            "invited",
            "ringing",
        ),
    )

    if call.status != "ringing":
        raise DRFValidationError(
            "This call is no longer accepting participants."
        )

    return participant


# =========================================================
# CALL AVAILABILITY
# =========================================================

def get_user_active_calls(user):
    """
    Retrieve active calls involving a user.

    Used to prevent simultaneous calls.
    """

    return (
        Call.objects
        .filter(
            participants__user=user,
            status__in=ACTIVE_CALL_STATUSES,
        )
        .distinct()
    )


def user_is_in_active_call(user):
    """
    Check whether the user already has an active call.
    """

    return get_user_active_calls(user).exists()


def validate_user_available(user):
    """
    Prevent a user from starting or accepting another
    call while already participating in an active call.
    """

    validate_authenticated_user(user)

    if user_is_in_active_call(user):
        raise DRFValidationError(
            "You are already participating in another call."
        )

    return True


def validate_call_participants_available(users):
    """
    Check whether any proposed participants are
    already involved in active calls.

    Returns an empty list if everyone is available.
    Otherwise returns the unavailable user IDs.
    """

    user_ids = [
        user.id
        for user in users
    ]

    unavailable_ids = list(
        CallParticipant.objects.filter(
            user_id__in=user_ids,
            call__status__in=ACTIVE_CALL_STATUSES,
        )
        .values_list(
            "user_id",
            flat=True,
        )
        .distinct()
    )

    return unavailable_ids


# =========================================================
# LIVEKIT ACCESS VALIDATION
# =========================================================

def validate_livekit_access(user, call):
    """
    Validate whether a participant can obtain a
    LiveKit token.

    A room ID alone must never grant access.
    """

    validate_authenticated_user(user)

    validate_call_is_active(call)

    participant = get_call_participant(
        call=call,
        user=user,
    )

    allowed_statuses = (
        "accepted",
        "joined",
        "disconnected",
    )

    if participant.status not in allowed_statuses:
        raise PermissionDenied(
            "You must accept the call before joining."
        )

    if not call.room_id:
        raise DRFValidationError(
            "This call does not have a valid room."
        )

    return participant


# =========================================================
# GROUP MEMBERSHIP VALIDATION
# =========================================================

def validate_group_call(chat):
    """
    Ensure the chat supports group calling.

    Both group and community chats use group-call
    functionality.
    """

    if chat.chat_type not in ("group", "community"):
        raise DRFValidationError(
            "This operation is only available for group chats."
        )

    return chat


def validate_group_invitation(user, chat):
    """
    Ensure a proposed group-call participant is still
    an active member of the group.
    """

    validate_authenticated_user(user)

    validate_group_call(chat)

    return validate_chat_membership(
        user=user,
        chat=chat,
    )