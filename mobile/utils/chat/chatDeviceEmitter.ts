import { DeviceEventEmitter } from "react-native";

export type ChatStatusEvent = {
  chatId: number;
};

export type MessageSyncedEvent = {
  client_id: string;
  messageId: number;
};

export type ChatDeletedEvent = {
  conversationId: number;
  chatType: "private" | "community";
};

export const CHAT_EVENTS = {
  MESSAGE_DELIVERED: "message-delivered",
  MESSAGE_SEEN: "message-seen",
  MESSAGE_SYNCED: "message-synced",
  CHAT_DELETED: "chat-deleted",
} as const;

export const emitMessageDelivered = (chatId: number) => {
  DeviceEventEmitter.emit(
    CHAT_EVENTS.MESSAGE_DELIVERED,
    { chatId } satisfies ChatStatusEvent
  );
};

export const emitMessageSeen = (chatId: number) => {
  DeviceEventEmitter.emit(
    CHAT_EVENTS.MESSAGE_SEEN,
    { chatId } satisfies ChatStatusEvent
  );
};

export const emitMessageSynced = (
  event: MessageSyncedEvent
) => {
  DeviceEventEmitter.emit(
    CHAT_EVENTS.MESSAGE_SYNCED,
    event
  );
};

export const emitChatDeleted = (
  event: ChatDeletedEvent
) => {
  DeviceEventEmitter.emit(
    CHAT_EVENTS.CHAT_DELETED,
    event
  );
};