import React from "react";
import {
  Image,
  Pressable,
  Text,
  View,
} from "react-native";

import {
  MoreVertical,
  Video,
} from "lucide-react-native";

import type { ChatUser } from "@/components/chat/chat";
import AppLink from "@/components/AppLink";

type Props = {
  chatUser: ChatUser | null;
  isTyping: boolean;
  isMuted: boolean;
  mutedUntil?: string | null;
  formatMutedUntil: (
    date?: string | null
  ) => string;
  onAudioCall: () => void;
  onVideoCall: () => void;
  formatLastSeen: (
    date?: string | null
  ) => string;
  onMore: () => void;
};

export default function ChatHeader({
  chatUser,
  isTyping,
  onAudioCall,
  onVideoCall,
  formatLastSeen,
  isMuted,
  mutedUntil,
  formatMutedUntil,
  onMore,
}: Props) {
  return (
    <View
      className="
        absolute
        left-0
        right-0
        top-0
        z-50
        flex-row
        items-center
        justify-between
        border-b
        border-gray-200
        bg-white
        px-3
        py-2
        dark:border-gray-800
        dark:bg-gray-900
      "
    >
      {/* LEFT */}
      <View className="flex-row items-center gap-3">
        {/* BACK */}
        <Pressable
          onPress={() => {
            // Preserves the web back behavior.
            // Use router.back() from the parent/navigation layer
            // if this screen requires expo-router navigation.
          }}
          className="px-2 py-1"
        >
          <Text className="text-2xl text-gray-700 dark:text-gray-100">
            ←
          </Text>
        </Pressable>

        {/* AVATAR */}
        <AppLink
          href={`/main/profile/${chatUser?.username}`}
          prefetch={false}
          className="shrink-0"
        >
          <View className="h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-gray-300">
            {chatUser?.avatar ? (
              <Image
                source={{
                  uri: chatUser.avatar,
                }}
                resizeMode="cover"
                className="h-9 w-9 rounded-full"
              />
            ) : (
              <View className="h-9 w-9 items-center justify-center rounded-full bg-gray-400">
                <Text className="text-xs text-white">
                  {chatUser?.username
                    ?.slice(0, 2)
                    .toUpperCase()}
                </Text>
              </View>
            )}
          </View>
        </AppLink>

        {/* USER INFO */}
        <View className="min-w-0 flex-1">
          <AppLink
            href={`/main/profile/${chatUser?.username}`}
            prefetch={false}
          >
            <Text
              numberOfLines={1}
              className="font-semibold text-gray-700 dark:text-gray-100"
            >
              {chatUser?.username}
            </Text>
          </AppLink>

          <View>
            {isTyping ? (
              <Text className="text-xs text-gray-500">
                typing...
              </Text>
            ) : chatUser?.status === "online" ? (
              <View className="flex-row items-center gap-1">
                <View className="h-2 w-2 rounded-full bg-green-500" />

                <Text className="text-xs text-green-500">
                  online
                </Text>
              </View>
            ) : (
              <Text
                numberOfLines={1}
                className="text-xs text-gray-500"
              >
                {formatLastSeen(
                  chatUser?.last_seen
                )}
              </Text>
            )}

            {isMuted && (
              <Text
                numberOfLines={1}
                className="text-[11px] text-gray-400"
              >
                {mutedUntil
                  ? formatMutedUntil(
                      mutedUntil
                    )
                  : "Muted"}
              </Text>
            )}
          </View>
        </View>
      </View>

      {/* RIGHT */}
      <View className="flex-row items-center gap-4 text-gray-600 dark:text-gray-300">
        <Pressable
          onPress={onAudioCall}
          className="hover:text-indigo-600"
        >
          📞
        </Pressable>

        <Pressable
          onPress={onVideoCall}
          className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800"
        >
          <Video size={20} />
        </Pressable>

        <Pressable
          onPress={onMore}
          className="rounded-full p-2 active:bg-gray-100 dark:active:bg-gray-800"
        >
          <MoreVertical
            size={20}
            color="#6b7280"
          />
        </Pressable>
      </View>
    </View>
  );
}