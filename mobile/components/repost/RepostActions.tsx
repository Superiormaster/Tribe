import React from "react";
import { Pressable, Text, View } from "react-native";
import { Repeat, MessageCircle } from "lucide-react-native";

interface RepostActionsProps {
  onNormal: () => void;
  onQuote: () => void;
}

export default function RepostActions({
  onNormal,
  onQuote,
}: RepostActionsProps) {
  return (
    <View className="flex-col space-y-2">
      {/* NORMAL REPOST */}
      <Pressable
        onPress={onNormal}
        className="flex-row items-center gap-1 rounded-lg px-1 py-2 active:bg-gray-100 dark:active:bg-gray-700"
      >
        <Repeat size={18} color="#4b5563" />
        <Text className="text-gray-700 dark:text-gray-400">
          Repost
        </Text>
      </Pressable>

      {/* QUOTE REPOST */}
      <Pressable
        onPress={onQuote}
        className="flex-row items-center gap-1 rounded-lg px-1 py-2 active:bg-gray-100 dark:active:bg-gray-700"
      >
        <MessageCircle size={18} color="#4b5563" />
        <Text className="text-gray-700 dark:text-gray-400">
          Quote Repost
        </Text>
      </Pressable>
    </View>
  );
}