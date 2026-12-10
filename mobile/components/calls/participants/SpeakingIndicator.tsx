import React from "react";

import {
  View,
  Text,
} from "react-native";

interface SpeakingIndicatorProps {
  isSpeaking: boolean;
  showLabel?: boolean;
}

export default function SpeakingIndicator({
  isSpeaking,
  showLabel = false,
}: SpeakingIndicatorProps) {
  if (!isSpeaking) {
    return null;
  }

  return (
    <View className="flex-row items-center gap-1.5">
      <View className="h-2 w-2 rounded-full bg-emerald-400" />

      {showLabel && (
        <Text className="text-xs font-medium text-emerald-400">
          Speaking
        </Text>
      )}
    </View>
  );
}