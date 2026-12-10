import {
useCallback,
useEffect,
useRef,
} from "react";

import {
DeviceEventEmitter,
} from "react-native";

import {
updateStatus,
} from "@/utils/inbox/status";

import type {
Chat,
} from "@/hooks/inbox/useRecentChats";

import type {
CommunityChat,
} from "@/hooks/communityInbox/useRecentCommunities";

interface UseInboxSocketEventsProps {
userId: number;

setRecentChats: React.Dispatch<
React.SetStateAction<Chat[]>
>
;

setCommunityChats: React.Dispatch<
React.SetStateAction<CommunityChat[]>
>
;

refreshPrivate?: () => void | Promise<void>;

refreshCommunity?: () => void | Promise<void>;
}

type SocketEventData = {
chatId?: string | number;
chat_id?: string | number;

communityId?: string | number;
community_id?: string | number;

userId?: string | number;
senderId?: string | number;
sender_id?: string | number;

message?: {
chat?: string | number;
chat_id?: string | number;
};
};

function normalizeId(
value: unknown
): number | null {
if (
value === undefined ||
value === null ||
value === ""
) {
return null;
}

const id = Number(value);

return Number.isFinite(id) ? id : null;
}

export function useInboxSocketEvents({
userId,
setRecentChats,
setCommunityChats,
refreshPrivate,
refreshCommunity,
}: UseInboxSocketEventsProps) {

const privateRefreshTimer =
useRef<ReturnType<typeof setTimeout> | null>(
null
);

const communityRefreshTimer =
useRef<ReturnType<typeof setTimeout> | null>(
null
);

const schedulePrivateRefresh =
useCallback(() => {
if (!refreshPrivate) return;

  if (privateRefreshTimer.current) {
    clearTimeout(privateRefreshTimer.current);
  }

  privateRefreshTimer.current = setTimeout(() => {
    privateRefreshTimer.current = null;
    void refreshPrivate();
  }, 300);
}, [refreshPrivate]);

const scheduleCommunityRefresh =
useCallback(() => {
if (!refreshCommunity) return;

  if (communityRefreshTimer.current) {
    clearTimeout(communityRefreshTimer.current);
  }

  communityRefreshTimer.current = setTimeout(() => {
    communityRefreshTimer.current = null;
    void refreshCommunity();
  }, 300);
}, [refreshCommunity]);

const handleDelivered =
useCallback((event: SocketEventData) => {
const chatId = normalizeId(event?.chatId);

  if (chatId === null) return;

  setRecentChats(prev =>
    prev.map(chat => {
      if (Number(chat.chat_id) !== chatId) {
        return chat;
      }
  
      const nextStatus = updateStatus(
        chat.status ?? "sending",
        "delivered"
      );
  
      return {
        ...chat,
        status:
          nextStatus === "failed"
            ? chat.status
            : nextStatus,
      };
    })
  );

  schedulePrivateRefresh();
}, [
  setRecentChats,
  schedulePrivateRefresh,
]);

const handleSeen =
useCallback((event: SocketEventData) => {
const chatId = normalizeId(event?.chatId);
const senderId = normalizeId(event?.userId);

  if (
    chatId === null ||
    senderId === userId
  ) {
    return;
  }

  setRecentChats(prev =>
    prev.map(chat => {
      if (Number(chat.chat_id) !== chatId) {
        return chat;
      }
  
      const nextStatus = updateStatus(
        chat.status ?? "sending",
        "seen"
      );
  
      return {
        ...chat,
        status:
          nextStatus === "failed"
            ? chat.status
            : nextStatus,
      };
    })
  );

  schedulePrivateRefresh();
}, [
  userId,
  setRecentChats,
  schedulePrivateRefresh,
]);

const handleSync =
useCallback((event: SocketEventData) => {
const chatId = normalizeId(
event?.chatId ??
event?.chat_id ??
event?.message?.chat ??
event?.message?.chat_id
);

  if (
    (
      event?.chatId !== undefined ||
      event?.chat_id !== undefined ||
      event?.message?.chat !== undefined ||
      event?.message?.chat_id !== undefined
    ) &&
    chatId === null
  ) {
    return;
  }

  schedulePrivateRefresh();
}, [schedulePrivateRefresh]);

const handleCommunitySync =
useCallback((event: SocketEventData) => {
const communityId = normalizeId(
event?.communityId ?? event?.community_id
);

  if (communityId === null) return;

  scheduleCommunityRefresh();
}, [scheduleCommunityRefresh]);

const handleCommunityDelivered =
useCallback((event: SocketEventData) => {
const communityId = normalizeId(
event?.communityId ?? event?.community_id
);

  if (communityId === null) return;

  setCommunityChats(prev =>
    prev.map(chat =>
      Number(chat.community_id) !== communityId
        ? chat
        : {
            ...chat,
            status: updateStatus(
              chat.status ?? "sending",
              "delivered"
            ),
          }
    )
  );

  scheduleCommunityRefresh();
}, [
  setCommunityChats,
  scheduleCommunityRefresh,
]);

const handleCommunitySeen =
useCallback((event: SocketEventData) => {
const communityId = normalizeId(
event?.communityId ?? event?.community_id
);

  const senderId = normalizeId(
    event?.userId ??
    event?.senderId ??
    event?.sender_id
  );

  if (
    communityId === null ||
    senderId === userId
  ) {
    return;
  }

  setCommunityChats(prev =>
    prev.map(chat =>
      Number(chat.community_id) !== communityId
        ? chat
        : {
            ...chat,
            status: updateStatus(
              chat.status ?? "sending",
              "seen"
            ),
          }
    )
  );

  scheduleCommunityRefresh();
}, [
  userId,
  setCommunityChats,
  scheduleCommunityRefresh,
]);

useEffect(() => {
const subscriptions = [
DeviceEventEmitter.addListener(
"message-delivered",
handleDelivered
),

  DeviceEventEmitter.addListener(
    "message-seen",
    handleSeen
  ),

  DeviceEventEmitter.addListener(
    "message-synced",
    handleSync
  ),

  DeviceEventEmitter.addListener(
    "community-message-synced",
    handleCommunitySync
  ),

  DeviceEventEmitter.addListener(
    "community-message-delivered",
    handleCommunityDelivered
  ),

  DeviceEventEmitter.addListener(
    "community-message-seen",
    handleCommunitySeen
  ),
];

return () => {
  subscriptions.forEach(subscription =>
    subscription.remove()
  );

  if (privateRefreshTimer.current) {
    clearTimeout(privateRefreshTimer.current);
    privateRefreshTimer.current = null;
  }

  if (communityRefreshTimer.current) {
    clearTimeout(communityRefreshTimer.current);
    communityRefreshTimer.current = null;
  }
};

}, [
handleDelivered,
handleSeen,
handleSync,
handleCommunitySync,
handleCommunityDelivered,
handleCommunitySeen,
]);

return {
onDelivered: handleDelivered,
onSeen: handleSeen,
onSync: handleSync,
onCommunitySync: handleCommunitySync,
onCommunityDelivered: handleCommunityDelivered,
onCommunitySeen: handleCommunitySeen,
};
}