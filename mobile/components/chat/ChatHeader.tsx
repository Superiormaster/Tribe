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
ArrowLeft,
Phone,
} from "lucide-react-native";

import type { ChatUser } from "@/components/chat/chat";

import AppLink from "@/components/AppLink";

import { useNavigation } from "@/utils/useNavigation";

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
const { back } = useNavigation();

return (
<View
className="
relative
z-50
h-16
w-full
shrink-0
flex-row
items-center
justify-between
border-b
border-gray-200
bg-white
px-3
dark:border-gray-800
dark:bg-gray-900
"
>
{/* LEFT */}
<View className="min-w-0 flex-1 flex-row items-center gap-2">

    {/* BACK */}
    <Pressable
      onPress={back}
      className="h-10 w-9 shrink-0 items-center justify-center"
      hitSlop={8}
    >
      <ArrowLeft
        size={20}
        color="#6b7280"
      />
    </Pressable>

    {/* AVATAR */}
    <AppLink
      href={`/main/profile/${chatUser?.username ?? ""}`}
      prefetch={false}
      className="shrink-0"
    >
      <View className="h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-gray-300 dark:bg-gray-700">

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
                .toUpperCase() ?? ""}
            </Text>
          </View>
        )}

      </View>
    </AppLink>

    {/* USER INFO */}
    <View className="min-w-0 flex-1">

      <AppLink
        href={`/main/profile/${chatUser?.username ?? ""}`}
        prefetch={false}
      >
        <Text
          numberOfLines={1}
          className="font-semibold text-gray-700 dark:text-gray-100"
        >
          {chatUser?.username ?? ""}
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
              ? formatMutedUntil(mutedUntil)
              : "Muted"}
          </Text>
        )}
      </View>
    </View>
  </View>

  {/* RIGHT ACTIONS */}
  <View className="shrink-0 flex-row items-center gap-1">

    {/* AUDIO CALL */}
    <Pressable
      onPress={onAudioCall}
      className="h-10 w-10 items-center justify-center rounded-full"
      hitSlop={5}
    >
      <Phone
        size={19}
        color="#6b7280"
      />
    </Pressable>

    {/* VIDEO CALL */}
    <Pressable
      onPress={onVideoCall}
      className="h-10 w-10 items-center justify-center rounded-full"
      hitSlop={5}
    >
      <Video
        size={20}
        color="#6b7280"
      />
    </Pressable>

    {/* MORE OPTIONS */}
    <Pressable
      onPress={onMore}
      className="h-10 w-10 items-center justify-center rounded-full"
      hitSlop={5}
    >
      <MoreVertical
        size={21}
        color="#6b7280"
      />
    </Pressable>

  </View>
</View>

);
}