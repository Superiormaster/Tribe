import base64
import json

from datetime import datetime

from django.db.models import Q

from django.utils import timezone
from django.utils.dateparse import parse_datetime

from chats.models import Call
from chats.serializers import CallSerializer


# Timeline ordering:
# Messages come before calls when timestamps are identical.
TIMELINE_RANK = {
    "message": 0,
    "call": 1,
}


def get_private_chat_calls(chat_id, user):
    """
    Retrieve calls belonging to a private conversation.

    The user must belong to the chat and must have
    participated in or initiated the call.
    """

    return (
        Call.objects
        .filter(
            chat_id=chat_id,
            chat__participants__user=user,
        )
        .filter(
            Q(participants__user=user)
            | Q(initiator=user)
        )
        .exclude(is_deleted=True)
        .exclude(hidden_for=user)
        .select_related(
            "chat",
            "chat__community",
            "initiator",
            "ended_by",
        )
        .prefetch_related(
            "participants",
            "participants__user",
        )
        .distinct()
    )


def get_community_calls(community_id, user):
    """
    Retrieve calls belonging to a community conversation.

    The user must be a community member and must have
    participated in or initiated the call.
    """

    return (
        Call.objects
        .filter(
            chat__community_id=community_id,
            chat__community__memberships__user=user,
        )
        .filter(
            Q(participants__user=user)
            | Q(initiator=user)
        )
        .exclude(is_deleted=True)
        .exclude(hidden_for=user)
        .select_related(
            "chat",
            "chat__community",
            "initiator",
            "ended_by",
        )
        .prefetch_related(
            "participants",
            "participants__user",
        )
        .distinct()
    )


def serialize_call_timeline(calls, user, request):
    """
    Serialize calls with the authenticated viewer's
    individual participation information.

    Participants are already prefetched, so this avoids
    an additional database query for every call.
    """

    calls = list(calls)

    serialized_calls = CallSerializer(
        calls,
        many=True,
        context={
            "request": request,
        },
    ).data

    results = []

    for call, serialized in zip(
        calls,
        serialized_calls,
    ):
        participant = next(
            (
                participant
                for participant in call.participants.all()
                if participant.user_id == user.id
            ),
            None,
        )

        item = dict(serialized)

        item.update({
            "item_type": "call",

            "viewer_participant_status": (
                participant.status
                if participant
                else None
            ),

            "viewer_joined_at": (
                participant.joined_at
                if participant
                else None
            ),
        })

        results.append(item)

    return results


# =========================================
# COMPOSITE TIMELINE CURSOR
# =========================================

def encode_timeline_cursor(item):
    """
    Encode the last displayed timeline event.

    Cursor contains:
    - created_at
    - item_type
    - id
    """

    payload = {
        "created_at": item["created_at"],
        "item_type": item["item_type"],
        "id": int(item["id"]),
    }

    raw = json.dumps(
        payload,
        separators=(",", ":"),
    ).encode("utf-8")

    return base64.urlsafe_b64encode(
        raw
    ).decode("utf-8").rstrip("=")


def decode_timeline_cursor(cursor):
    """
    Decode and validate a composite timeline cursor.

    Returns None when no cursor is supplied.
    Raises ValueError when the cursor is invalid.
    """

    if not cursor:
        return None

    try:
        padded = cursor + (
            "=" * (-len(cursor) % 4)
        )

        raw = base64.urlsafe_b64decode(
            padded.encode("utf-8")
        )

        payload = json.loads(
            raw.decode("utf-8")
        )

        created_at = parse_datetime(
            payload["created_at"]
        )

        item_type = payload["item_type"]

        item_id = int(payload["id"])

        if (
            created_at is None
            or item_type not in TIMELINE_RANK
            or item_id <= 0
        ):
            raise ValueError("Invalid cursor values.")

        if timezone.is_naive(created_at):
            created_at = timezone.make_aware(
                created_at,
                timezone.get_current_timezone(),
            )

        return {
            "created_at": created_at,
            "item_type": item_type,
            "id": item_id,
        }

    except Exception as exc:
        raise ValueError(
            "Invalid timeline cursor."
        ) from exc


def apply_timeline_cursor(queryset, cursor, item_type):
    """
    Retrieve records strictly older than the cursor.

    Ordering is:

        created_at DESC
        item rank DESC
        id DESC

    This prevents events sharing a timestamp from
    disappearing between pages.
    """

    if not cursor:
        return queryset

    cursor_datetime = cursor["created_at"]
    cursor_type = cursor["item_type"]
    cursor_id = cursor["id"]

    current_rank = TIMELINE_RANK[item_type]
    cursor_rank = TIMELINE_RANK[cursor_type]

    condition = Q(
        created_at__lt=cursor_datetime
    )

    if current_rank < cursor_rank:

        # This item type comes before the cursor type
        # when timestamps are equal.
        condition |= Q(
            created_at=cursor_datetime
        )

    elif current_rank == cursor_rank:

        # Same type: compare IDs.
        condition |= Q(
            created_at=cursor_datetime,
            id__lt=cursor_id,
        )

    # If current_rank > cursor_rank, no records with
    # the same timestamp qualify.

    return queryset.filter(condition)


def build_timeline_page(
    messages,
    calls,
    message_serializer,
    user,
    request,
    limit,
):
    """
    Merge messages and calls into one paginated timeline.

    Each source is fetched with limit + 1 records.
    The combined result determines hasMore.
    """

    messages = list(
        messages.order_by(
            "-created_at",
            "-id",
        )[:limit + 1]
    )

    calls = list(
        calls.order_by(
            "-created_at",
            "-id",
        )[:limit + 1]
    )

    serialized_messages = message_serializer(
        messages,
        many=True,
        context={
            "request": request,
        },
    ).data

    serialized_calls = serialize_call_timeline(
        calls,
        user,
        request,
    )

    timeline = [
        *[
            {
                **dict(message),
                "item_type": "message",
            }
            for message in serialized_messages
        ],
        *serialized_calls,
    ]

    def sort_key(item):
        created_at = parse_datetime(
            item["created_at"]
        )

        if timezone.is_naive(created_at):
            created_at = timezone.make_aware(
                created_at,
                timezone.get_current_timezone(),
            )

        return (
            created_at,
            TIMELINE_RANK[item["item_type"]],
            int(item["id"]),
        )

    timeline.sort(
        key=sort_key,
        reverse=True,
    )

    has_more = len(timeline) > limit

    # Keep only the newest requested number of events.
    page = timeline[:limit]

    next_cursor = None

    if has_more and page:
        # The last item in descending order is the
        # oldest event included in this page.
        next_cursor = encode_timeline_cursor(
            page[-1]
        )

    # Return chronological order for the mobile UI.
    page.reverse()

    return {
        "timeline": page,
        "hasMore": has_more,
        "nextCursor": next_cursor,
    }