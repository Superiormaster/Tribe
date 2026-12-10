import React from "react";

import {
Pressable,
ScrollView,
Text,
View,
} from "react-native";

import { REACTION_EMOJIS } from "@/utils/chat/reactions";

type Props = {
visible: boolean;
top: number;
left: number;
isCurrentUser: boolean;
messageId: string | null;
onReact: (messageId: string, emoji: string) => void;
onClose: () => void;
onOpenEmojiDrawer?: () => void;
onClearSelection?: () => void;
};

export default function ReactionPicker({
visible,
messageId,
onReact,
onClose,
onOpenEmojiDrawer,
onClearSelection,
}: Props) {
if (!visible) return null;

const handleReaction = (emoji: string) => {
if (!messageId) return;

onReact(messageId, emoji);
onClearSelection?.();
onClose();

};

const handleOpenEmojiDrawer = () => {
onClearSelection?.();
onClose();
onOpenEmojiDrawer?.();
};

return (
<View
className="absolute left-0 top-0 z-[9999]"
style={{
width: "100%",
}}
>
<View
className="
w-full
flex-row
items-center
rounded-full
border
border-indigo-400
bg-gray-200
px-2
py-1
shadow-2xl
dark:border-gray-700
dark:bg-[#202c33]
"
>
{/* HORIZONTAL EMOJI SCROLLER */}

    <ScrollView
      horizontal
      nestedScrollEnabled
      directionalLockEnabled
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="always"
      style={{
        flex: 1,
        minWidth: 0,
      }}
      contentContainerStyle={{
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingRight: 8,
      }}
    >
      {REACTION_EMOJIS.map((emoji) => (
        <Pressable
          key={emoji}
          onPress={() =>
            handleReaction(emoji)
          }
          className="
            items-center
            justify-center
            p-1
          "
        >
          <Text className="text-xl">
            {emoji}
          </Text>
        </Pressable>
      ))}
    </ScrollView>

    {/* FIXED EMOJI DRAWER BUTTON */}

    <Pressable
      onPress={handleOpenEmojiDrawer}
      className="
        h-10
        w-10
        shrink-0
        items-center
        justify-center
        rounded-full
      "
    >
      <Text className="text-xl text-gray-700 dark:text-white">
        +
      </Text>
    </Pressable>
  </View>
</View>

);
}