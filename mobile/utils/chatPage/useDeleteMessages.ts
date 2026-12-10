import { useCallback, useMemo } from "react";
import { apiRequest } from "@/utils/api";
import {
  getTimelineItemKey,
  isCallTimelineItem,
} from "@/utils/chat/getTimelineItemKey";
import {
  emitChatDeleted,
} from "@/utils/chat/chatDeviceEmitter";

import {
  updateMessage,
  deleteMessage,
  deleteChatDataByType,
  getMessagesByChatType,
} from "@/lib/messageDB";

import {
  updateCommunityMessage,
} from "@/lib/communityMessageDB";

import {
  removeFromOutbox,
  getOutboxMessages,
  deleteOutboxMessagesForChat,
} from "@/utils/chat/outbox";

interface UseDeleteMessagesProps {
  chatId?: number;
  communityId?: number;
  chatType: "private" | "community";
  messages: any[];
  setMessages: React.Dispatch<React.SetStateAction<any[]>>;
  selectedMessages: Set<string>;
  currentUser: {
    id: number;
  };
  timelineItems: any[];
  removeCallFromTimeline: (callId: number) => void;
  socketRef: React.MutableRefObject<any>;
  clearSelection: () => void;
  closeDeleteModal: () => void;
  replace: (url: string) => void;
}

export function useDeleteMessages({
  chatId,
  chatType,
  communityId,
  messages,
  setMessages,
  socketRef,
  selectedMessages,
  currentUser,
  clearSelection,
  closeDeleteModal,
  timelineItems,
  removeCallFromTimeline,
  replace,
}: UseDeleteMessagesProps) {

  const getSelectedMessages = useCallback(() => {
    const callItems = timelineItems.filter(
      isCallTimelineItem
    );
  
    const selectableItems = [
      ...messages,
      ...callItems,
    ];
  
    return selectableItems.filter((item) => {
      const key = getTimelineItemKey(item);
  
      return (
        key !== null &&
        selectedMessages.has(key)
      );
    });
  }, [
    messages,
    timelineItems,
    selectedMessages,
  ]);
  
  const selected = useMemo(
    () => getSelectedMessages(),
    [getSelectedMessages]
  );
  
  const selectedCalls = useMemo(
    () => selected.filter(isCallTimelineItem),
    [selected]
  );
  
  const selectedMessagesOnly = useMemo(
    () => selected.filter(
      (item) => !isCallTimelineItem(item)
    ),
    [selected]
  );

  const isPendingMessage = useCallback((msg: any) => {
    return (
      !msg?.server_id &&
      !msg?.id &&
      (
        msg?.pending === true ||
        msg?.is_pending === true ||
        msg?.local === true ||
        msg?.is_local === true ||
        msg?.status === "pending" ||
        msg?.status === "sending" ||
        msg?.status === "uploading" ||
        msg?.status === "failed" ||
        msg?.status === "queued"
      )
    );
  }, []);

  const isSyncedBackendMessage = useCallback((msg: any) => {
    return (
      !isPendingMessage(msg) &&
      (
        msg?.server_id != null ||
        (
          typeof msg?.id === "number" &&
          msg.id > 0
        )
      )
    );
  }, [isPendingMessage]);

  const isOwnMessage = useCallback(
    (msg: any) => {
      return (
        Number(msg?.sender) ===
        Number(currentUser.id)
      );
    },
    [currentUser.id]
  );

  const conversationId = useMemo(() => {
    return chatType === "community"
      ? communityId
      : chatId;
  }, [
    chatType,
    chatId,
    communityId,
  ]);

  const updateLocalMessage = useCallback(
    async (
      clientId: string,
      patch: any
    ) => {
      if (chatType === "community") {
        await updateCommunityMessage(
          clientId,
          currentUser.id,
          patch
        );
      } else {
        await updateMessage(
          clientId,
          currentUser.id,
          patch
        );
      }
    },
    [
      chatType,
      currentUser.id,
    ]
  );

  const canDeleteForEveryone =
    selected.length > 0 &&
    selected.every((item: any) => {
      if (isCallTimelineItem(item)) {
        return (
          Number(item.initiator?.id) ===
            Number(currentUser.id) &&
          !item.is_deleted &&
          !["ringing", "ongoing"].includes(
            item.status
          )
        );
      }
  
      return (
        isOwnMessage(item) &&
        isSyncedBackendMessage(item) &&
        !item.is_deleted
      );
    });

  const deleteSelectedCalls = useCallback(
    async (scope: "me" | "everyone") => {
      const calls = selected.filter(
        isCallTimelineItem
      );
  
      if (!calls.length) {
        return [];
      }
  
      const deletedIds: number[] = [];
  
      for (const call of calls) {
        const callId = Number(
          call.call_id ?? call.id
        );
  
        if (!Number.isFinite(callId)) {
          continue;
        }
  
        if (
          scope === "everyone" &&
          Number(call.initiator?.id) !==
            Number(currentUser.id)
        ) {
          throw new Error(
            "You can only delete calls you initiated for everyone."
          );
        }
  
        const response = await apiRequest(
          `api/chats/calls/${callId}/delete/`,
          {
            method: "POST",
            data: {
              scope,
            },
          }
        );
  
        const result =
          response?.data ?? response;
  
        if (!result?.success) {
          throw new Error(
            result?.detail ??
            `Unable to delete call ${callId}.`
          );
        }
  
        deletedIds.push(callId);
      }
  
      // Remove deleted calls from the local timeline.
      const deletedSet = new Set(deletedIds);
  
      deletedSet.forEach((callId) => {
        removeCallFromTimeline(callId);
      });
  
      return deletedIds;
    },
    [
      selected,
      currentUser.id,
      removeCallFromTimeline,
    ]
  );
  
  const handleDeleteForMe = async () => {
    const selectedItems =
      getSelectedMessages();
    
    const callsToDelete =
      selectedItems.filter(isCallTimelineItem);
    
    const messagesToDelete =
      selectedItems.filter(
        (item) => !isCallTimelineItem(item)
      );
    
    if (!selectedItems.length) {
      return;
    }
    
    try {
      // Delete calls using the Call API.
      await deleteSelectedCalls("me");

      const pendingMessages =
        messagesToDelete.filter(isPendingMessage);
  
      const backendMessages =
        messagesToDelete.filter(isSyncedBackendMessage);
  
      // ==================================================
      // 2. DELETE PENDING FROM INDEXEDDB + OUTBOX
      // ==================================================
  
      for (const msg of pendingMessages) {
  
        if (!msg.client_id) {
  
          console.warn(
            "⚠️ [DELETE FOR ME] Pending message has NO client_id:",
            msg
          );
  
          continue;
        }
  
        console.log(
          "🗑️ [DELETE FOR ME] deleteMessage() START:",
          msg.client_id
        );
  
        await deleteMessage(
          String(msg.client_id),
          currentUser.id
        );
  
        await removeFromOutbox(
          String(msg.client_id)
        );
      }
  
      // ==================================================
      // 3. EXTRACT BACKEND IDS
      // ==================================================
  
      const backendIds =
        backendMessages
          .map((msg: any) =>
            Number(
              msg.server_id ??
              msg.id
            )
          )
          .filter(Number.isFinite);
  
      // ==================================================
      // 4. HIDE BACKEND MESSAGES ON SERVER
      // ==================================================
  
      if (backendIds.length) {
  
        const hideResponse =
          await apiRequest(
            `api/chats/hide/`,
            {
              method: "POST",
              data: {
                message_ids: backendIds,
              },
            }
          );
  
      } else {
  
        console.log(
          "ℹ️ [DELETE FOR ME] No backend messages to hide"
        );
      }
  
      // ==================================================
      // 5. UPDATE INDEXEDDB FOR BACKEND MESSAGES
      // ==================================================
  
      for (const msg of backendMessages) {
  
        const clientId =
          msg.client_id ??
          `server-${msg.server_id ?? msg.id}`;
  
        const hiddenFor =
          Array.isArray(msg.hidden_for)
            ? [...msg.hidden_for]
            : [];
  
        console.log(
          "👤 [DELETE FOR ME] hidden_for BEFORE:",
          hiddenFor
        );
  
        if (
          !hiddenFor.some(
            (id: any) =>
              Number(id) ===
              Number(currentUser.id)
          )
        ) {
          hiddenFor.push(
            currentUser.id
          );
        }
  
        await updateLocalMessage(
          String(clientId),
          {
            hidden_for: hiddenFor,
          }
        );
  
        console.log(
          "✅ [DELETE FOR ME] updateLocalMessage COMPLETE:",
          clientId
        );
      }
  
      // ==================================================
      // 6. REMOVE FROM CURRENT UI
      // ==================================================
  
      const selectedKeys = new Set(
        selectedItems
          .map(getTimelineItemKey)
          .filter(
            (key): key is string => key !== null
          )
      );
  
      setMessages((prev) => {
  
        console.log(
          "🖥️ [DELETE FOR ME] setMessages PREVIOUS COUNT:",
          prev.length
        );
  
        const next =
          prev.filter(
            (message) => {
  
              const key = getTimelineItemKey(message);
              
              const shouldRemove =
                key !== null &&
                selectedKeys.has(key);
  
              console.log(
                "🖥️ [DELETE FOR ME] UI CHECK:",
                {
                  key,
                  shouldRemove,
                  client_id:
                    message?.client_id,
                  id:
                    message?.id,
                  server_id:
                    message?.server_id,
                }
              );
  
              return !shouldRemove;
            }
          );
  
        console.log(
          "🖥️ [DELETE FOR ME] UI MESSAGE COUNT AFTER:",
          next.length
        );
  
        return next;
      });
  
      clearSelection();
      closeDeleteModal();
  
      // ==================================================
      // 7. CONVERSATION ID CHECK
      // ==================================================
  
      if (conversationId == null) {
  
        console.warn(
          "⚠️ [DELETE FOR ME] conversationId is NULL"
        );
  
        return;
      }
  
      console.log(
        "💬 [DELETE FOR ME] conversationId:",
        conversationId
      );
  
      // ==================================================
      // 8. READ REMAINING INDEXEDDB MESSAGES
      // ==================================================
  
      console.log(
        "📖 [DELETE FOR ME] getMessagesByChatType START",
        {
          conversationId,
          ownerId: currentUser.id,
          chatType,
        }
      );
  
      const remainingMessages =
        await getMessagesByChatType(
          Number(conversationId),
          currentUser.id,
          chatType
        );
  
      // ==================================================
      // 9. READ OUTBOX
      // ==================================================
  
      console.log(
        "📤 [DELETE FOR ME] getOutboxMessages START"
      );
  
      const remainingOutbox =
        await getOutboxMessages(
          currentUser.id
        );
  
      console.log(
        "📤 [DELETE FOR ME] ALL REMAINING OUTBOX:",
        remainingOutbox
      );
  
      // ==================================================
      // 10. FILTER OUTBOX FOR CURRENT CHAT
      // ==================================================
  
      const remainingPendingForChat =
        remainingOutbox.filter(
          (item: any) => {
  
            console.log(
              "🔎 [DELETE FOR ME] OUTBOX CHECK:",
              {
                item,
                chatType,
                chatId,
                communityId,
              }
            );
  
            if (
              item.chat_type !==
              chatType
            ) {
              return false;
            }
  
            if (
              chatType ===
              "community"
            ) {
  
              return (
                Number(
                  item.community_id
                ) ===
                Number(communityId)
              );
            }
  
            return (
              Number(item.chat_id) ===
              Number(chatId)
            );
          }
        );
  
      // ==================================================
      // 11. CHECK IF CHAT IS NOW EMPTY
      // ==================================================
  
      const visibleRemainingMessages =
        remainingMessages.filter((message: any) => {
      
          const hiddenFor = Array.isArray(message.hidden_for)
            ? message.hidden_for
            : [];
      
          const hiddenForCurrentUser = hiddenFor.some(
            (id: any) =>
              Number(id) === Number(currentUser.id)
          );
      
          return (
            !hiddenForCurrentUser &&
            !message.is_deleted
          );
        });
  
      const chatIsEmpty =
        visibleRemainingMessages.length === 0 &&
        remainingPendingForChat.length === 0;
  
      console.log(
        "[DELETE FOR ME] VISIBLE REMAINING MESSAGES:",
        visibleRemainingMessages.length
      );
  
      console.log(
        "🧮 [DELETE FOR ME] CHAT EMPTY CHECK:",
        {
          remainingPendingForChat:
            remainingPendingForChat.length,
  
          chatIsEmpty,
        }
      );
  
      if (chatIsEmpty) {
  
        await deleteChatDataByType(
          Number(conversationId),
          currentUser.id,
          chatType
        );
  
        await deleteOutboxMessagesForChat(
          Number(conversationId),
          currentUser.id,
          chatType
        );
  
        emitChatDeleted({
          conversationId: Number(conversationId),
          chatType,
        });
  
        replace(
          "/main/messages"
        );
  
      } else {
  
        console.log(
          "ℹ️ [DELETE FOR ME] CHAT STILL HAS DATA — NO REDIRECT"
        );
      }
  
    } catch (err) {
  
      console.error(
        "❌ ERROR:",
        err
      );
  
      console.error(
        "❌ ERROR MESSAGE:",
        err instanceof Error
          ? err.message
          : err
      );
  
      console.error(
        "❌ ERROR STACK:",
        err instanceof Error
          ? err.stack
          : undefined
      );
    }
  };

  const handleDeleteForEveryone = async () => {
    const selectedItems = getSelectedMessages();
    console.log("delete", selectedItems)
  
    const callsToDelete = selectedItems.filter(
      isCallTimelineItem
    );
  
    const messagesToDelete = selectedItems.filter(
      (item) => !isCallTimelineItem(item)
    );
  
    if (!selectedItems.length) {
      return;
    }
  
    const canDeleteSelected = selectedItems.every(
      (item: any) => {
        if (isCallTimelineItem(item)) {
          return (
            Number(item.initiator?.id) ===
              Number(currentUser.id) &&
            !item.is_deleted &&
            !["ringing", "ongoing"].includes(item.status)
          );
        }
  
        return (
          isOwnMessage(item) &&
          isSyncedBackendMessage(item) &&
          !item.is_deleted
        );
      }
    );
  
    if (!canDeleteSelected) {
      console.warn(
        "Cannot delete one or more selected items for everyone."
      );
      return;
    }
  
    const messageIds = messagesToDelete
      .map((msg: any) =>
        Number(msg.server_id ?? msg.id)
      )
      .filter(Number.isFinite);
  
    if (!messageIds.length && !callsToDelete.length) {
      console.error(
        "❌ [DELETE EVERYONE] No valid messages or calls selected."
      );
      return;
    }
  
    try {
      // 1. Delete selected calls through the Call API.
      if (callsToDelete.length) {
        console.log(
          "📞 [DELETE EVERYONE] Deleting calls:",
          callsToDelete
        );
  
        await deleteSelectedCalls("everyone");
      }
  
      // 2. Delete messages through the message API.
      if (messageIds.length) {
        console.log(
          "🗑️ [DELETE EVERYONE] Sending message IDs:",
          messageIds
        );
  
        const response = await apiRequest(
          `api/chats/delete/`,
          {
            method: "POST",
            data: {
              message_ids: messageIds,
            },
          }
        );
  
        console.log(
          "📥 [DELETE EVERYONE] API RESPONSE:",
          response
        );

        const deleted =
          response.data?.deleted ?? [];

        const deletedId = deleted
          .map((item: any) => Number(item.id))
          .filter(Number.isFinite);
        
        console.log(
          "🗑️ [DELETE EVERYONE] response.data:",
          response?.data
        );
  
        if (!deletedId.length) {
          console.error(
            "❌ [DELETE EVERYONE] STOP: Backend returned no deleted IDs"
          );
        
          return;
        }
  
        if (chatType === "community") {
        
          socketRef.current?.emit(
            "community_delete",
            {
              communityId,
              messageIds: deletedId,
              deletedByAdmin: false,
            }
          );
        
        } else {
        
          socketRef.current?.emit(
            "delete_messages",
            {
              chatId,
              messageIds: deletedId,
              deletedByAdmin: false,
            }
          );
        }
  
        console.log(
          "✅ [DELETE EVERYONE] Backend:",
          response
        );

        for (const msg of messagesToDelete) {
          const clientId =
            msg.client_id ??
            `server-${msg.server_id ?? msg.id}`;

          const deletedPatch = {
            is_deleted: true,

            deleted_by_admin:
              Boolean(
                msg.deleted_by_admin
              ),

            text:
              msg.deleted_by_admin
                ? "Deleted by administrator"
                : "Deleted message",

            encrypted_text: "",

            caption: "",

            media_assets: [],
            media_url: [],
            thumbnail: [],
            duration: [],
            waveform: [],

            media_type: "text",
            media_source: null,

            preview: null,
            files: [],
          };

          console.log(
            "💾 [DELETE EVERYONE] updateLocalMessage",
            {
              clientId,
              deletedPatch,
            }
          );
          await updateLocalMessage(
            String(clientId),
            deletedPatch
          );

          console.log(
            "✅ [DELETE EVERYONE] LOCAL UPDATE COMPLETE",
            {
              clientId,
            }
          );
        }

        const deletedIds = new Set(
          messagesToDelete.map((msg: any) =>
            Number(msg.server_id ?? msg.id)
          )
        );

        setMessages((prev) =>
          prev.map((message) => {
        
            const messageId =
              Number(
                message.server_id ??
                message.id
              );
        
            const shouldDelete =
              deletedIds.has(messageId);
        
            console.log(
              "🖥️ [DELETE EVERYONE] UI MESSAGE CHECK",
              {
                messageId,
                client_id: message?.client_id,
                shouldDelete,
              }
            );
        
            if (!shouldDelete) {
              return message;
            }
        
            console.log(
              "🗑️ [DELETE EVERYONE] UI MARKING DELETED:",
              message
            );
        
            return {
              ...message,
              is_deleted: true,
              text: "Deleted message",
              encrypted_text: "",
              caption: "",
              media_assets: [],
              media_url: [],
              thumbnail: [],
              duration: [],
              waveform: [],
              media_type: "text",
              media_source: null,
              preview: null,
              files: [],
            };
          })
        );

        const deletedServerIds = new Set(
          messagesToDelete
            .map((msg: any) =>
              Number(msg.server_id ?? msg.id)
            )
            .filter(Number.isFinite)
        );

        const deletedClientIds = new Set(
          messagesToDelete
            .map((msg: any) => msg.client_id)
            .filter(Boolean)
          );

        for (const message of messages) {

          const replyToId =
            message.reply_to_id ??
            (
              typeof message.reply_to ===
              "number"
                ? message.reply_to
                : message.reply_to?.id
            );

          const replyToClientId =
            message.reply_to_client_id ??
            (
              typeof message.reply_to ===
              "string"
                ? message.reply_to
                : message.reply_to?.client_id
            );

          const repliedToDeleted =
            (
              replyToId != null &&
              deletedServerIds.has(
                Number(replyToId)
              )
            ) ||
            (
              replyToClientId != null &&
              deletedClientIds.has(
                String(
                  replyToClientId
                )
              )
            );

          if (!repliedToDeleted) {
            continue;
          }

          const messageClientId =
            message.client_id ??
            (
              message.id != null
                ? `server-${message.id}`
                : null
            );

          if (!messageClientId) {
            continue;
          }

          await updateLocalMessage(
            String(messageClientId),
            {
              reply_to: {
                ...(typeof message.reply_to ===
                "object"
                  ? message.reply_to
                  : {}),
                text:
                  "Deleted message",
                is_deleted: true,
              },
            }
          );
        }
      }

        clearSelection();
        closeDeleteModal();

      } catch (err) {

        console.error(
          "❌ [DELETE EVERYONE] FAILED:",
          err
        );
      }
    };

  return {
    selected,
    selectedCalls,
    selectedMessagesOnly,
    getSelectedMessages,
    canDeleteForEveryone,
    handleDeleteForMe,
    handleDeleteForEveryone,
  };
}