// sockets/privateChatSocket.js

const {
  CHAT_ROOM,
  USER_ROOM,
} = require('../servers/rooms');

const {
  getUserState,
} = require("../servers/presence");

const {
  sendChatPush,
} = require(
  "../servers/pushChat"
);

module.exports = function privateChatSocket(
  io,
  socket
) {
  console.log("privateChatSocket loaded");
  
  socket.activeChatId = null;

  socket.chatVisible = false;
  
  socket.join(
    USER_ROOM(socket.user.id)
  );

  console.log(
    `👤 Socket ${socket.id} joined ${USER_ROOM(socket.user.id)}`
  );
  
  // =========================
  // UPDATE SOCKET ACCESS TOKEN
  // =========================
  
  socket.on(
    "update_access_token",
    ({ accessToken } = {}) => {
  
      if (
        !accessToken ||
        typeof accessToken !== "string"
      ) {
        console.error(
          "❌ Invalid socket access token update"
        );
  
        return;
      }
  
      if (
        typeof socket.updateAccessToken !==
        "function"
      ) {
        console.error(
          "❌ socket.updateAccessToken unavailable"
        );
  
        return;
      }
  
      socket.updateAccessToken(
        accessToken
      );
    }
  );

  socket.on(
    "join_chat",
    async ({ chatId }) => {
      try {
        const res = await socket.api.get(
          `chats/${chatId}/`
        );
  
        const members = res.data.members;
  
        const isMember = members.some(
          (m) => m.id === socket.user.id
        );
  
        if (!isMember) {
          socket.emit(
            "error",
            "Not allowed in this chat"
          );
          return;
        }
  
        // Cache permissions
        const detail =
          await socket.api.get(
            `chats/chats/${chatId}/detail/`
          );
  
        socket.chatPermissions =
          socket.chatPermissions || {};
  
        socket.chatPermissions[chatId] = {
          blocked:
            detail.data.is_message_blocked ||
            detail.data.blocked_me,
        };
  
        socket.join(
          CHAT_ROOM(chatId)
        );
  
        console.log(
          `📥 ${socket.user.username} joined chat_${chatId}`
        );

        const deliveredRes = await socket.api.post(
          "chats/mark-delivered/",
          {
            chatId,
          }
        );
  
        io.to(CHAT_ROOM(chatId)).emit(
          "delivered",
          {
            chatId,
            messageIds: deliveredRes.data.messageIds,
            userId: socket.user.id,
          }
        );
      } catch (err) {
        console.error(
          "join failed:",
          err.response?.data ||
            err.message
        );
      }
    }
  );
  
    socket.on(
    "leave_chat",
    ({ chatId }) => {
      if (!chatId) return;

      socket.leave(
        CHAT_ROOM(chatId)
      );

      if (
        socket.activeChatId ===
        Number(chatId)
      ) {
        socket.activeChatId = null;
        socket.chatVisible = false;
      }

      console.log(
        `📤 ${socket.user.username} left chat_${chatId}`
      );
    }
  );
  
  socket.on(
    "chat_view",
    ({ chatId, visible } = {}) => {
      if (
        chatId === null ||
        chatId === undefined
      ) {
        socket.activeChatId = null;
        socket.chatVisible = false;

        console.log(
          `👁️ CHAT VIEW CLEARED: ${socket.user.username}`
        );

        return;
      }

      const normalizedChatId =
        Number(chatId);

      if (
        !Number.isInteger(
          normalizedChatId
        )
      ) {
        return;
      }

      socket.activeChatId =
        normalizedChatId;

      socket.chatVisible =
        visible !== false;

      console.log(
        `👁️ CHAT VIEW: ${socket.user.username} → chat_${normalizedChatId} | visible=${socket.chatVisible}`
      );
    }
  );
  
  socket.on(
    "network_online",
    async ({
      accessToken,
    } = {}) => {
  
      try {
  
        if (
          accessToken &&
          typeof accessToken === "string"
        ) {
  
          socket.updateAccessToken?.(
            accessToken
          );
  
        }

        console.log(
          `🌐 NETWORK ONLINE → MARKING DELIVERED: ${socket.user.username}`
        );
  
        const res =
          await socket.api.post(
            "chats/mark-all-delivered/"
          );
  
        console.log(
          "✅ MARK ALL DELIVERED SUCCESS:",
          res.data
        );
  
        for (const delivery of res.data) {
          const payload = {
            chatId: delivery.chatId,
        
            messageIds:
              delivery.messageIds || [],
        
            lastDeliveredMessageId:
              delivery.lastDeliveredMessageId,
        
            userId: socket.user.id,
          };
        
          // Notify users currently inside the chat.
          io.to(
            CHAT_ROOM(delivery.chatId)
          ).emit(
            "delivered",
            payload
          );
        
          // Notify the original senders through their user rooms.
          for (const senderId of delivery.senderIds || []) {
            io.to(
              USER_ROOM(senderId)
            ).emit(
              "delivered",
              payload
            );
          }
        }
  
        try {
          await socket.api.post(
            "notifications/push/flush/"
          );
        } catch (pushError) {
          console.error(
            "❌ notification push flush failed:",
            pushError.response?.data ||
              pushError.message
          );
        }
  
      } catch (err) {
        console.error(
          "❌ network_online mark-all-delivered failed:",
          {
            status:
              err.response?.status,
  
            data:
              err.response?.data,
  
            message:
              err.message,
          }
        );
      }
    }
  );

  socket.on(
    'send_message',
    async (data, callback) => {
  
      try {
  
        const {
          client_id,
          chat: chatId,
          encrypted_text,
          caption,
          waveform,
          media_asset_ids,
          document_ids,
          media_type,
          reply_to,
        } = data;
  
        console.log(
          "📦 [NODE] Parsed message:"
        );
  
        console.log({
          client_id,
          chatId,
          encrypted_text,
          caption,
          media_type,
          waveform,
          media_asset_ids,
          document_ids,
          reply_to,
        });
  
        console.log(
          "🔎 [NODE] Getting chat detail..."
        );
  
        const detail =
          await socket.api.get(
            `chats/${chatId}/detail/`
          );
  
        const recipient =
          detail.data.other_user;
  
        const recipientId =
          recipient?.id;
  
        console.log(
          "👤 [NODE] Recipient:",
          recipient
        );
  
        const mediaSource =
          data.media_source === "upload" ||
          data.media_source === "external" ||
          data.media_source === "forward"
            ? data.media_source
            : null;
        
        const mediaAssetIds =
          mediaSource === "upload"
            ? (
                Array.isArray(data.media_asset_ids)
                  ? data.media_asset_ids
                  : []
              )
            : [];
        
        const mediaUrls =
          mediaSource === "external"
            ? (
                Array.isArray(data.media_url)
                  ? data.media_url
                  : []
              )
            : [];
  
        const replyToId =
          Number.isInteger(data.reply_to_id)
            ? data.reply_to_id
            : (
                typeof data.reply_to === "number"
                  ? data.reply_to
                  : data.reply_to?.id ?? null
              );

        const payload = {
          chat: chatId,
        
          client_id,
        
          encrypted_text:
            typeof encrypted_text === "string"
              ? encrypted_text
              : "",
        
          caption:
            typeof caption === "string"
              ? caption
              : "",
        
          media_type:
            typeof data.media_type === "string"
              ? data.media_type
              : "text",
          media_source: mediaSource,
          media_asset_ids: mediaAssetIds,
          document_ids: Array.isArray(data.document_ids)
            ? data.document_ids
            : [],
          media_url: mediaUrls,
  
          thumbnail:
            Array.isArray(data.thumbnail)
              ? data.thumbnail
              : [],
  
          waveform:
            Array.isArray(data.waveform)
              ? data.waveform
              : [],
        
          reply_to_id: replyToId,
        
          client_created_at:
            data.client_created_at ?? null,
        };
  
        if (
          socket.chatPermissions?.[
            chatId
          ]?.blocked
        ) {
  
          console.error(
            "❌ [NODE] MESSAGE BLOCKED BY PERMISSIONS"
          );
  
          return callback?.({
            ok: false,
            error:
              "Messaging is unavailable.",
          });
        }
  
        console.log(
          "🚀 [NODE] ABOUT TO POST TO DJANGO"
        );
  
        console.log(
          "Endpoint:",
          `chats/chats/${chatId}/messages/`
        );
  
        const res =
          await socket.api.post(
            `chats/chats/${chatId}/messages/`,
            payload
          );
  
        console.log(
          "🔍 [MEDIA VALIDATION DEBUG]",
          {
            chatId,
        
            mediaSource:
              payload.media_source,
        
            mediaType:
              payload.media_type,
        
            mediaAssetIds:
              payload.media_asset_ids,
        
            mediaAssetIdsCount:
              payload.media_asset_ids.length,
        
            mediaUrls:
              payload.media_url,
        
            documentIds:
              payload.document_ids,
          }
        );
  
        console.log(
          "✅ [NODE] DJANGO RESPONSE RECEIVED"
        );
  
        console.log(
          "Status:",
          res.status
        );
  
        console.dir(
          res.data,
          { depth: null }
        );
  
        const savedMessage =
          res.data;
  
        savedMessage.username =
          socket.user.username;
  
        savedMessage.avatar =
          socket.user.avatar;
  
        savedMessage.sender =
          socket.user.id;
  
        const recipientState =
          recipientId
            ? getUserState(recipientId)
            : null;
        
        const shouldPush =
          recipientState === "background" ||
          recipientState === "offline";
        
        console.log("");
        console.log("========================================");
        console.log("📱 [PRIVATE PUSH] PUSH DECISION");
        console.log("========================================");
        
        console.log({
          senderId: socket.user.id,
          recipientId,
          recipientState,
          shouldPush,
          messageId: savedMessage.id,
          chatId,
          clientId: client_id,
        });
        
        if (!recipientId) {
          console.log(
            "⚠️ [PRIVATE PUSH] No recipient ID. Push skipped."
          );
        }
        
        if (
          recipientId &&
          !shouldPush
        ) {
          console.log(
            "ℹ️ [PRIVATE PUSH] Recipient is active. Push not queued."
          );
        
          console.log({
            recipientId,
            recipientState,
          });
        }
        
        if (
          recipientId &&
          shouldPush
        ) {
        
          console.log(
            "🚀 [PRIVATE PUSH] Calling Django push endpoint..."
          );
        
          console.log({
            endpoint:
              "chats/private-chat-push/",
        
            messageId:
              savedMessage.id,
        
            recipientId,
        
            recipientState,
          });
        
          try {
        
            const pushResponse =
              await socket.api.post(
                "chats/private-chat-push/",
                {
                  message_id:
                    savedMessage.id,
        
                  recipient_id:
                    recipientId,
                }
              );
        
            console.log("");
            console.log(
              "✅ [PRIVATE PUSH] Django accepted push request"
            );
        
            console.log(
              "📱 [PRIVATE PUSH] Django response:",
              pushResponse.data
            );
        
            console.log(
              "📱 [PRIVATE PUSH] HTTP status:",
              pushResponse.status
            );
        
          } catch (pushError) {
        
            console.error("");
            console.error(
              "❌ [PRIVATE PUSH] Django push request FAILED"
            );
        
            console.error(
              "❌ [PRIVATE PUSH] Status:",
              pushError.response?.status
            );
        
            console.error(
              "❌ [PRIVATE PUSH] Response:",
              pushError.response?.data
            );
        
            console.error(
              "❌ [PRIVATE PUSH] Message:",
              pushError.message
            );
        
          }
        
          console.log(
            "========================================"
          );
        }
  
        console.log(
          "📡 [NODE] Broadcasting receive_message..."
        );
  
        const messageEvent = {
          ...savedMessage,
          chat: chatId,
          client_id,
          inbox_type: "private",
          sender: socket.user.id,
          status: "sent",
        };
  
        io.to(
          CHAT_ROOM(chatId)
        ).emit(
          "receive_message",
          messageEvent
        );
  
        io.to(
          USER_ROOM(socket.user.id)
        ).emit(
          "inbox_message",
          messageEvent
        );
  
        if (recipientId) {
          io.to(
            USER_ROOM(recipientId)
          ).emit(
            "inbox_message",
            messageEvent
          );
        }
        
        console.log(
          "📨 Inbox event emitted:",
          {
            chatId,
            senderId: socket.user.id,
            recipientId,
            client_id,
          }
        );
  
        console.log(
          "✅ [NODE] Broadcast complete"
        );
  
        console.log(
          "📨 [NODE] ABOUT TO SEND ACK"
        );
  
        callback?.({
          ok: true,
          message: messageEvent,
        });
  
        console.log(
          "✅ [NODE] ACK SENT"
        );
  
      } catch (err) {
  
        console.error("");
        console.error(
          "🔥🔥🔥 [NODE] send_message FAILED 🔥🔥🔥"
        );
  
        console.error(
          "message:",
          err?.message
        );
  
        console.error(
          "response status:",
          err?.response?.status
        );
  
        console.error(
          "response data:",
          err?.response?.data
        );
  
        console.error(
          "response headers:",
          err?.response?.headers
        );
  
        console.error(
          "stack:",
          err?.stack
        );
  
        console.error(
          "========================================"
        );
  
        callback?.({
          ok: false,
          error:
            err.response?.data ||
            err.message,
        });
      }
    }
  );
  
  socket.on(
    "delete_messages",
    ({
      chatId,
      messageIds,
      deletedByAdmin = false,
    }) => {
      if (!chatId) return;
  
      if (
        !Array.isArray(messageIds) ||
        !messageIds.length
      ) {
        return;
      }
  
      io
        .to(CHAT_ROOM(chatId))
        .emit(
          "messages_deleted",
          {
            chatId,
            messageIds,
            deletedByAdmin,
          }
        );
    }
  );

  socket.on(
    "typing_start",
    async ({ chatId }) => {
      if (
        socket.chatPermissions?.[
          chatId
        ]?.blocked
      ) {
        return;
      }
  
      socket.to(
        CHAT_ROOM(chatId)
      ).emit("typing", {
        userId: socket.user.id,
      });
    }
  );
  
  socket.on(
    "typing_stop",
    async ({ chatId }) => {
      if (
        socket.chatPermissions?.[
          chatId
        ]?.blocked
      ) {
        return;
      }
  
      socket.to(
        CHAT_ROOM(chatId)
      ).emit("stop_typing", {
        userId: socket.user.id,
      });
    }
  );

  socket.on("reaction", async (data) => {
    const {
      chatId,
      messageId,
      emoji,
    } = data;
  
    try {
  
      const res = await socket.api.post(
        `chats/messages/${messageId}/react/`,
        {
          emoji,
        }
      );
  
      const result = res.data;
  
      const userId =
        socket.user.id;
  
      if (result.removed) {
  
        io.to(
          CHAT_ROOM(chatId)
        ).emit("reaction", {
          messageId,
          emoji: result.emoji,
          userId,
          removed: true,
        });
  
        return;
      }
  
      if (
        result.changed &&
        result.previous_emoji
      ) {
  
        // First remove old emoji
        io.to(
          CHAT_ROOM(chatId)
        ).emit("reaction", {
          messageId,
          emoji: result.previous_emoji,
          userId,
          removed: true,
        });
  
        // Then add new emoji
        io.to(
          CHAT_ROOM(chatId)
        ).emit("reaction", {
          messageId,
          emoji: result.emoji,
          userId,
          removed: false,
        });
  
        return;
      }
  
      io.to(
        CHAT_ROOM(chatId)
      ).emit("reaction", {
        messageId,
        emoji: result.emoji,
        userId,
        removed: false,
      });
  
    } catch (err) {
  
      console.error(
        "reaction failed:",
        err.response?.data ||
        err.message
      );
    }
  });

  socket.on(
    "mark_delivered",
    async ({ chatId }) => {
      try {
        const res =
          await socket.api.post(
            "chats/mark-delivered/",
            {
              chatId,
            }
          );
  
        io.to(CHAT_ROOM(chatId)).emit(
          "delivered",
          {
            chatId,
            messageIds:
              res.data.messageIds,
            lastDeliveredMessageId:
              res.data.lastDeliveredMessageId,
            userId:
              socket.user.id,
          }
        );
      } catch (err) {
        console.error(
          "mark_delivered failed",
          err.response?.data ||
          err.message
        );
      }
    }
  );

  socket.on(
    "mark_seen",
    async ({ chatId }) => {
      try {
        const res =
          await socket.api.post(
            "chats/mark-seen/",
            {
              chatId,
            }
          );
  
        io.to(
          CHAT_ROOM(chatId)
        ).emit(
          "seen",
          {
            chatId,
            messageIds:
              res.data.messageIds,
            lastSeenMessageId:
              res.data
                .lastSeenMessageId,
            userId:
              socket.user.id,
          }
        );
      } catch (err) {
        console.error(
          "mark_seen failed",
          err.response?.data ||
          err.message
        );
      }
    }
  );
};