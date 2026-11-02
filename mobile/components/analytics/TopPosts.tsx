import React from "react";
import { Image, Pressable, Text, View } from "react-native";
import {
  Eye,
  Heart,
  MessageCircle,
  Repeat2,
  Bookmark,
  ChevronRight,
  TrendingUp,
  Image as ImageIcon,
} from "lucide-react-native";

interface TopPost {
  id: string;
  title: string;
  thumbnail?: string | null;
  impressions: number;
  likes: number;
  comments: number;
  reposts: number;
  bookmarks: number;
  engagementRate: number;
}

interface TopPostsProps {
  posts: TopPost[];
  onView?: (post: TopPost) => void;
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

export default function TopPosts({
  posts,
  onView,
}: TopPostsProps) {
  return (
    <View className="rounded-3xl border border-indigo-300 bg-gray-200 p-6 dark:border-white/10 dark:bg-gray-900/70">
      {/* Header */}
      <View className="mb-6 flex-row items-center justify-between">
        <View className="flex-1">
          <Text className="text-xl font-bold text-gray-900 dark:text-white">
            Top Posts
          </Text>

          <Text className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            Your best performing content.
          </Text>
        </View>

        <TrendingUp size={22} color="#6366f1" />
      </View>

      {/* Posts */}
      <View className="gap-4">
        {posts.map((post) => {
          const hasThumbnail =
            typeof post.thumbnail === "string" &&
            post.thumbnail.trim().length > 0;

          return (
            <Pressable
              key={post.id}
              onPress={() => onView?.(post)}
              className="w-full rounded-2xl border border-gray-700/15 bg-gray-300 p-4 dark:border-white/10 dark:bg-white/[0.03]"
            >
              <View className="flex-row gap-4">
                {/* Thumbnail */}
                <View className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-gray-400 dark:bg-gray-800">
                  {hasThumbnail ? (
                    <Image
                      source={{
                        uri: post.thumbnail as string,
                      }}
                      accessibilityLabel={post.title}
                      resizeMode="cover"
                      className="h-full w-full"
                    />
                  ) : (
                    <View className="h-full w-full items-center justify-center">
                      <ImageIcon
                        size={24}
                        color="#9ca3af"
                      />
                    </View>
                  )}
                </View>

                {/* Content */}
                <View className="min-w-0 flex-1">
                  <Text
                    numberOfLines={2}
                    className="font-semibold text-gray-900 dark:text-white"
                  >
                    {post.title}
                  </Text>

                  <View className="mt-4 flex-row flex-wrap gap-x-4 gap-y-2">
                    <View className="flex-row items-center gap-1">
                      <Eye size={14} color="#9ca3af" />

                      <Text className="text-xs text-gray-600 dark:text-gray-400">
                        {formatNumber(post.impressions)}
                      </Text>
                    </View>

                    <View className="flex-row items-center gap-1">
                      <Heart size={14} color="#9ca3af" />

                      <Text className="text-xs text-gray-600 dark:text-gray-400">
                        {formatNumber(post.likes)}
                      </Text>
                    </View>

                    <View className="flex-row items-center gap-1">
                      <MessageCircle
                        size={14}
                        color="#9ca3af"
                      />

                      <Text className="text-xs text-gray-600 dark:text-gray-400">
                        {formatNumber(post.comments)}
                      </Text>
                    </View>

                    <View className="flex-row items-center gap-1">
                      <Repeat2 size={14} color="#9ca3af" />

                      <Text className="text-xs text-gray-600 dark:text-gray-400">
                        {formatNumber(post.reposts)}
                      </Text>
                    </View>

                    <View className="flex-row items-center gap-1">
                      <Bookmark
                        size={14}
                        color="#9ca3af"
                      />

                      <Text className="text-xs text-gray-600 dark:text-gray-400">
                        {formatNumber(post.bookmarks)}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Engagement / Arrow */}
                <View className="items-end justify-between">
                  <View className="rounded-full bg-indigo-500/10 px-3 py-1">
                    <Text className="text-xs font-semibold text-indigo-500">
                      {post.engagementRate.toFixed(1)}%
                    </Text>
                  </View>

                  <ChevronRight
                    size={18}
                    color="#9ca3af"
                  />
                </View>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}