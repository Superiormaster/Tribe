import React from "react";
import {
  Pressable,
  ScrollView,
  Text,
} from "react-native";
import type { SearchTab } from "@/lib/useSearch";

type Props = {
  activeTab: SearchTab;
  setActiveTab: React.Dispatch<
    React.SetStateAction<SearchTab>
  >;
};

const tabs: { key: SearchTab; label: string }[] = [
  { key: "all", label: "✨ All" },
  { key: "people", label: "👤 People" },
  { key: "tribes", label: "🔥 Tribes" },
  { key: "communities", label: "💬 Communities" },
  { key: "posts", label: "📝 Posts" },
];

export default function SearchTabs({
  activeTab,
  setActiveTab,
}: Props) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{
        gap: 8,
        paddingHorizontal: 2,
        paddingBottom: 2,
      }}
    >
      {tabs.map((tab) => {
        const active = activeTab === tab.key;

        return (
          <Pressable
            key={tab.key}
            onPress={() => setActiveTab(tab.key)}
            className={`rounded-full border px-5 py-2.5 ${
              active
                ? "border-indigo-600 bg-indigo-600"
                : "border-gray-200 bg-gray-100 dark:border-gray-800 dark:bg-gray-900"
            }`}
          >
            <Text
              className={`text-sm font-semibold ${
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
    </ScrollView>
  );
}