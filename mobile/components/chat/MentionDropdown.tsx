import React from "react";
import {
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

type MentionMember = {
  id: number;
  username: string;
  avatar?: string | null;
};

type Props = {
  members: MentionMember[];
  loading: boolean;
  hasNext: boolean;
  onSelect: (member: MentionMember) => void;
  onLoadMore: () => void;
  mentionAll?: boolean;
};

export default function MentionDropdown({
  members,
  loading,
  hasNext,
  onSelect,
  onLoadMore,
  mentionAll,
}: Props) {
  return (
    <View className="w-full overflow-hidden rounded-xl border border-gray-200 bg-white shadow-2xl dark:border-gray-700 dark:bg-[#202c33]">
      <ScrollView
        className="max-h-56"
        nestedScrollEnabled
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* @everyone */}
        {mentionAll && (
          <Pressable
            onPress={() =>
              onSelect({
                id: -1,
                username: "all",
              })
            }
            className="w-full flex-row items-center gap-3 px-4 py-3 active:bg-gray-100 dark:active:bg-[#2a3942]"
          >
            <View className="h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-600">
              <Text className="font-bold text-white">
                @
              </Text>
            </View>

            <View className="min-w-0 flex-1">
              <Text className="font-medium text-gray-900 dark:text-white">
                Everyone
              </Text>

              <Text className="text-xs text-gray-500 dark:text-gray-400">
                Mention all community members
              </Text>
            </View>
          </Pressable>
        )}

        {/* Members */}
        {!mentionAll &&
          members.map((member) => (
            <Pressable
              key={member.id}
              onPress={() => onSelect(member)}
              className="w-full flex-row items-center gap-3 px-4 py-3 active:bg-gray-100 dark:active:bg-[#2a3942]"
            >
              {member.avatar ? (
                <Image
                  source={{
                    uri: member.avatar,
                  }}
                  className="h-9 w-9 shrink-0 rounded-full"
                  resizeMode="cover"
                />
              ) : (
                <View className="h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-500">
                  <Text className="font-medium text-white">
                    {member.username[0]?.toUpperCase()}
                  </Text>
                </View>
              )}

              <Text
                numberOfLines={1}
                className="flex-1 text-sm text-gray-900 dark:text-white"
              >
                @{member.username}
              </Text>
            </Pressable>
          ))}

        {/* Loading */}
        {loading && (
          <View className="px-4 py-3">
            <Text className="text-sm text-gray-500 dark:text-gray-400">
              Searching members...
            </Text>
          </View>
        )}

        {/* Load more */}
        {!loading &&
          hasNext &&
          !mentionAll && (
            <Pressable
              onPress={onLoadMore}
              className="w-full items-center py-3 active:bg-gray-100 dark:active:bg-[#2a3942]"
            >
              <Text className="text-sm text-indigo-500">
                Load more
              </Text>
            </Pressable>
          )}

        {/* Empty */}
        {!loading &&
          !mentionAll &&
          members.length === 0 && (
            <View className="px-4 py-4">
              <Text className="text-sm text-gray-500 dark:text-gray-400">
                No members found
              </Text>
            </View>
          )}
      </ScrollView>
    </View>
  );
}