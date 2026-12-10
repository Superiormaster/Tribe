# notifications/consumers.py

import json
from channels.generic.websocket import AsyncWebsocketConsumer


class NotificationConsumer(AsyncWebsocketConsumer):

    async def connect(self):

      print("[NOTIFICATION WS] CONNECT START")
  
      user = self.scope.get("user")
  
      if not user or user.is_anonymous:
          print("[NOTIFICATION WS] REJECTING UNAUTHENTICATED USER")
          await self.close(code=4001)
          return
  
      self.group_name = f"notifications_{user.id}"
  
      await self.channel_layer.group_add(
          self.group_name,
          self.channel_name
      )
  
      await self.accept()
  
      print("[NOTIFICATION WS] ACCEPTED")

    async def disconnect(self, close_code):

        if hasattr(self, "group_name") and self.group_name:

            await self.channel_layer.group_discard(
                self.group_name,
                self.channel_name
            )

    async def send_notification(self, event):

        await self.send(
            text_data=json.dumps(event["data"])
        )