import React from "react";
import { Text, View } from "react-native";
import AppLink from "@/components/AppLink";
import { MessageCircle, Users } from "lucide-react-native";

interface EmptyInboxProps {
  openConnectionsPanel: () => void | Promise<void>;
}

export default function EmptyInbox({
  openConnectionsPanel,
}: EmptyInboxProps) {
  return (
    <View className="h-full flex-1 items-center justify-center px-6">
      {/* ICON */}
      <View className="mb-6 h-24 w-24 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-900/30">
        <MessageCircle
          size={42}
          color="#4f46e5"
        />
      </View>

      {/* TITLE */}
      <Text className="text-center text-2xl font-bold text-gray-800 dark:text-white">
        No messages yet
      </Text>

      {/* DESCRIPTION */}
      <Text className="mt-3 max-w-sm text-center text-gray-500 dark:text-gray-400">
        Start a conversation with your connections.
        Once someone sends a message, your chats will
        appear here.
      </Text>

      {/* FIND PEOPLE */}
      <AppLink
        href="/main/discover"
        className="mt-8 flex-row items-center gap-2 rounded-lg bg-indigo-600 px-5 py-3"
      >
        <Users
          size={18}
          color="#ffffff"
        />

        <Text className="font-medium text-white">
          Find People
        </Text>
      </AppLink>
    </View>
  );
}