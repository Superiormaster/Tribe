# challenges/services/head_to_head/notifications.py

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer


def notify_match_found(match):
    """
    Notify both players that a head-to-head match has been created.

    PostgreSQL HeadToHeadMatch is authoritative.
    This notification is only a realtime delivery mechanism.
    """

    channel_layer = get_channel_layer()

    payload = {
        "type": "match_found",
        "match_id": match.id,
    }

    player_ids = {
        match.player_one_id,
        match.player_two_id,
    }

    for user_id in player_ids:
        if not user_id:
            continue

        async_to_sync(
            channel_layer.group_send
        )(
            f"user_{user_id}",
            {
                "type": "match_found",
                "data": payload,
            },
        )