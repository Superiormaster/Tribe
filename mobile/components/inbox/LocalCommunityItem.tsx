import React from "react";
import { Image, Pressable, Text, View } from "react-native";
import InboxChatBubble from "./InboxChatBubble";

interface Props {
  chatId: number;
  draft: any;
  pending: any;
  chatMeta: any;
  selected: boolean;
  bind: any;
  currentUserId: number;
}

export default function LocalCommunityItem({
  chatId,
  draft,
  pending,
  chatMeta,
  selected,
  bind,
  currentUserId,
}: Props) {
  const chat = {
    chat_id: chatId,
    community_name:
      pending?.community_name ||
      pending?.name ||
      chatMeta?.name ||
      "Unknown Community",

    cover_image_url:
      pending?.cover_image_url ||
      chatMeta?.cover_image_url,

    unseen: 0,
    pinned: false,

    created_at:
      pending?.created_at ||
      draft?.updated_at,
  };

  return (
    <Pressable
      {...bind}
      className={`flex-row items-start gap-3 rounded-lg p-3 ${
        selected
          ? "bg-blue-100 dark:bg-blue-900"
          : "bg-transparent dark:bg-transparent"
      }`}
    >
      {chat.cover_image_url ? (
        <Image
          source={{ uri: chat.cover_image_url }}
          accessibilityLabel={chat.community_name}
          resizeMode="cover"
          className="h-12 w-12 shrink-0 rounded-full"
        />
      ) : (
        <View className="h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gray-400">
          <Text className="font-bold text-white">
            {chat.community_name.slice(0, 2).toUpperCase()}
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