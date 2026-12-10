import { useCallback } from "react";
import {
  DeviceEventEmitter,
} from "react-native";

import type {
  Dispatch,
  SetStateAction,
} from "react";

import type {
  Message,
} from "@/utils/chat/messageContract";

import {
  updateStatus,
} from "@/utils/inbox/status";

import {
  updateMessage,
} from "@/lib/messageDB";

import {
  updateCommunityMessage,
} from "@/lib/communityMessageDB";

type SetMessages = Dispatch<SetStateAction<Message[]>>;

interface UseChatStatusProps {
  chatId: number;
  currentUser: number | null;
  setMessages: SetMessages;
  chatType: "private" | "community";
}

interface StatusEvent {
  messageIds?: number[];
  userId: number;
  chatId: number;
}

export function useDelivered({
  chatId,
  currentUser,
  setMessages,
  chatType,
}: UseChatStatusProps) {

  const updateLocalMessage = useCallback(
    async (
      clientId: string,
      patch: Partial<Message>
    ) => {
      if (currentUser == null || !clientId) {
        return;
      }

      try {
        if (chatType === "community") {
          await updateCommunityMessage(
            clientId,
            Number(currentUser),
            patch
          );
        } else {
          await updateMessage(
            clientId,
            Number(currentUser),
            patch
          );
        }
      } catch (error) {
        console.error(
          `[IDB STATUS] Failed to update ${chatType} message`,
          {
            client_id: clientId,
            patch,
            error,
          }
        );
      }
    },
    [chatType, currentUser]
  );

  const applyStatus = useCallback(
    (
      messageIds: number[],
      nextStatus: "delivered" | "seen"
    ) => {
      if (
        currentUser == null ||
        messageIds.length === 0
      ) {
        return;
      }

      const idSet = new Set(
        messageIds.map(Number)
      );

      const messagesToPersist: Array<{
        clientId: string;
        status: Message["status"];
      }> = [];

      setMessages((prev) => {
        return prev.map((msg) => {
          const serverId = Number(
            msg.server_id ?? msg.id
          );

          if (
            Number(msg.sender) !== Number(currentUser) ||
            !idSet.has(serverId) ||
            !msg.client_id
          ) {
            return msg;
          }

          const updatedStatus = updateStatus(
            msg.status,
            nextStatus
          );

          if (updatedStatus === msg.status) {
            return msg;
          }

          messagesToPersist.push({
            clientId: msg.client_id,
            status: updatedStatus,
          });

          return {
            ...msg,
            status: updatedStatus,
          };
        });
      });

      if (messagesToPersist.length > 0) {
        void Promise.all(
          messagesToPersist.map(
            ({ clientId, status }) =>
              updateLocalMessage(clientId, {
                status,
              })
          )
        );
      }
    },
    [
      currentUser,
      setMessages,
      updateLocalMessage,
    ]
  );

  const handleDelivered = useCallback(
    ({
      messageIds = [],
      userId,
      chatId: eventChatId,
    }: StatusEvent) => {
      if (
        currentUser == null ||
        Number(userId) === Number(currentUser) ||
        Number(eventChatId) !== Number(chatId) ||
        messageIds.length === 0
      ) {
        return;
      }

      applyStatus(
        messageIds,
        "delivered"
      );
    },
    [
      chatId,
      currentUser,
      applyStatus,
    ]
  );

  const handleSeen = useCallback(
    ({
      messageIds = [],
      userId,
      chatId: eventChatId,
    }: StatusEvent) => {
      if (
        currentUser == null ||
        Number(eventChatId) !== Number(chatId)
      ) {
        return;
      }

      // The current user has read messages.
      if (Number(userId) === Number(currentUser)) {
        DeviceEventEmitter.emit(
          "chat-unread-update",
          {
            chatId: Number(chatId),
            chatType,
          }
        );

        return;
      }

      if (messageIds.length === 0) {
        return;
      }

      applyStatus(
        messageIds,
        "seen"
      );
    },
    [
      currentUser,
      chatId,
      chatType,
      applyStatus,
    ]
  );

  return {
    handleDelivered,
    handleSeen,
  };
}