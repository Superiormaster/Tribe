import React from "react";
import { Pressable, Text, View } from "react-native";

type Props = {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onChat: () => void;
};

export default function CommunityTabs({
  activeTab,
  setActiveTab,
  onChat,
}: Props) {
  return (
    <View className="flex-row items-center justify-center gap-3">
      {/* Main Tabs */}
      <View className="flex-row gap-2">
        {["posts", "pending", "members"].map((tab) => (
          <Pressable
            key={tab}
            onPress={() => setActiveTab(tab)}
            className={`rounded-lg px-3 py-1.5 ${
              activeTab === tab
                ? "bg-indigo-600"
                : "bg-gray-200 dark:bg-gray-800"
            }`}
          >
            <Text
              className={`text-sm font-medium capitalize ${
                activeTab === tab
                  ? "text-white"
                  : "text-gray-700 dark:text-gray-200"
              }`}
            >
              {tab}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Special Chat Button */}
      <Pressable
        onPress={onChat}
        className="rounded-lg bg-indigo-500 px-4 py-1.5 shadow-sm"
      >
        <Text className="text-sm font-semibold text-white">
          Chat
        </Text>
      </Pressable>
    </View>
  );
}