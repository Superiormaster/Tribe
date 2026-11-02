import React from "react";
import {
  Pressable,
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
  top,
  left,
  isCurrentUser,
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
      className="absolute z-[9999]"
      style={{
        top,
        left,
        transform: [{ translateX: -50 }],
      }}
    >
      <View className="max-w-[95%] flex-row items-center gap-4 overflow-hidden rounded-full border border-indigo-400 bg-gray-200 px-2 py-1 shadow-2xl dark:border-gray-700 dark:bg-[#202c33]">
        {REACTION_EMOJIS.map((emoji) => (
          <Pressable
            key={emoji}
            onPress={() => handleReaction(emoji)}
            className="items-center justify-center p-1"
          >
            <Text className="text-lg">
              {emoji}
            </Text>
          </Pressable>
        ))}

        <Pressable
          onPress={handleOpenEmojiDrawer}
          className="h-10 w-10 items-center justify-center rounded-full"
        >
          <Text className="text-xl text-gray-700 dark:text-white">
            +
          </Text>
        </Pressable>
      </View>
    </View>
  );
}