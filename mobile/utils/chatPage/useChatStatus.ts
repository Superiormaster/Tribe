'use client';

import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  DeviceEventEmitter,
} from "react-native";

import type {
  MessageStatus,
} from "@/utils/chat/messageContract";

import {
  updateStatus,
} from "@/utils/inbox/status";

import {
  CHAT_EVENTS,
  type ChatStatusEvent,
} from "@/utils/chat/chatDeviceEmitter";


interface UseChatStatusProps {
  chatId: number;
  currentUser: number;
  chatType?: "community" | "private";
}

export function useChatStatus({
  chatId,
  currentUser,
  chatType,
}: UseChatStatusProps) {

  const [
    lastMessageStatus,
    setLastMessageStatus,
  ] = useState<MessageStatus | null>(null);

  /**
   * Updates conversation status
   */
  const updateConversationStatus =
    useCallback(
      (status: MessageStatus) => {
        setLastMessageStatus(prev =>
          prev
            ? updateStatus(prev, status)
            : status
        );
      },
      []
    );

  /**
   * Direct status update
   */
  const updateLastStatus =
    useCallback(
      (status: MessageStatus) => {
        setLastMessageStatus(status);
      },
      []
    );

  /**
   * React Native device events
   */
  useEffect(() => {
    if (!chatId) return;

    const deliveredSubscription =
      DeviceEventEmitter.addListener(
        CHAT_EVENTS.MESSAGE_DELIVERED,
        (event: ChatStatusEvent) => {
          if (event?.chatId !== chatId) return;

          updateConversationStatus("delivered");
        }
      );

    const seenSubscription =
      DeviceEventEmitter.addListener(
        CHAT_EVENTS.MESSAGE_SEEN,
        (event: ChatStatusEvent) => {
          if (event?.chatId !== chatId) return;

          updateConversationStatus("seen");
        }
      );

    return () => {
      deliveredSubscription.remove();
      seenSubscription.remove();
    };

  }, [
    chatId,
    updateConversationStatus,
  ]);

  return {
    lastMessageStatus,
    setLastMessageStatus: updateLastStatus,
    updateConversationStatus,
  };
}