import {
  ScrollView,
  Text,
  View,
  Pressable,
} from "react-native";

import {
  Newspaper,
  RefreshCw,
} from "lucide-react-native";

import SportsHeader from "@/components/sports/SportsHeader";
import SportsAd from "@/components/sports/SportsAd";

import SportsNewsList from "@/components/sports/SportsNewsList";
import JoinTribeCTA from "@/components/sports/JoinTribeCTA";

import { useSportsNews } from "@/hooks/sports/useSportsNews";

export default function SportsNewsScreen() {
  const {
    news,
    loading: newsLoading,
    error: newsError,
    refetch: refetchNews,
  } = useSportsNews();

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Sports News"
        subtitle="The latest sports stories, updates and headlines"
      />

      <ScrollView
        className="flex-1"
        contentContainerClassName="px-4 pt-5 pb-28"
        showsVerticalScrollIndicator={false}
      >
        {/* Page Heading */}
        <View className="mb-6 flex-row items-center">
          <View className="mr-3 h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950">
            <Newspaper size={20} color="#4F46E5" />
          </View>

          <View className="min-w-0 flex-1">
            <Text className="text-xl font-extrabold text-gray-900 dark:text-white">
              Latest Sports News
            </Text>

            <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Stay updated with the latest sports stories and developments.
            </Text>
          </View>
        </View>

        {/* News Error */}
        {!!newsError && (
          <View className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 dark:border-amber-900 dark:bg-amber-950">
            <Text className="text-sm text-amber-700 dark:text-amber-300">
              {newsError}
            </Text>

            <Pressable
              onPress={() => refetchNews()}
              className="mt-3 flex-row items-center self-start rounded-lg bg-amber-100 px-3 py-2 dark:bg-amber-900"
            >
              <RefreshCw size={14} color="#B45309" />

              <Text className="ml-2 text-xs font-bold text-amber-800 dark:text-amber-200">
                Try again
              </Text>
            </Pressable>
          </View>
        )}

        {/* Top Ad */}
        <View className="mb-6">
          <SportsAd />
        </View>

        {/* Latest News */}
        <View>
          <View className="mb-4 flex-row items-center">
            <View className="mr-2 h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950">
              <Newspaper size={16} color="#4F46E5" />
            </View>

            <Text className="text-base font-extrabold text-gray-900 dark:text-white">
              Latest Stories
            </Text>
          </View>

          <SportsNewsList
            news={news}
            loading={newsLoading}
            limit={0}
            showViewAll={false}
          />
        </View>

        {/* Middle Ad */}
        <View className="my-8">
          <SportsAd />
        </View>

        {/* Tribe CTA */}
        <View>
          <JoinTribeCTA />
        </View>

        {/* Side Ad - displayed below CTA on mobile */}
        <View className="my-8">
          <SportsAd />
        </View>

        {/* Bottom CTA */}
        <View className="mt-2">
          <JoinTribeCTA />
        </View>
      </ScrollView>
    </View>
  );
}