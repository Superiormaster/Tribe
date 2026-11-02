import React from "react";
import { View } from "react-native";

import LoadingSkeleton from "@/components/analytics/LoadingSkeleton";

export default function Loading() {
  return (
    <View className="relative min-h-screen flex-1 overflow-hidden bg-gray-200 dark:bg-gray-900">
      {/* Background */}
      <View className="absolute inset-0 bg-indigo-100/70 dark:bg-gray-950" />

      {/* Soft light-mode glow */}
      <View className="absolute -left-32 -top-32 h-72 w-72 rounded-full bg-indigo-300/20 dark:bg-indigo-500/10" />

      {/* Bottom-right glow */}
      <View className="absolute -bottom-32 -right-32 h-72 w-72 rounded-full bg-blue-300/20 dark:bg-blue-500/10" />

      {/* Content */}
      <View className="mx-auto w-full max-w-7xl px-4 py-6">
        <LoadingSkeleton cards={8} />
      </View>
    </View>
  );
}