// src/components/sports/SportsNewsCard.tsx

import {
  Image,
  Linking,
  Pressable,
  Text,
  View,
} from "react-native";

import AppLink from "@/components/AppLink";

import {
  ArrowRight,
  Clock,
  Newspaper,
} from "lucide-react-native";

import type { SportsNews } from "@/utils/sports/types/sports";

interface SportsNewsCardProps {
  article: SportsNews;
  featured?: boolean;
  className?: string;
}

function formatTimeAgo(date?: string) {
  if (!date) return "";

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) {
    return date;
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

  return value.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function SportsNewsCard({
  article,
  featured = false,
  className = "",
}: SportsNewsCardProps) {
  const handlePress = async () => {
    const url = article.superiorNewsUrl;

    if (!url) return;

    try {
      await Linking.openURL(url);
    } catch (error: unknown) {
      console.error("Failed to open news article:", error);
    }
  };

  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="link"
      accessibilityLabel={`Read article: ${article.title}`}
      className={`overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900 ${
        featured ? "sm:flex-row" : ""
      } ${className}`}
    >
      {/* Image */}
      <View
        className={`relative overflow-hidden bg-gray-100 dark:bg-gray-800 ${
          featured
            ? "aspect-[16/10] w-full sm:w-2/5"
            : "aspect-[16/9] w-full"
        }`}
      >
        {article.image ? (
          <Image
            source={{ uri: article.image }}
            accessibilityLabel={article.title}
            resizeMode="cover"
            className="h-full w-full"
          />
        ) : (
          <View className="min-h-[180px] w-full flex-1 items-center justify-center">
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
      <View
        className={`flex-1 p-4 ${
          featured ? "sm:p-6" : ""
        }`}
      >
        <View className="flex-1">
          <Text
            className={`font-bold leading-6 text-gray-900 dark:text-white ${
              featured
                ? "text-lg sm:text-xl"
                : "text-base"
            }`}
            numberOfLines={featured ? 3 : 2}
          >
            {article.title}
          </Text>

          {article.excerpt ? (
            <Text
              className="mt-2 text-sm leading-5 text-gray-500 dark:text-gray-400"
              numberOfLines={featured ? 3 : 2}
            >
              {article.excerpt}
            </Text>
          ) : null}
        </View>

        {/* Footer */}
        <View className="mt-5 flex-row items-center justify-between gap-3">
          <View className="min-w-0 flex-row items-center gap-2">
            {article.publishedAt ? (
              <View className="flex-row items-center gap-1">
                <Clock
                  size={14}
                  color="#9CA3AF"
                />

                <Text className="text-xs text-gray-500 dark:text-gray-400">
                  {formatTimeAgo(article.publishedAt)}
                </Text>
              </View>
            ) : null}
          </View>

          <View className="flex-row items-center gap-1">
            <Text className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
              Read
            </Text>

            <ArrowRight
              size={14}
              color="#4F46E5"
            />
          </View>
        </View>
      </View>
    </Pressable>
  );
}