import { useContext, useMemo } from "react";
import {
  Image,
  Pressable,
  Text,
  View,
} from "react-native";

import { NotificationContext } from "./NotificationContext";

function formatNotificationTime(value?: string) {
  if (!value) return "Just now";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Just now";
  }

  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export default function NotificationToast() {
  const { toast, dismissToast } = useContext(NotificationContext);

  const avatar = useMemo(() => {
    if (!toast) return "";

    return (
      toast.avatar ||
      toast.actors?.[0]?.avatar ||
      toast.sender?.avatar ||
      ""
    );
  }, [toast]);

  if (!toast) return null;

  const username =
    toast.actors?.[0]?.username ||
    toast.sender?.username ||
    "";

  return (
    <View className="absolute bottom-24 right-4 left-4 z-50">
      <Pressable
        onPress={dismissToast}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        className="flex-row items-center gap-3 rounded-2xl border border-gray-200 bg-white p-3.5 shadow-xl dark:border-gray-700 dark:bg-gray-800"
      >
        {/* Avatar */}
        <View className="relative shrink-0">
          {avatar ? (
            <Image
              source={{ uri: avatar }}
              className="h-11 w-11 rounded-full"
              resizeMode="cover"
            />
          ) : (
            <View className="h-11 w-11 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900">
              <Text className="font-semibold text-blue-600 dark:text-blue-300">
                {username.charAt(0).toUpperCase() || "T"}
              </Text>
            </View>
          )}

          {!toast.read && (
            <View className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-blue-500 dark:border-gray-800" />
          )}
        </View>

        {/* Notification Content */}
        <View className="min-w-0 flex-1">
          <Text
            className="text-sm font-medium text-gray-900 dark:text-white"
            numberOfLines={2}
          >
            {toast.message || "You have a new notification"}
          </Text>

          <Text className="mt-1 text-xs text-gray-400">
            {formatNotificationTime(toast.created_at)}
          </Text>
        </View>

        {/* Dismiss Button */}
        <Pressable
          onPress={dismissToast}
          accessibilityRole="button"
          accessibilityLabel="Dismiss notification"
          hitSlop={10}
          className="shrink-0 px-1"
        >
          <Text className="text-xl text-gray-400">×</Text>
        </Pressable>
      </Pressable>
    </View>
  );
}