import React from "react";
import { Image, Pressable, Text, View } from "react-native";
import InboxChatBubble from "./InboxChatBubble";
import type { CommunityChatMeta } from "@/hooks/communityInbox/useCommunityPendingMessages";
import { normalizeImageUri } from "@/utils/normalizeImageUri";

interface Props {
  chat: any;
  draft: any;
  pending: any;
  selected: boolean;
  chatMeta?: CommunityChatMeta;
  bind: any;
  currentUserId: number;
}

export default function CommunityInboxItem({
  chat,
  draft,
  pending,
  selected,
  chatMeta,
  bind,
  currentUserId,
}: Props) {
  const communityCover =
    chat.cover_image_url ??
    chat.community_cover_image_url ??
    chat.community_cover ??
    chat.cover_image ??
    pending?.cover_image_url ??
    chatMeta?.cover_image_url ??
    null;
  
  const communityCoverUri =
    normalizeImageUri(communityCover);

  const communityName =
    chat.community_name ??
    pending?.community_name ??
    pending?.name ??
    draft?.community_name ??
    draft?.name ??
    chatMeta?.communityName ??
    "Unknown Community";

  const communityChat = {
    ...chat,

    chat_type: "community",

    community_id:
      chat.community_id ??
      pending?.community_id,

    community_name: communityName,

    cover_image_url: communityCover,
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
      {/* COMMUNITY AVATAR */}
      {communityCoverUri ? (
        <Image
          source={{ uri: communityCoverUri }}
          accessibilityLabel={communityName}
          resizeMode="cover"
          className="h-12 w-12 shrink-0 rounded-full"
        />
      ) : (
        <View className="h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gray-400">
          <Text className="font-bold text-white">
            {communityName
              .slice(0, 2)
              .toUpperCase()}
          </Text>
        </View>
      )}

      {/* CHAT CONTENT */}
      <View className="min-w-0 flex-1">
        <InboxChatBubble
          chat={communityChat}
          draft={draft}
          pending={pending}
          currentUserId={currentUserId}
        />
      </View>
    </Pressable>
  );
}