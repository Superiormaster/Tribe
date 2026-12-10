import React from "react";
import { Pressable, Text, View } from "react-native";

type TrendingItem = {
  query: string;
  count: number;
  unique_users: number;
};

type Props = {
  trending: TrendingItem[];
  onSelect: (v: string) => void;
};

export default function TrendingSearches({
  trending,
  onSelect,
}: Props) {
  if (!trending || trending.length === 0) {
    return null;
  }

  return (
    <View className="mt-6 mx-2">
      <Text className="mb-2 text-gray-500">
        🔥 Trending Searches
      </Text>

      <View className="flex-row flex-wrap gap-2">
        {trending.map((t, index) => (
          <Pressable
            key={`${t.query}-${index}`}
            onPress={() => onSelect(t.query)}
            className="flex-row items-center rounded-full bg-gray-200 px-3 py-1 dark:bg-gray-800"
          >
            <Text className="text-sm text-gray-700 dark:text-gray-300">
              {t.query}
            </Text>

            <Text className="ml-1 text-xs text-gray-400">
              ({t.count})
            </Text>

            <Text className="ml-1 text-xs text-gray-400">
              {t.unique_users} people
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}