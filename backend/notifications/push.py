import logging

import requests

from django.conf import settings
from django.core.exceptions import ImproperlyConfigured


logger = logging.getLogger(__name__)


class PushDeliveryError(Exception):
    pass


class InvalidPushTokenError(PushDeliveryError):
    pass


DEFAULT_TIMEOUT = 10


def _get_node_configuration():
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

    return (
        node_url.rstrip("/"),
        internal_secret,
    )


def _post_to_node(
    *,
    path,
    payload,
):
    node_url, internal_secret = (
        _get_node_configuration()
    )

    endpoint = f"{node_url}{path}"

    headers = {
        "X-Tribe-Internal-Secret": internal_secret,
        "Content-Type": "application/json",
    }

    try:
        response = requests.post(
            endpoint,
            json=payload,
            headers=headers,
            timeout=DEFAULT_TIMEOUT,
        )

    except requests.Timeout as exc:
        logger.error(
            "Node request timed out. Endpoint=%s",
            path,
        )

        raise PushDeliveryError(
            "Node request timed out."
        ) from exc

    except requests.RequestException as exc:
        logger.exception(
            "Node request failed. Endpoint=%s",
            path,
        )

        raise PushDeliveryError(
            str(exc)
        ) from exc

    try:
        data = response.json()

    except ValueError:
        data = {}

    if response.status_code == 404:
        raise InvalidPushTokenError(
            data.get(
                "error",
                "Invalid push token.",
            )
        )

    if response.status_code >= 400:
        raise PushDeliveryError(
            data.get(
                "error",
                response.text,
            )
        )

    return data


# ==========================================
# NORMAL NOTIFICATION PUSH
# ==========================================

def send_to_device(
    *,
    token,
    notification,
    recipient_id=None,
):

    if not token:
        raise PushDeliveryError(
            "Push token is required."
        )

    if not isinstance(notification, dict):
        raise PushDeliveryError(
            "Notification must be a dictionary."
        )

    if recipient_id is None:
        raise PushDeliveryError(
            "Recipient ID is required."
        )

    return _post_to_node(
        path="/push/notification",
        payload={
            "token": token,
            "notification": notification,
            "recipientId": str(recipient_id),
        },
    )


# ==========================================
# CHAT PUSH
# ==========================================

def send_chat_to_device(
    *,
    token,
    notification,
):

    if not token:
        raise PushDeliveryError(
            "Push token is required."
        )

    if not isinstance(notification, dict):
        raise PushDeliveryError(
            "Notification must be a dictionary."
        )

    return _post_to_node(
        path="/push/chat",
        payload={
            "token": token,
            "notification": notification,
        },
    )

# ==========================================
# INCOMING CALL PUSH
# ==========================================

def send_call_to_device(
    *,
    token,
    call,
    recipient_id,
):
    """
    Send a dedicated incoming-call push through Node.js.

    This is separate from ordinary notifications
    and chat message pushes.
    """

    if not token:
        raise PushDeliveryError(
            "Push token is required."
        )

    if not isinstance(call, dict):
        raise PushDeliveryError(
            "Call payload must be a dictionary."
        )

    if not call.get("callId"):
        raise PushDeliveryError(
            "Call ID is required."
        )

    if not call.get("type") == "incoming_call":
        raise PushDeliveryError(
            "Invalid incoming-call payload."
        )

    if recipient_id is None:
        raise PushDeliveryError(
            "Recipient ID is required."
        )

    return _post_to_node(
        path="/push/call",
        payload={
            "token": token,
            "call": call,
            "recipientId": str(recipient_id),
        },
    )