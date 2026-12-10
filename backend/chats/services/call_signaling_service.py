import logging

import requests

from django.conf import settings
from django.core.exceptions import ImproperlyConfigured

from rest_framework.exceptions import APIException, ValidationError
from django.db import transaction


logger = logging.getLogger(__name__)


# =========================================================
# CONFIGURATION
# =========================================================

DEFAULT_TIMEOUT = 10

CALL_EVENT_ENDPOINT = "/internal/calls/event"


def get_node_configuration():
    """
    Get internal Node.js signaling configuration.
    """

    node_url = getattr(
        settings,
        "NODE_URL",
        "",
    )

    internal_secret = getattr(
        settings,
        "NODE_INTERNAL_SECRET",
        "",
    )

    if not node_url:
        raise ImproperlyConfigured(
            "NODE_URL is not configured."
        )

    if not internal_secret:
        raise ImproperlyConfigured(
            "NODE_INTERNAL_SECRET is not configured."
        )

    return {
        "url": node_url.rstrip("/"),
        "secret": internal_secret,
    }


# =========================================================
# EVENT VALIDATION
# =========================================================

SUPPORTED_CALL_EVENTS = {
    "call:incoming",
    "call:ringing",
    "call:accepted",
    "call:rejected",
    "call:busy",
    "call:cancelled",
    "call:missed",
    "call:ended",
    "call:participant_joined",
    "call:participant_left",
    "call:participant_removed",
    "call:reconnecting",
    "call:reconnected",
    "call:media_state",
    "call:error",
}


def validate_call_event(event):
    if event not in SUPPORTED_CALL_EVENTS:
        raise ValidationError(
            f"Unsupported call event: {event}"
        )

def dispatch_call_event_on_commit(
    *,
    event,
    user_ids,
    payload,
):
    """
    Dispatch a Socket.IO event after the
    surrounding database transaction commits.
    """

    validate_call_event(event)

    recipients = normalize_user_ids(
        user_ids
    )

    if not isinstance(payload, dict):
        raise ValidationError(
            "Call event payload must be an object."
        )

    def dispatch():

        try:

            send_call_event(
                event=event,
                user_ids=recipients,
                payload=payload,
            )

        except Exception:

            logger.exception(
                "Call event dispatch failed. "
                "Event=%s Recipients=%s",
                event,
                recipients,
            )

    transaction.on_commit(dispatch)

# =========================================================
# USER ID NORMALIZATION
# =========================================================

def normalize_user_ids(user_ids):
    """
    Normalize and deduplicate recipient IDs.
    """

    if user_ids is None:
        raise ValidationError(
            "At least one recipient is required."
        )

    if isinstance(user_ids, (str, int)):
        user_ids = [user_ids]

    normalized = []

    for user_id in user_ids:
        try:
            value = int(user_id)

            if value <= 0:
                raise ValueError

        except (TypeError, ValueError):
            raise ValidationError(
                "Invalid recipient user ID."
            )

        if value not in normalized:
            normalized.append(value)

    if not normalized:
        raise ValidationError(
            "At least one recipient is required."
        )

    return normalized


# =========================================================
# SEND EVENT TO NODE
# =========================================================

def send_call_event(
    *,
    event,
    user_ids,
    payload,
    timeout=DEFAULT_TIMEOUT,
):
    """
    Send an authorized call event to the Node.js server.

    Node.js is responsible for emitting the event to
    the corresponding Socket.IO user rooms.

    This function does not authorize call actions.
    Authorization must happen in the Django call services.
    """

    validate_call_event(event)

    recipients = normalize_user_ids(user_ids)

    if not isinstance(payload, dict):
        raise ValidationError(
            "Call event payload must be an object."
        )

    config = get_node_configuration()

    endpoint = (
        f"{config['url']}{CALL_EVENT_ENDPOINT}"
    )

    request_payload = {
        "event": event,
        "userIds": recipients,
        "payload": payload,
    }

    headers = {
        "X-Tribe-Internal-Secret": config["secret"],
        "Content-Type": "application/json",
    }

    try:
        response = requests.post(
            endpoint,
            json=request_payload,
            headers=headers,
            timeout=timeout,
        )

        response.raise_for_status()

    except requests.Timeout as exc:
        logger.error(
            "Node call signaling timed out. Event=%s Recipients=%s",
            event,
            recipients,
        )

        raise APIException(
            "Call signaling service timed out."
        ) from exc

    except requests.RequestException as exc:
        logger.exception(
            "Node call signaling failed. Event=%s Recipients=%s",
            event,
            recipients,
        )

        raise APIException(
            "Unable to deliver call signaling event."
        ) from exc

    try:
        result = response.json()

    except ValueError:
        result = {}

    logger.info(
        "Call event dispatched. Event=%s Recipients=%s",
        event,
        recipients,
    )

    return {
        "success": True,
        "event": event,
        "recipients": recipients,
        "node_response": result,
    }


# =========================================================
# CALL EVENT PAYLOAD
# =========================================================

def build_call_event_payload(
    call,
    *,
    actor=None,
    extra=None,
):
    """
    Build a consistent payload for Socket.IO call events.
    """

    payload = {
        "callId": str(call.id),
        "roomId": call.room_id,
        "callType": call.call_type,
        "callScope": call.call_scope,
        "status": call.status,
        "initiatorId": str(call.initiator_id),
        "chatId": str(call.chat_id or ""),
        "createdAt": call.created_at.isoformat(),
    }

    if actor is not None:
        payload["actorId"] = str(actor.pk)

    if call.started_at:
        payload["startedAt"] = call.started_at.isoformat()

    if call.ended_at:
        payload["endedAt"] = call.ended_at.isoformat()

    if extra:
        if not isinstance(extra, dict):
            raise ValidationError(
                "Extra event data must be an object."
            )

        payload.update(extra)

    return payload


# =========================================================
# SEND EVENT TO CALL PARTICIPANTS
# =========================================================

def notify_call_participants(
    call,
    *,
    event,
    exclude_user_ids=None,
    actor=None,
    extra=None,
):

    validate_call_event(event)

    participant_ids = list(
        call.participants.values_list(
            "user_id",
            flat=True,
        )
    )

    excluded = {
        int(user_id)
        for user_id in (exclude_user_ids or [])
    }

    recipients = [
        user_id
        for user_id in participant_ids
        if user_id not in excluded
    ]

    if not recipients:
        return {
            "success": True,
            "event": event,
            "recipients": [],
        }

    payload = build_call_event_payload(
        call,
        actor=actor,
        extra=extra,
    )

    dispatch_call_event_on_commit(
        event=event,
        user_ids=recipients,
        payload=payload,
    )

    return {
        "success": True,
        "event": event,
        "recipients": recipients,
        "scheduled": True,
    }


# =========================================================
# SEND EVENT TO SPECIFIC USER
# =========================================================

def notify_call_user(
    call,
    user,
    *,
    event,
    actor=None,
    extra=None,
):

    validate_call_event(event)

    is_participant = call.participants.filter(
        user=user
    ).exists()

    if not is_participant:
        raise ValidationError(
            "User is not a participant in this call."
        )

    payload = build_call_event_payload(
        call,
        actor=actor,
        extra=extra,
    )

    dispatch_call_event_on_commit(
        event=event,
        user_ids=[user.pk],
        payload=payload,
    )

    return {
        "success": True,
        "event": event,
        "recipients": [user.pk],
        "scheduled": True,
    }