from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer


def broadcast_campaign_ad_comment(
    event_type,
    campaign_id,
    comment=None,
    comment_id=None,
    comments_count=None,
):
    channel_layer = get_channel_layer()

    if channel_layer is None:
        return

    event = {
        "type": event_type,
        "campaign_id": campaign_id,
    }

    if comment is not None:
        event["comment"] = comment

    if comment_id is not None:
        event["comment_id"] = comment_id

    if comments_count is not None:
        event["comments_count"] = comments_count

    async_to_sync(channel_layer.group_send)(
        f"campaign_ad_comments_{campaign_id}",
        event,
    )