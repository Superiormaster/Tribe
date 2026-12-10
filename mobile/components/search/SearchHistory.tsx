import React from "react";
import { Pressable, Text, View } from "react-native";

type Props = {
  history: string[];
  onSelect: (v: string) => void;
  onClear: () => void;
};

export default function SearchHistory({
  history,
  onSelect,
  onClear,
}: Props) {
  if (history.length === 0) {
    return null;
  }

  return (
    <View className="mt-6 mx-2">
      <View className="mb-2 flex-row items-center justify-between">
        <Text className="text-gray-500">
          🕒 Recent Searches
        </Text>

        <Pressable onPress={onClear}>
          <Text className="text-sm text-red-500">
            Clear
          </Text>
        </Pressable>
      </View>

      <View className="flex-row flex-wrap gap-2">
        {history.map((h) => (
          <Pressable
            key={h}
            onPress={() => onSelect(h)}
            className="rounded-full bg-gray-200 px-3 py-1 dark:bg-gray-800"
          >
            <Text className="text-sm text-gray-700 dark:text-gray-200">
              {h}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}