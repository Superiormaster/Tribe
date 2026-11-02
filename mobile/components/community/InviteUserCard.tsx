import React from "react";
import { Image, Pressable, Text, View } from "react-native";

import AppLink from "@/components/AppLink";

type Props = {
  user: any;
  onInvite: (id: number) => void;
};

export default function InviteUserCard({
  user,
  onInvite,
}: Props) {
  return (
    <View className="flex-row items-center justify-between gap-3 border-b border-gray-200 p-3 dark:border-gray-800">
      {/* LEFT */}
      <View className="min-w-0 flex-1 flex-row items-center gap-3">
        <AppLink
          href={`/main/profile/${user.username}`}
          prefetch={false}
          className="shrink-0"
        >
          {user.avatar ? (
            <Image
              source={{ uri: user.avatar }}
              className="h-12 w-12 rounded-full border border-gray-300 dark:border-gray-700"
            />
          ) : (
            <View className="h-12 w-12 items-center justify-center rounded-full bg-gray-400">
              <Text className="font-bold text-white">
                {user.username.slice(0, 2).toUpperCase()}
              </Text>
            </View>
          )}
        </AppLink>

        <View className="min-w-0 flex-1">
          <AppLink
            href={`/main/profile/${user.username}`}
            prefetch={false}
            className="shrink"
          >
            <Text
              numberOfLines={1}
              className="text-sm font-semibold text-gray-900 dark:text-gray-100"
            >
              {user.username}
            </Text>
          </AppLink>
        </View>
      </View>

      {/* RIGHT */}
      <Pressable
        disabled={user.invited}
        onPress={() => onInvite(user.id)}
        className={`rounded-xl px-4 py-2 ${
          user.invited ? "bg-green-500" : "bg-indigo-600"
        }`}
      >
        <Text className="whitespace-nowrap text-sm font-medium text-white">
          {user.invited ? "Invited ✓" : "Invite"}
        </Text>
      </Pressable>
    </View>
  );
}