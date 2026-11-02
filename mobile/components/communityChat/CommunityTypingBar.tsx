import React from "react";
import { Text, View } from "react-native";

type Props = {
  typingUsers: string[];
};

export default function CommunityTypingBar({
  typingUsers,
}: Props) {
  if (!typingUsers?.length) return null;

  return (
    <View className="px-3 py-1">
      <Text className="text-xs text-gray-500 dark:text-gray-400">
        {typingUsers.length === 1
          ? `${typingUsers[0]} is typing...`
          : `${typingUsers.length} people are typing...`}
      </Text>
    </View>
  );
}