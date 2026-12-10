import React from "react";
import {
  Image,
  Pressable,
  Text,
  View,
} from "react-native";

import {
  Video,
  PhoneMissed,
  PhoneOutgoing,
  PhoneIncoming,
} from "lucide-react-native";

export type CallTimelineItem = {
  item_type: "call";
  id: number;
  chat: number;

  initiator: {
    id: number;
    username: string;
    avatar?: string | null;
  };

  call_type: "audio" | "video";
  call_scope: "private" | "group";

  status:
    | "ringing"
    | "ongoing"
    | "ended"
    | "missed"
    | "cancelled"
    | "rejected"
    | "busy"
    | "failed";

  end_reason: string;
  duration: number;

  created_at: string;
  started_at: string | null;
  ended_at: string | null;

  viewer_participant_status:
    | "invited"
    | "ringing"
    | "accepted"
    | "joined"
    | "declined"
    | "missed"
    | "left"
    | "removed"
    | "disconnected"
    | null;

  viewer_joined_at: string | null;
};

type Props = {
  call: CallTimelineItem;
  currentUserId: number;
  onPress?: (call: CallTimelineItem) => void;

  selectedMessages?: Set<string | number>;
  toggleSelectMessage?: (
    id: string | number
  ) => void;
};

export default function CallMessageBubble({
  call,
  currentUserId,
  onPress,
  selectedMessages,
  toggleSelectMessage,
}: Props) {
  const isVideo = call.call_type === "video";
  const isGroupCall = call.call_scope === "group";

  const isOutgoing =
    Number(call.initiator?.id) ===
    Number(currentUserId);

  // Must match the key used by the selection hook.
  const selectionKey = `call-${call.id}`;

  const isSelected =
    selectedMessages?.has(selectionKey) ?? false;

  const isSelectionMode =
    (selectedMessages?.size ?? 0) > 0;

  const handlePress = () => {
    if (isSelectionMode) {
      toggleSelectMessage?.(selectionKey);
      return;
    }

    onPress?.(call);
  };

  const handleLongPress = () => {
    toggleSelectMessage?.(selectionKey);
  };

  const callerName =
    call.initiator?.username || "Unknown user";

  const callerAvatar =
    call.initiator?.avatar || null;

  const viewerJoined =
    Boolean(call.viewer_joined_at) ||
    ["joined", "left", "disconnected"].includes(
      call.viewer_participant_status || ""
    );

  const isMissed =
    !isOutgoing &&
    call.viewer_participant_status === "missed";

  const isDeclined =
    !isOutgoing &&
    call.viewer_participant_status === "declined";

  const isSuccessful =
    viewerJoined &&
    ["ended", "ongoing"].includes(call.status);

  const formatDuration = (seconds: number) => {
    const safeSeconds = Math.max(
      0,
      Number(seconds) || 0
    );

    const minutes = Math.floor(safeSeconds / 60);
    const remainingSeconds = safeSeconds % 60;

    if (minutes >= 60) {
      const hours = Math.floor(minutes / 60);
      const remainingMinutes = minutes % 60;

      return `${hours}h ${remainingMinutes}m`;
    }

    return `${minutes}m ${remainingSeconds
      .toString()
      .padStart(2, "0")}s`;
  };

  const callTitle = isVideo
    ? "Video call"
    : "Voice call";

  let title = callTitle;
  let subtitle = "";

  if (isMissed) {
    title = isVideo
      ? "Missed video call"
      : "Missed voice call";

    subtitle = "You missed this call";
  } else if (isDeclined) {
    title = isVideo
      ? "Video call declined"
      : "Voice call declined";

    subtitle = "Call declined";
  } else if (isSuccessful) {
    subtitle = `Duration · ${formatDuration(
      call.duration
    )}`;
  } else if (call.status === "cancelled") {
    subtitle = isOutgoing
      ? "You cancelled the call"
      : "Call cancelled";
  } else if (
    call.status === "busy" ||
    call.viewer_participant_status === "disconnected"
  ) {
    subtitle = "Call was interrupted";
  } else if (call.status === "failed") {
    subtitle = "Call failed";
  } else if (call.status === "missed") {
    title = isVideo
      ? "Missed video call"
      : "Missed voice call";

    subtitle = "No answer";
  } else {
    subtitle = isOutgoing
      ? "Outgoing call"
      : "Incoming call";
  }

  const Icon = isMissed
    ? PhoneMissed
    : isOutgoing
      ? PhoneOutgoing
      : PhoneIncoming;

  const iconColor =
    isMissed || isDeclined
      ? "#EF4444"
      : "#22C55E";

  const callTime = call.created_at
    ? new Date(call.created_at).toLocaleTimeString(
        [],
        {
          hour: "2-digit",
          minute: "2-digit",
        }
      )
    : "";

  const showCallerAvatar =
    isGroupCall && !isOutgoing;

  const groupInitiatorLabel = isGroupCall
    ? isOutgoing
      ? "You started a call"
      : `${callerName} started a call`
    : null;

  return (
    <View
      className={`
        w-full
        flex-row
        items-center
        py-2
        ${
          isOutgoing
            ? "justify-end"
            : "justify-start"
        }
        ${
          isSelected
            ? "rounded-xl bg-indigo-900/20"
            : ""
        }
      `}
    >
      {showCallerAvatar && (
        <View
          className="
            mr-2
            h-9
            w-9
            shrink-0
            items-center
            justify-center
            overflow-hidden
            rounded-full
            border
            border-gray-300
            bg-gray-200
            dark:border-gray-700
            dark:bg-gray-900
          "
        >
          {callerAvatar ? (
            <Image
              source={{ uri: callerAvatar }}
              resizeMode="cover"
              className="h-full w-full"
            />
          ) : (
            <Text className="text-sm font-semibold text-gray-700 dark:text-white">
              {callerName.charAt(0).toUpperCase()}
            </Text>
          )}
        </View>
      )}

      <Pressable
        onPress={handlePress}
        onLongPress={handleLongPress}
        delayLongPress={350}
        className={`
          w-[80%]
          max-w-[300px]
          flex-row
          items-center
          rounded-2xl
          border
          px-3
          py-3
          ${
            isSelected
              ? "border-indigo-500 bg-indigo-100 dark:border-cyan-500 dark:bg-indigo-900/50"
              : "border-gray-300 bg-gray-100 dark:border-gray-700 dark:bg-gray-800"
          }
        `}
      >
        <View
          className="
            h-11
            w-11
            shrink-0
            items-center
            justify-center
            rounded-full
            bg-gray-200
            dark:bg-gray-900
          "
        >
          {isVideo ? (
            <Video
              size={21}
              color={iconColor}
            />
          ) : (
            <Icon
              size={21}
              color={iconColor}
            />
          )}
        </View>

        <View className="ml-3 flex-1">
          {groupInitiatorLabel && (
            <Text
              numberOfLines={1}
              className="
                mb-1
                text-[11px]
                font-semibold
                text-indigo-600
                dark:text-cyan-400
              "
            >
              {groupInitiatorLabel}
            </Text>
          )}

          <Text
            className={`
              text-sm
              font-semibold
              ${
                isMissed || isDeclined
                  ? "text-red-500"
                  : "text-gray-900 dark:text-white"
              }
            `}
          >
            {title}
          </Text>

          <Text className="mt-1 text-xs text-gray-600 dark:text-gray-400">
            {subtitle}
          </Text>

          <Text className="mt-1 text-[10px] text-gray-500 dark:text-gray-500">
            {callTime}
          </Text>
        </View>
      </Pressable>
    </View>
  );
}