import React from "react";
import { ActivityIndicator, Text, View } from "react-native";

interface ReconnectingOverlayProps {
  visible?: boolean;
  message?: string;
}

export default function ReconnectingOverlay({
  visible = true,
  message = "Reconnecting...",
}: ReconnectingOverlayProps) {
  if (!visible) return null;

  return (
    <View className="absolute inset-0 z-50 items-center justify-center bg-gray-950/80 px-6">
      <View className="items-center rounded-3xl border border-gray-700 bg-gray-900 px-10 py-8">
        <ActivityIndicator size="large" color="#FBBF24" />

        <Text className="mt-5 text-base font-semibold text-white">
          {message}
        </Text>

        <Text className="mt-2 text-center text-sm text-gray-400">
          Checking your connection. Please stay on the call.
        </Text>
      </View>
    </View>
  );
}