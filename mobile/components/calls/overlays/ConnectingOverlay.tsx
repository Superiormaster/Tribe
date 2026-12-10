import React from "react";
import { ActivityIndicator, Text, View } from "react-native";

interface ConnectingOverlayProps {
  visible?: boolean;
  message?: string;
}

export default function ConnectingOverlay({
  visible = true,
  message = "Connecting to call...",
}: ConnectingOverlayProps) {
  if (!visible) return null;

  return (
    <View className="absolute inset-0 z-50 items-center justify-center bg-gray-950/80 px-6">
      <View className="items-center rounded-3xl border border-gray-700 bg-gray-900 px-10 py-8">
        <ActivityIndicator size="large" color="#22D3EE" />

        <Text className="mt-5 text-base font-semibold text-white">
          {message}
        </Text>

        <Text className="mt-2 text-center text-sm text-gray-400">
          Please wait while we establish your connection.
        </Text>
      </View>
    </View>
  );
}