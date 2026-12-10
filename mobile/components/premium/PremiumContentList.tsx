import React from "react";
import { Pressable, Text, View } from "react-native";

import PostCard from "@/components/PostCard";
import ReelCard from "@/components/ReelCard";

import type { PostCardData } from "@/components/PostCard";
import type { PremiumContentItem } from "@/lib/premium/types";

interface PremiumContentListProps {
  posts?: PremiumContentItem[] | null;
  loading?: boolean;
  error?: string | null;
  emptyMessage?: string;
  onPostPress?: (post: PostCardData) => void;
  onRemove?: (item: PremiumContentItem) => void;
  removingItemId?: number | null;
}

function LoadingContent() {
  return (
    <View className="gap-4">
      {[0, 1, 2].map((item) => (
        <View
          key={item}
          className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
        >
          <View className="h-48 bg-gray-200 dark:bg-gray-800" />

          <View className="gap-3 p-4">
            <View className="h-4 w-32 rounded bg-gray-200 dark:bg-gray-800" />
            <View className="h-4 w-full rounded bg-gray-200 dark:bg-gray-800" />
            <View className="h-4 w-3/4 rounded bg-gray-200 dark:bg-gray-800" />
          </View>
        </View>
      ))}
    </View>
  );
}

export default function PremiumContentList({
  posts,
  loading = false,
  error = null,
  emptyMessage = "No premium content available yet.",
  onPostPress,
  onRemove,
  removingItemId = null,
}: PremiumContentListProps) {
  if (loading) {
    return <LoadingContent />;
  }

  if (error) {
    return (
      <View className="rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-950/30">
        <Text className="text-sm leading-5 text-red-700 dark:text-red-400">
          {error}
        </Text>
      </View>
    );
  }

  const safeItems = Array.isArray(posts) ? posts : [];

  if (safeItems.length === 0) {
    return (
      <View className="rounded-2xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
        <Text className="text-center text-sm text-gray-500 dark:text-gray-400">
          {emptyMessage}
        </Text>
      </View>
    );
  }

  return (
    <View className="gap-6">
      {safeItems.map((item) => {
        const post = item?.post;

        if (!post) {
          return null;
        }

        const isReel = post.content_type === "short_video";
        const isRemoving = removingItemId === item.id;

        const handlePress = () => {
          onPostPress?.(post);
        };

        return (
          <View key={item.id} className="relative w-full">
            {onRemove && (
              <View className="mb-2 flex-row justify-end">
                <Pressable
                  onPress={() => onRemove(item)}
                  disabled={isRemoving}
                  accessibilityRole="button"
                  accessibilityLabel={
                    isRemoving
                      ? "Removing premium content"
                      : "Remove from premium"
                  }
                  className={`rounded-lg border border-red-200 bg-white px-3 py-2 dark:border-red-900/60 dark:bg-gray-900 ${
                    isRemoving ? "opacity-50" : "active:bg-red-50"
                  }`}
                >
                  <Text className="text-xs font-medium text-red-600 dark:text-red-400">
                    {isRemoving
                      ? "Removing..."
                      : "Remove from premium"}
                  </Text>
                </Pressable>
              </View>
            )}

            <Pressable
              onPress={onPostPress ? handlePress : undefined}
              disabled={!onPostPress}
              className="w-full overflow-hidden rounded-2xl"
            >
              {isReel ? (
                <ReelCard
                  post={post}
                  hideCommunityName
                  hideStarButton
                  canEdit={false}
                  canDelete={false}
                  canRepost={false}
                />
              ) : (
                <PostCard
                  post={post}
                  hideCommunityName
                  hideStarButton
                  canEdit={false}
                  showPinnedLabel={false}
                  canDelete={false}
                  canRepost={false}
                />
              )}
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}