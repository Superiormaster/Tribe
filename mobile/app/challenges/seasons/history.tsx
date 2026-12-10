import { Fragment, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import {
  ArrowLeft,
  CalendarDays,
  History,
  Trophy,
} from "lucide-react-native";

import { useNavigation } from "@/utils/useNavigation";
import ChallengeAd from "@/components/challenges/ChallengeAd";
import SeasonCard from "@/components/challenges/seasons/SeasonCard";

import { useChallengeSeasonHistory } from "@/hooks/challenges/useChallengeSeasonHistory";

export default function SeasonHistoryPage() {
  const { push, back } = useNavigation();

  const {
    seasons,
    loading,
    error,
    refetch,
  } = useChallengeSeasonHistory();

  const [retrying, setRetrying] = useState(false);

  const handleRetry = async () => {
    if (retrying) return;

    setRetrying(true);

    try {
      await refetch();
    } finally {
      setRetrying(false);
    }
  };

  return (
    <ScrollView
      className="flex-1 bg-gray-50 dark:bg-gray-900"
      contentContainerStyle={{ paddingBottom: 40 }}
      showsVerticalScrollIndicator={false}
    >
      <View className="mx-auto w-full max-w-6xl px-4 pt-6 sm:px-6 lg:px-8">
        {/* Navigation */}
        <View className="flex-row items-center justify-between">
          <Pressable
            onPress={back}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            className="h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800"
          >
            <ArrowLeft size={20} color="#6B7280" />
          </Pressable>

          <View className="flex-row items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 dark:border-indigo-500/20 dark:bg-indigo-500/10">
            <History size={16} color="#4F46E5" />
            <Text className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
              Season history
            </Text>
          </View>
        </View>

        {/* Hero */}
        <View className="relative mt-6 overflow-hidden rounded-3xl border border-gray-200 bg-white px-5 py-8 dark:border-gray-800 dark:bg-gray-900 sm:px-8 sm:py-10">
          <View className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-indigo-500/10" />

          <View className="relative max-w-2xl">
            <View className="flex-row items-center gap-2">
              <Trophy size={16} color="#4F46E5" />
              <Text className="text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
                Your competitions
              </Text>
            </View>

            <Text className="mt-4 text-3xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-5xl">
              Season History
            </Text>

            <Text className="mt-4 text-sm leading-6 text-gray-500 dark:text-white/45 sm:text-base">
              Revisit your completed competitions, review
              your season results and see the competitions
              you have participated in.
            </Text>
          </View>
        </View>

        {/* History list */}
        <View className="mt-8">
          {/* Section heading */}
          <View className="mb-5 flex-row items-end justify-between gap-3">
            <View>
              <Text className="text-xs font-semibold uppercase tracking-widest text-gray-400 dark:text-white/30">
                Your records
              </Text>

              <Text className="mt-1 text-xl font-semibold text-gray-900 dark:text-white">
                Past competitions
              </Text>
            </View>

            {!loading && !error && seasons.length > 0 && (
              <Text className="text-xs text-gray-400 dark:text-white/30">
                {seasons.length}{" "}
                {seasons.length === 1 ? "season" : "seasons"}
              </Text>
            )}
          </View>

          {/* Loading */}
          {loading && (
            <View className="gap-4">
              {[1, 2, 3].map((item) => (
                <View
                  key={item}
                  className="h-64 rounded-3xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-800"
                >
                  <View className="flex-1 items-center justify-center">
                    <ActivityIndicator
                      size="small"
                      color="#6366F1"
                    />
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Error */}
          {!loading && error && (
            <View className="items-center rounded-3xl border border-red-200 bg-red-50 p-6 dark:border-red-500/15 dark:bg-red-500/[0.05]">
              <Text className="text-center text-sm text-red-600 dark:text-red-300">
                {error}
              </Text>

              <Pressable
                onPress={handleRetry}
                disabled={retrying}
                className={`mt-4 flex-row items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 dark:border-gray-700 dark:bg-gray-800 ${
                  retrying ? "opacity-50" : ""
                }`}
              >
                {retrying && (
                  <ActivityIndicator size="small" color="#6366F1" />
                )}

                <Text className="text-sm font-medium text-gray-600 dark:text-white/70">
                  Try again
                </Text>
              </Pressable>
            </View>
          )}

          {/* Empty state */}
          {!loading && !error && seasons.length === 0 && (
            <View className="items-center rounded-3xl border border-gray-200 bg-white px-6 py-14 dark:border-gray-800 dark:bg-gray-900">
              <View className="h-14 w-14 items-center justify-center rounded-2xl border border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800">
                <History size={24} color="#9CA3AF" />
              </View>

              <Text className="mt-5 text-center text-lg font-semibold text-gray-900 dark:text-white">
                No season history yet
              </Text>

              <Text className="mt-2 max-w-sm text-center text-sm leading-6 text-gray-500 dark:text-white/40">
                Completed and cancelled seasons you have
                participated in will appear here.
              </Text>

              <Pressable
                onPress={() => push("/challenges/seasons")}
                className="mt-6 flex-row items-center gap-2 rounded-xl bg-indigo-600 px-4 py-3"
              >
                <CalendarDays size={16} color="#FFFFFF" />
                <Text className="text-sm font-semibold text-white">
                  Explore seasons
                </Text>
              </Pressable>
            </View>
          )}

          {/* Season cards with ads after every 3 seasons */}
          {!loading && !error && seasons.length > 0 && (
            <View className="gap-4">
              {seasons.map((season, index) => (
                <Fragment key={season.id}>
                  <SeasonCard
                    season={season}
                    onClick={() =>
                      push(`/challenges/seasons/${season.id}`)
                    }
                  />

                  {(index + 1) % 3 === 0 && (
                    <View className="w-full">
                      <ChallengeAd />
                    </View>
                  )}
                </Fragment>
              ))}
            </View>
          )}
        </View>

        {/* Footer */}
        <View className="mt-10 flex-row items-center justify-center gap-2">
          <History size={14} color="#9CA3AF" />
          <Text className="text-xs text-gray-400 dark:text-white/20">
            Your season history is available to you.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}