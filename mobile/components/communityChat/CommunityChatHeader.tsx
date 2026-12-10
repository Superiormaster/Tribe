import React from "react";
import { Image, Pressable, Text, View } from "react-native";
import { Video, ArrowLeft, Pin, Phone, MoreVertical } from "lucide-react-native";
import { useNavigation } from "@/utils/useNavigation";

import { formatCount } from "@/utils/formatCount";
import { Community } from "@/utils/communityChatPage/community";

type Props = {
  communityData: Community | null;

  onlineCount: number;
  chatLocked: boolean;
  isTyping: boolean;
  typingCount?: number;
  typingUsers?: { username: string }[];

  onMore: () => void;
  onAudioCall?: () => void;
  onVideoCall?: () => void;
};

export default function CommunityChatHeader({
  communityData,
  onlineCount,
  chatLocked,
  isTyping,
  typingCount = 1,
  typingUsers = [],
  onMore,
  onAudioCall,
  onVideoCall,
}: Props) {
  const communityId = communityData?.id;

  const { push, back } = useNavigation();

  const openCommunity = () => {
    if (!communityId) return;

    push(`/main/community/${communityId}` as any);
  };

  return (
    <View className="absolute left-0 right-0 top-0 z-50 flex-row items-center h-20 justify-between gap-2 border-b border-gray-200 bg-white px-3 py-2 dark:border-gray-800 dark:bg-gray-900">
      {/* LEFT */}
      <View className="flex-1 flex-row items-center gap-3">
        {/* Back */}
        <Pressable
          onPress={() => back()}
          className="h-10 w-8 items-center justify-center"
          hitSlop={8}
        >
          <ArrowLeft
            size={17}
            color="#9ca3af"
          />
        </Pressable>

        {/* Community Avatar */}
        <Pressable
          onPress={openCommunity}
          className="h-9 w-9 overflow-hidden rounded-full bg-gray-300 dark:bg-gray-700"
        >
          {communityData?.cover_image_url ? (
            <Image
              source={{
                uri: communityData.cover_image_url,
              }}
              resizeMode="cover"
              className="h-9 w-9"
            />
          ) : (
            <View className="h-9 w-9 items-center justify-center">
              <Text className="text-xs font-bold text-white">
                {communityData?.name
                  ?.slice(0, 2)
                  ?.toUpperCase() || "CM"}
              </Text>
            </View>
          )}
        </Pressable>

        {/* Community Info */}
        <View className="min-w-0 flex-1">
          <Pressable
            onPress={openCommunity}
            className="self-start"
          >
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              className="font-semibold text-gray-700 dark:text-gray-100"
            >
              {communityData?.name || "Community"}
            </Text>
          </Pressable>

          <View className="mt-0.5">
            {isTyping ? (
              <Text
                numberOfLines={1}
                ellipsizeMode="tail"
                className="text-xs text-gray-500"
              >
                {typingUsers.length === 1
                  ? `${typingUsers[0].username} is typing...`
                  : `${typingUsers.length} people are typing...`}
              </Text>
            ) : (
              <Text
                numberOfLines={1}
                ellipsizeMode="tail"
                className="text-xs text-gray-500"
              >
                {formatCount(
                  communityData?.member_count ??
                  communityData?.members_count ??
                  0
                )}{" "}
                members • {formatCount(onlineCount)} online
              </Text>
            )}
          </View>

          {chatLocked && (
            <View className="mt-0.5">
              <Pin size={14} color="#ef4444" />
            </View>
          )}
        </View>
      </View>

      {/* RIGHT */}
      <View className="flex-row items-center gap-4">
        <Pressable
          onPress={onAudioCall}
          className="h-10 w-10 items-center justify-center"
        >
          <Phone size={20} color="#6b7280" />
        </Pressable>

        <Pressable
          onPress={onVideoCall}
          className="h-10 w-10 items-center justify-center rounded-full"
        >
          <Video size={20} color="#6b7280" />
        </Pressable>

        <Pressable
          onPress={onMore}
          className="h-10 w-10 items-center justify-center"
          hitSlop={8}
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