import uuid
import logging

from datetime import timedelta

from django.conf import settings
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
    validate_chat_for_call,
    validate_call_type,
    validate_call_scope,
    validate_chat_call_scope,
    validate_call_initiator,
    validate_call_is_active,
    get_call_for_user,
    get_active_chat_participants,
    validate_chat_membership,
)

from chats.services.call_state import (
    ACTIVE_CALL_STATUSES,
    ACTIVE_PARTICIPANT_STATUSES,
    transition_participant,
    start_call,
    end_call,
    reject_call as reject_call_state,
    cancel_call as cancel_call_state,
    check_group_call_completion,
)

from chats.services.call_notification_service import (
    send_incoming_call_push,
    send_group_call_pushes,
)

logger = logging.getLogger(__name__)

User = get_user_model()


# =========================================================
# CONFIGURATION
# =========================================================

DEFAULT_RING_TIMEOUT = 45

RING_TIMEOUT = getattr(
    settings,
    "CALL_RING_TIMEOUT_SECONDS",
    DEFAULT_RING_TIMEOUT,
)


# =========================================================
# INTERNAL HELPERS
# =========================================================

def lock_user(user):
    """
    Lock a user row to serialize call availability
    checks involving that user.

    Call initiation and acceptance should use this
    before checking whether the user is busy.
    """

    try:
        return (
            User.objects
            .select_for_update()
            .get(pk=user.pk)
        )

    except User.DoesNotExist:
        raise PermissionDenied(
            "User account does not exist."
        )


def dispatch_incoming_call_push(call_id):
    """
    Send incoming-call pushes after the call transaction commits.
    """
    try:
        call = (
            Call.objects
            .select_related("initiator")
            .get(pk=call_id)
        )

        if call.status != "ringing":
            return

        if call.call_scope == "group":
            send_group_call_pushes(call)

        else:
            recipient = (
                CallParticipant.objects
                .filter(
                    call=call,
                    status="ringing",
                )
                .exclude(user=call.initiator)
                .select_related("user")
                .first()
            )

            if recipient:
                send_incoming_call_push(
                    call,
                    recipient.user,
                )

    except Exception:
        logger.exception(
            "Failed to dispatch incoming call push. Call=%s",
            call_id,
        )


def get_unavailable_user_ids(users, exclude_call_id=None):
    """
    Find users already participating in active calls.
    """

    user_ids = [
        user.id
        for user in users
    ]

    if not user_ids:
        return []

    queryset = CallParticipant.objects.filter(
        user_id__in=user_ids,
        call__status__in=ACTIVE_CALL_STATUSES,
    )

    if exclude_call_id is not None:
        queryset = queryset.exclude(
            call_id=exclude_call_id
        )

    return list(
        queryset
        .values_list("user_id", flat=True)
        .distinct()
    )


def validate_user_has_no_other_active_call(
    user,
    exclude_call_id=None,
):
    """
    Prevent a user from joining another active call.

    The current call can be excluded when accepting
    an invitation.
    """

    queryset = CallParticipant.objects.filter(
        user=user,
        call__status__in=ACTIVE_CALL_STATUSES,
    )

    if exclude_call_id is not None:
        queryset = queryset.exclude(
            call_id=exclude_call_id
        )

    if queryset.exists():
        raise ValidationError(
            "You are already participating in another call."
        )

    return True


def create_call_participant(
    call,
    user,
    status,
    answered_at=None,
):
    """
    Create a participant record.
    """

    return CallParticipant.objects.create(
        call=call,
        user=user,
        status=status,
        answered_at=answered_at,
    )


def get_call_response_data(call):
    """
    Return a consistent service-level call summary.

    This is not a DRF serializer.
    """

    participants = list(
        call.participants.select_related("user")
    )

    return {
        "call": call,
        "participants": participants,
        "room_id": call.room_id,
        "call_status": call.status,
        "call_type": call.call_type,
        "call_scope": call.call_scope,
    }


# =========================================================
# INITIATE CALL
# =========================================================

@transaction.atomic
def initiate_call(
    user,
    chat_id,
    call_type,
    call_scope=None,
):
    """
    Initiate a private or group call.

    Private calls:
        Recipient is derived from the two active
        chat members. The client cannot choose an
        arbitrary recipient.

    Group calls:
        Active group members are considered for
        invitations. Users already in another call
        are excluded from the invitation list.

    Returns:
        {
            "call": Call,
            "participants": [...],
            "room_id": str,
            "call_status": str,
            "call_type": str,
            "call_scope": str,
            "unavailable_user_ids": [...]
        }
    """

    validate_authenticated_user(user)

    # Serialize call initiation for this user.
    locked_user = lock_user(user)

    # Caller cannot initiate another active call.
    validate_user_has_no_other_active_call(
        locked_user
    )

    # Validate chat and retrieve active members.
    chat, chat_users = validate_chat_for_call(
        user=locked_user,
        chat_id=chat_id,
    )

    validate_call_type(call_type)

    # Derive scope from the actual chat.
    expected_scope = (
        "private"
        if chat.chat_type == "private"
        else "group"
    )

    if call_scope is None:
        call_scope = expected_scope

    validate_call_scope(call_scope)

    validate_chat_call_scope(
        chat=chat,
        call_scope=call_scope,
    )

    # Never trust a recipient ID supplied by the client.
    recipients = [
        participant
        for participant in chat_users
        if participant.id != locked_user.id
    ]

    if not recipients:
        raise ValidationError(
            "There are no other active chat members to call."
        )

    unavailable_user_ids = get_unavailable_user_ids(
        recipients
    )

    unavailable_set = set(unavailable_user_ids)

    # Private call: keep the recipient even when busy,
    # so we can persist the call and record its busy result.
    #
    # Group call: only invite available members.
    if call_scope == "private":
        invitees = recipients

    else:
        invitees = [
            recipient
            for recipient in recipients
            if recipient.id not in unavailable_set
        ]

        if not invitees:
            raise ValidationError({
                "message": "No group members are currently available.",
                "unavailable_user_ids": unavailable_user_ids,
            })

    now = timezone.now()

    room_id = f"tribe-call-{uuid.uuid4().hex}"

    call = Call.objects.create(
        chat=chat,
        initiator=locked_user,
        room_id=room_id,
        call_type=call_type,
        call_scope=call_scope,
        status="ringing",
        ringing_expires_at=now + timedelta(
            seconds=RING_TIMEOUT
        ),
    )

    # The initiator has accepted their own outgoing call.
    create_call_participant(
        call=call,
        user=locked_user,
        status="accepted",
        answered_at=now,
    )

    # Create incoming-call participants.
    for recipient in invitees:
        create_call_participant(
            call=call,
            user=recipient,
            status="ringing",
        )

    # If the private recipient is already busy,
    # persist the call as busy instead of sending
    # an incoming-call notification.
    if (
        call_scope == "private"
        and recipients[0].id in unavailable_set
    ):
        from chats.services.call_state import mark_call_busy

        call = mark_call_busy(
            call_id=call.id,
            ended_by=recipients[0],
        )

    # Dispatch incoming-call Socket.IO event and push
    # only when the call is actually ringing.
    if call.status == "ringing":
    
        from chats.services.call_signaling_service import (
            notify_call_participants,
        )
    
        # Foreground recipients receive the in-app event.
        notify_call_participants(
            call,
            event="call:incoming",
            exclude_user_ids=[locked_user.id],
        )
    
        # Background/offline recipients can receive FCM.
        transaction.on_commit(
            lambda call_id=call.id: dispatch_incoming_call_push(
                call_id
            )
        )

    result = get_call_response_data(call)

    result["unavailable_user_ids"] = unavailable_user_ids

    return result


# =========================================================
# ACCEPT CALL
# =========================================================

@transaction.atomic
def accept_call(user, call_id):
    """
    Accept an incoming private or group call.

    Acceptance does not start the LiveKit session.

    The call becomes ongoing only after the first
    invited participant successfully joins LiveKit
    and confirms through join_call().
    """

    validate_authenticated_user(user)

    locked_user = lock_user(user)

    # Retrieve and lock the call.
    call = get_call_for_user(
        user=locked_user,
        call_id=call_id,
    )

    call = (
        Call.objects
        .select_for_update()
        .get(pk=call.id)
    )

    # Only active calls can be accepted.
    if call.status not in {
        "ringing",
        "ongoing",
    }:
        raise ValidationError(
            "This call is no longer accepting participants."
        )

    # Check chat membership.
    if call.chat_id:
        validate_chat_membership(
            user=locked_user,
            chat=call.chat,
        )

    # Prevent participation in another active call.
    validate_user_has_no_other_active_call(
        locked_user,
        exclude_call_id=call.id,
    )

    # Retrieve and lock participant.
    try:
        participant = (
            CallParticipant.objects
            .select_for_update()
            .get(
                call=call,
                user=locked_user,
            )
        )

    except CallParticipant.DoesNotExist:
        raise PermissionDenied(
            "You are not invited to this call."
        )

    # Already accepted or joined.
    # Make acceptance idempotent for retries.
    if participant.status in {
        "accepted",
        "joined",
    }:
        return {
            "call": call,
            "participant": participant,
            "room_id": call.room_id,
            "call_status": call.status,
        }

    # Only invited participants can accept.
    if participant.status not in {
        "invited",
        "ringing",
    }:
        raise ValidationError(
            "You cannot accept this call in its current state."
        )

    # Record acceptance.
    participant = transition_participant(
        call_id=call.id,
        user_id=locked_user.id,
        new_status="accepted",
    )

    # Refresh database state.
    participant.refresh_from_db()
    call.refresh_from_db()

    logger.info(
        "CALL ACCEPTED | call_id=%s | user_id=%s | participant_status=%s | call_status=%s",
        call.id,
        locked_user.id,
        participant.status,
        call.status,
    )

    return {
        "call": call,
        "participant": participant,
        "room_id": call.room_id,
        "call_status": call.status,
    }


# =========================================================
# REJECT CALL
# =========================================================

@transaction.atomic
def reject_incoming_call(user, call_id):
    """
    Reject an incoming call.

    Private:
        Ends the call.

    Group:
        Declines only this participant.
    """

    validate_authenticated_user(user)

    locked_user = lock_user(user)

    call = get_call_for_user(
        user=locked_user,
        call_id=call_id,
    )

    call = (
        Call.objects
        .select_for_update()
        .get(pk=call.id)
    )

    if call.status not in {
        "ringing",
        "ongoing",
    }:
        raise ValidationError(
            "This call is no longer active."
        )

    if call.chat_id:
        validate_chat_membership(
            user=locked_user,
            chat=call.chat,
        )

    return reject_call_state(
        call_id=call.id,
        user_id=locked_user.id,
    )


# =========================================================
# CANCEL OUTGOING CALL
# =========================================================

@transaction.atomic
def cancel_outgoing_call(user, call_id):
    """
    Cancel a ringing outgoing call.

    Only the initiator can cancel it.
    """

    validate_authenticated_user(user)

    locked_user = lock_user(user)

    call = get_call_for_user(
        user=locked_user,
        call_id=call_id,
    )

    validate_call_initiator(
        user=locked_user,
        call=call,
    )

    return cancel_call_state(
        call_id=call.id,
        ended_by=locked_user,
    )


# =========================================================
# LEAVE CALL
# =========================================================

@transaction.atomic
def leave_call(user, call_id):
    """
    Leave an active call.

    Private:
        Leaving ends the call.

    Group:
        Only the current participant is marked as left.
        The group call continues while other participants
        remain.
    """

    validate_authenticated_user(user)

    locked_user = lock_user(user)

    call = get_call_for_user(
        user=locked_user,
        call_id=call_id,
    )

    call = (
        Call.objects
        .select_for_update()
        .get(pk=call.id)
    )

    if call.status not in {
        "ringing",
        "ongoing",
    }:
        raise ValidationError(
            "This call has already ended."
        )

    participant = (
        CallParticipant.objects
        .select_for_update()
        .filter(
            call=call,
            user=locked_user,
        )
        .first()
    )

    if not participant:
        raise PermissionDenied(
            "You are not a participant in this call."
        )

    if participant.status not in {
        "accepted",
        "joined",
        "disconnected",
    }:
        raise ValidationError(
            "You have not joined this call."
        )

    if call.call_scope == "private":
        return end_call(
            call_id=call.id,
            end_reason="completed",
            ended_by=locked_user,
            final_status="ended",
        )

    # Group call: leave only this participant.
    participant = transition_participant(
        call_id=call.id,
        user_id=locked_user.id,
        new_status="left",
    )

    call = check_group_call_completion(
        call_id=call.id
    )

    return {
        "call": call,
        "participant": participant,
        "call_status": call.status,
    }


# =========================================================
# END GROUP CALL
# =========================================================

@transaction.atomic
def end_group_call(user, call_id):
    """
    End the entire group call.

    Only the initiator can end the whole call
    through this operation.
    """

    validate_authenticated_user(user)

    locked_user = lock_user(user)

    call = get_call_for_user(
        user=locked_user,
        call_id=call_id,
    )

    call = (
        Call.objects
        .select_for_update()
        .get(pk=call.id)
    )

    if call.call_scope != "group":
        raise ValidationError(
            "This operation is only available for group calls."
        )

    validate_call_initiator(
        user=locked_user,
        call=call,
    )

    return end_call(
        call_id=call.id,
        end_reason="host_ended",
        ended_by=locked_user,
        final_status="ended",
    )


# =========================================================
# GET USER'S ACTIVE CALLS
# =========================================================

def get_user_active_calls(user):
    """
    Return active calls involving a user.
    """

    validate_authenticated_user(user)

    return (
        Call.objects
        .filter(
            participants__user=user,
            status__in=ACTIVE_CALL_STATUSES,
        )
        .distinct()
        .prefetch_related("participants")
        .order_by("-created_at")
    )