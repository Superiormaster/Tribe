import React from "react";
import {
  Pressable,
  Text,
  View,
} from "react-native";

import {
  Clock3,
  Check,
  CheckCheck,
  AlertCircle,
} from "lucide-react-native";

type Props = {
  msg: any;
  isCurrentUser: boolean;
  isMediaMessage: boolean;
  retryFailedMessage?: (msg: any) => void;
  resendPendingMessage?: (msg: any) => void;
};

export default function MessageFooter({
  msg,
  isCurrentUser,
  isMediaMessage,
  retryFailedMessage,
  resendPendingMessage,
}: Props) {
  const displayTime = isCurrentUser
    ? msg.client_created_at ?? msg.created_at
    : msg.created_at;

  const formattedTime = displayTime
    ? new Date(displayTime).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  return (
    <View className="mt-1 flex-row items-center justify-end gap-1">
      <Text
        className={`text-[10px] ${
          isCurrentUser
            ? "text-gray-700 dark:text-green-100"
            : "text-gray-700 dark:text-gray-400"
        }`}
      >
        {formattedTime}
      </Text>

      {isCurrentUser && (
        <View className="flex-row items-center">
          {/* Pending / Sending / Uploading */}
          {["pending", "sending", "uploading"].includes(
            msg.status
          ) && (
            <Clock3
              size={14}
              color="#6b7280"
            />
          )}

          {/* Sent */}
          {msg.status === "sent" && (
            <Check
              size={14}
              color="#4f46e5"
            />
          )}

          {/* Delivered */}
          {msg.status === "delivered" && (
            <CheckCheck
              size={14}
              color="#6b7280"
            />
          )}

          {/* Seen */}
          {msg.status === "seen" && (
            <CheckCheck
              size={14}
              color="#4f46e5"
            />
          )}

          {/* Failed media */}
          {msg.status === "failed" && isMediaMessage && (
            <AlertCircle
              size={14}
              color="#ef4444"
            />
          )}

          {/* Failed text message */}
          {!isMediaMessage && msg.status === "failed" && (
            <Pressable
              onPress={() => retryFailedMessage?.(msg)}
              className="ml-1"
            >
              <Text className="text-[10px] text-red-500 dark:text-red-300">
                Retry
              </Text>
            </Pressable>
          )}

          {/* Pending text message */}
          {!isMediaMessage && msg.status === "pending" && (
            <Pressable
              onPress={() => resendPendingMessage?.(msg)}
              className="ml-1"
            >
              <Text className="text-[10px] text-red-300">
                Resend
              </Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}