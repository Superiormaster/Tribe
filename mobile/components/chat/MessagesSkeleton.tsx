import React from "react";
import { View } from "react-native";

export default function MessagesSkeleton() {
  return (
    <View className="my-14 h-full flex-1 p-4">
      {/* Header */}
      <View className="mb-6 h-8 w-32 rounded bg-gray-200 dark:bg-gray-800" />

      <View className="gap-4">
        {[...Array(8)].map((_, i) => (
          <View
            key={i}
            className="flex-row items-center gap-3"
          >
            {/* Avatar */}
            <View className="h-12 w-12 shrink-0 rounded-full bg-gray-200 dark:bg-gray-800" />

            {/* Text */}
            <View className="flex-1">
              <View className="mb-2 h-4 w-32 rounded bg-gray-200 dark:bg-gray-800" />

              <View className="h-3 w-52 rounded bg-gray-200 dark:bg-gray-800" />
            </View>

            {/* Time */}
            <View className="h-3 w-10 rounded bg-gray-200 dark:bg-gray-800" />
          </View>
        ))}
      </View>
    </View>
  );
}