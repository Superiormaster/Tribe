import React from "react";
import { View } from "react-native";

export default function SearchSkeleton() {
  return (
    <View className="gap-6">
      {/* USERS */}
      <View>
        <View className="mb-3 h-4 w-24 rounded bg-gray-300 dark:bg-gray-700" />

        {[1, 2, 3].map((i) => (
          <View
            key={i}
            className="mb-2 flex-row items-center gap-3 rounded-lg border border-gray-200 p-3 dark:border-gray-800"
          >
            <View className="h-10 w-10 rounded-full bg-gray-300 dark:bg-gray-700" />

            <View className="h-3 w-32 rounded bg-gray-300 dark:bg-gray-700" />
          </View>
        ))}
      </View>

      {/* COMMUNITIES */}
      <View>
        <View className="mb-3 h-4 w-32 rounded bg-gray-300 dark:bg-gray-700" />

        {[1, 2].map((i) => (
          <View
            key={i}
            className="mb-2 rounded-lg border border-gray-200 p-3 dark:border-gray-800"
          >
            <View className="h-3 w-40 rounded bg-gray-300 dark:bg-gray-700" />
          </View>
        ))}
      </View>

      {/* POSTS */}
      <View>
        <View className="mb-3 h-4 w-24 rounded bg-gray-300 dark:bg-gray-700" />

        {[1, 2, 3].map((i) => (
          <View
            key={i}
            className="mb-2 gap-2 rounded-lg border border-gray-200 p-4 dark:border-gray-800"
          >
            <View className="h-3 w-full rounded bg-gray-300 dark:bg-gray-700" />

            <View className="h-3 w-2/3 rounded bg-gray-300 dark:bg-gray-700" />
          </View>
        ))}
      </View>
    </View>
  );
}