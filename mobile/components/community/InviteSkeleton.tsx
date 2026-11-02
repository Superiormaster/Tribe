import React from "react";
import { View } from "react-native";

export default function InviteSkeleton() {
  return (
    <View>
      {[1, 2, 3, 4, 5, 6].map((i) => (
        <View
          key={i}
          className="flex-row items-center justify-between border-b border-gray-200 p-3 dark:border-gray-800"
        >
          <View className="flex-row items-center gap-3">
            <View className="h-12 w-12 rounded-full bg-gray-300 dark:bg-gray-700" />

            <View className="gap-2">
              <View className="h-3 w-28 rounded bg-gray-300 dark:bg-gray-700" />
              <View className="h-3 w-16 rounded bg-gray-300 dark:bg-gray-700" />
            </View>
          </View>

          <View className="h-9 w-20 rounded-xl bg-gray-300 dark:bg-gray-700" />
        </View>
      ))}
    </View>
  );
}