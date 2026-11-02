import React from "react";
import { Pressable, Text, View } from "react-native";

type Props = {
  activeTab: string;
  setActiveTab: (v: string) => void;
};

const tabs = [
  {
    key: "all",
    label: "✨ All",
  },
  {
    key: "people",
    label: "👤 People",
  },
  {
    key: "tribes",
    label: "🔥 Tribes",
  },
  {
    key: "communities",
    label: "💬 Communities",
  },
  {
    key: "posts",
    label: "📝 Posts",
  },
];

export default function SearchTabs({
  activeTab,
  setActiveTab,
}: Props) {
  return (
    <View className="flex-row flex-wrap gap-2">
      {tabs.map((tab) => {
        const active = activeTab === tab.key;

        return (
          <Pressable
            key={tab.key}
            onPress={() => setActiveTab(tab.key)}
            className={`w-[48%] rounded-2xl border px-4 py-3 ${
              active
                ? "border-indigo-600 bg-indigo-600"
                : "border-gray-200 bg-gray-100 dark:border-gray-800 dark:bg-gray-900"
            }`}
          >
            <Text
              className={`text-center text-sm font-semibold ${
                active
                  ? "text-white"
                  : "text-gray-700 dark:text-gray-300"
              }`}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}