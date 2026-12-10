import React from "react";
import { Image, Pressable, Text, View } from "react-native";
import InboxChatBubble from "./InboxChatBubble";
import { normalizeImageUri } from "@/utils/normalizeImageUri";

interface Props {
  chat: any;
  draft: any;
  pending: any;
  selected: boolean;
  bind: any;
  currentUserId: any;
}

export default function RecentInboxItem({
  chat,
  draft,
  pending,
  selected,
  bind,
  currentUserId,
}: Props) {
  const avatarUri = normalizeImageUri(chat.avatar);
  
  return (
    <Pressable
      {...bind}
      className={`flex-row items-start gap-3 rounded-lg p-3 ${
        selected
          ? "bg-blue-100 dark:bg-blue-900"
          : "bg-transparent dark:bg-transparent"
      }`}
    >
      {avatarUri ? (
        <Image
          source={{ uri: avatarUri }}
          accessibilityLabel={chat.username}
          resizeMode="cover"
          className="h-12 w-12 shrink-0 rounded-full"
        />
      ) : (
        <View className="h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gray-400">
          <Text className="font-bold text-white">
            {chat.username.slice(0, 2).toUpperCase()}
          </Text>
        </View>
      )}

      <View className="min-w-0 flex-1">
        <InboxChatBubble
          chat={chat}
          draft={draft}
          pending={pending}
          currentUserId={currentUserId}
        />
      </View>
    </Pressable>
  );
}