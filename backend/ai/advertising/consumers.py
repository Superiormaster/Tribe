import json

from channels.generic.websocket import AsyncWebsocketConsumer


class CampaignAdCommentConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        user = self.scope.get("user")

        if not user or user.is_anonymous:
            await self.close(code=4001)
            return

        self.campaign_id = int(
            self.scope["url_route"]["kwargs"]["campaign_id"]
        )

        if self.campaign_id <= 0:
            await self.close(code=4400)
            return

        self.room_group_name = (
            f"campaign_ad_comments_{self.campaign_id}"
        )

        await self.channel_layer.group_add(
            self.room_group_name,
            self.channel_name,
        )

        await self.accept()

    async def disconnect(self, close_code):
        if hasattr(self, "room_group_name"):
            await self.channel_layer.group_discard(
                self.room_group_name,
                self.channel_name,
            )

    async def new_comment(self, event):
        await self.send(text_data=json.dumps({
            "type": "new_comment",
            "campaign_id": event["campaign_id"],
            "comment": event["comment"],
            "comments_count": event.get("comments_count"),
        }))

    async def comment_updated(self, event):
        await self.send(text_data=json.dumps({
            "type": "comment_updated",
            "campaign_id": event["campaign_id"],
            "comment": event["comment"],
        }))

    async def comment_deleted(self, event):
        await self.send(text_data=json.dumps({
            "type": "comment_deleted",
            "campaign_id": event["campaign_id"],
            "comment_id": event["comment_id"],
            "comments_count": event.get("comments_count"),
        }))