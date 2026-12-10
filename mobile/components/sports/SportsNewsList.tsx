// src/components/sports/SportsNewsList.tsx

import AppLink from "@/components/AppLink";

import {
  Image,
  Linking,
  Pressable,
  Text,
  View,
} from "react-native";

import {
  ArrowRight,
  Clock,
  Newspaper,
} from "lucide-react-native";

import type { SportsNews } from "@/utils/sports/types/sports";

interface SportsNewsListProps {
  news?: SportsNews[];
  title?: string;
  limit?: number;
  loading?: boolean;
  showViewAll?: boolean;
  viewAllHref?: string;
}

function formatDate(date?: string) {
  if (!date) return "";

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) {
    return date;
  }

  return value.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getTimeAgo(date?: string) {
  if (!date) return "";

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) {
    return "";
  }

  const difference = Date.now() - value.getTime();

  const minutes = Math.floor(
    difference / (1000 * 60)
  );

  if (minutes < 1) {
    return "Just now";
  }

  if (minutes < 60) {
    return `${minutes}m ago`;
  }

  const hours = Math.floor(minutes / 60);

  if (hours < 24) {
    return `${hours}h ago`;
  }

  const days = Math.floor(hours / 24);

  if (days < 7) {
    return `${days}d ago`;
  }

  return formatDate(date);
}

export default function SportsNewsList({
  news = [],
  title = "Sports News",
  limit = 6,
  loading = false,
  showViewAll = true,
  viewAllHref = "/sports/news",
}: SportsNewsListProps) {
  const visibleNews =
    limit > 0
      ? news.slice(0, limit)
      : news;

  return (
    <View className="w-full">
      {/* Header */}
      <View className="mb-4 flex-row items-center justify-between gap-3">
        <View className="flex-1">
          <View className="flex-row items-center gap-2">
            <View className="h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-950/30">
              <Newspaper size={16} color="#4F46E5" />
            </View>

            <Text className="text-lg font-bold text-gray-900 dark:text-white">
              {title}
            </Text>
          </View>

          <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Latest stories from the world of sports
          </Text>
        </View>

        {showViewAll && (
          <AppLink
            href={viewAllHref}
            className="flex-row items-center gap-1"
          >
            <Text className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
              View all
            </Text>

            <ArrowRight size={16} color="#4F46E5" />
          </AppLink>
        )}
      </View>

      {/* News Content */}
      {loading ? (
        <LoadingState />
      ) : visibleNews.length === 0 ? (
        <EmptyState />
      ) : (
        <View className="flex-row flex-wrap gap-4">
          {visibleNews.map((article) => (
            <View
              key={article.id}
              className="w-full"
            >
              <NewsCard article={article} />
            </View>
          ))}
        </View>
      )}

      {/* View All */}
      {showViewAll && (
        <AppLink
          href={viewAllHref}
          className="mt-4 flex-row items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900"
        >
          <Text className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
            View all sports news
          </Text>

          <ArrowRight size={16} color="#4F46E5" />
        </AppLink>
      )}
    </View>
  );
}

function NewsCard({
  article,
}: {
  article: SportsNews;
}) {
  const openArticle = async () => {
    const url = article.superiorNewsUrl;

    if (!url) return;

    try {
      await Linking.openURL(url);
    } catch (error) {
      console.error("Unable to open sports news article:", error);
    }
  };

  return (
    <Pressable
      onPress={openArticle}
      disabled={!article.superiorNewsUrl}
      className="overflow-hidden rounded-2xl border border-gray-200 bg-white active:opacity-80 dark:border-gray-800 dark:bg-gray-900"
    >
      {/* Image */}
      <View className="relative aspect-video overflow-hidden bg-gray-100 dark:bg-gray-800">
        {article.image ? (
          <Image
            source={{ uri: article.image }}
            accessibilityLabel={article.title}
            resizeMode="cover"
            className="h-full w-full"
          />
        ) : (
          <View className="h-full w-full items-center justify-center">
            <Newspaper
              size={40}
              color="#9CA3AF"
            />
          </View>
        )}

        {article.category && (
          <View className="absolute left-3 top-3 rounded-full bg-indigo-600 px-2.5 py-1">
            <Text className="text-[10px] font-bold uppercase tracking-wide text-white">
              {article.category}
            </Text>
          </View>
        )}
      </View>

      {/* Content */}
      <View className="p-4">
        <Text
          numberOfLines={2}
          className="text-base font-bold leading-6 text-gray-900 dark:text-white"
        >
          {article.title}
        </Text>

        {article.excerpt && (
          <Text
            numberOfLines={2}
            className="mt-2 text-sm leading-5 text-gray-500 dark:text-gray-400"
          >
            {article.excerpt}
          </Text>
        )}

        {/* Footer */}
        <View className="mt-4 flex-row items-center justify-between gap-3">
          <View className="min-w-0 flex-1 flex-row items-center gap-2">
            {article.publishedAt && (
              <View className="flex-row items-center gap-1">
                <Clock
                  size={14}
                  color="#6B7280"
                />

                <Text
                  numberOfLines={1}
                  className="text-xs text-gray-500 dark:text-gray-400"
                >
                  {getTimeAgo(article.publishedAt)}
                </Text>
              </View>
            )}
          </View>

          <ArrowRight
            size={16}
            color="#9CA3AF"
          />
        </View>
      </View>
    </Pressable>
  );
}

function LoadingState() {
  return (
    <View className="gap-4">
      {Array.from({ length: 6 }).map((_, index) => (
        <View
          key={index}
          className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
        >
          <View className="aspect-video bg-gray-200 dark:bg-gray-800" />

          <View className="gap-2 p-4">
            <View className="h-5 w-full rounded bg-gray-200 dark:bg-gray-800" />

            <View className="h-5 w-4/5 rounded bg-gray-200 dark:bg-gray-800" />

            <View className="mt-2 h-3 w-1/2 rounded bg-gray-200 dark:bg-gray-800" />
          </View>
        </View>
      ))}
    </View>
  );
}

function EmptyState() {
  return (
    <View className="items-center rounded-2xl border border-gray-200 bg-white px-6 py-12 dark:border-gray-800 dark:bg-gray-900">
      <Newspaper
        size={40}
        color="#9CA3AF"
      />

      <Text className="mt-3 font-semibold text-gray-900 dark:text-gray-100">
        No sports news yet
      </Text>

      <Text className="mt-1 text-center text-sm text-gray-500 dark:text-gray-400">
        The latest sports stories will appear here.
      </Text>
    </View>
  );
}