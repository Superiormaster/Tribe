import { useState } from "react";

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { ArrowLeft } from "lucide-react-native";

import AppLink from "@/components/AppLink";
import ChallengeAd from "@/components/challenges/ChallengeAd";

import { useLeaderboard } from "@/hooks/challenges/useLeaderboard";

import SeasonSelector from "@/components/challenges/leaderboard/SeasonSelector";
import Leaderboard from "@/components/challenges/leaderboard/Leaderboard";
import UserRankCard from "@/components/challenges/leaderboard/UserRankCard";

function getSeasonStatusStyle(status: string) {
  switch (status) {
    case "live":
      return {
        backgroundColor: "#14532d",
        color: "#86efac",
      };

    case "open":
      return {
        backgroundColor: "#1e3a8a",
        color: "#93c5fd",
      };

    case "completed":
      return {
        backgroundColor: "#374151",
        color: "#d1d5db",
      };

    default:
      return {
        backgroundColor: "#374151",
        color: "#9ca3af",
      };
  }
}

function LoadingState({ message }: { message: string }) {
  return (
    <View className="items-center rounded-2xl border border-gray-200 bg-white p-10 dark:border-gray-800 dark:bg-gray-900">
      <ActivityIndicator
        size="large"
        color="#6366f1"
      />

      <Text className="mt-4 text-center text-sm text-gray-500 dark:text-gray-400">
        {message}
      </Text>
    </View>
  );
}

export default function ChallengeLeaderboardPage() {
  const [seasonId, setSeasonId] = useState<number | null>(
    null
  );

  const {
    seasons,
    leaderboard,
    selectedSeason,
    seasonsLoading,
    leaderboardLoading,
    error,
    refetch,
  } = useLeaderboard({
    seasonId,
  });

  const selected = seasonId !== null;

  const statusStyle = selectedSeason
    ? getSeasonStatusStyle(selectedSeason.status)
    : null;

  return (
    <ScrollView
      className="flex-1 bg-gray-50 dark:bg-gray-900"
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingTop: 24,
        paddingBottom: 40,
      }}
      showsVerticalScrollIndicator={false}
    >
      <View className="w-full max-w-6xl self-center">
        {/* Page navigation */}
        <View className="mb-6">
          <AppLink
            href="/challenges"
            className="mb-4 flex-row items-center gap-2"
          >
            <ArrowLeft
              size={20}
              color="#6B7280"
              strokeWidth={2}
            />

            <Text className="text-sm font-medium text-gray-500 dark:text-gray-400">
              Challenges
            </Text>
          </AppLink>

          <View className="gap-4">
            <View>
              <View className="mb-2 flex-row items-center gap-3">
                <Text className="text-3xl">🏆</Text>

                <Text className="flex-1 text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                  Season Leaderboard
                </Text>
              </View>

              <Text className="text-sm leading-6 text-gray-600 dark:text-gray-400">
                Explore Tribe championship seasons and see
                how players compete for the top positions.
              </Text>
            </View>

            <AppLink
              href="/challenges/stats"
              className="self-start rounded-xl border border-gray-200 bg-white px-4 py-2.5 dark:border-gray-800 dark:bg-gray-900"
            >
              <Text className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                My Stats
              </Text>
            </AppLink>
          </View>
        </View>

        {/* Advertisement */}
        <View className="mb-6">
          <ChallengeAd />
        </View>

        {/* Error state */}
        {!!error && (
          <View className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-950/30">
            <Text className="font-semibold text-red-700 dark:text-red-400">
              Unable to load leaderboard
            </Text>

            <Text className="mt-1 text-sm text-red-600 dark:text-red-500">
              {error}
            </Text>

            <Pressable
              onPress={() => void refetch()}
              className="mt-4 self-start rounded-xl bg-red-600 px-4 py-2.5"
            >
              <Text className="text-sm font-semibold text-white">
                Try Again
              </Text>
            </Pressable>
          </View>
        )}

        {/* Season selection screen */}
        {!selected && !error && (
          <View>
            <View className="mb-5">
              <Text className="text-lg font-bold text-gray-900 dark:text-white">
                Choose a Season
              </Text>

              <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Select a season to view its leaderboard and
                player rankings.
              </Text>
            </View>

            {seasonsLoading ? (
              <LoadingState message="Loading available seasons..." />
            ) : (
              <SeasonSelector
                seasons={seasons}
                onSelect={setSeasonId}
              />
            )}
          </View>
        )}

        {/* Selected season leaderboard */}
        {selected && !error && (
          <View>
            {/* Back button */}
            <Pressable
              onPress={() => setSeasonId(null)}
              className="mb-5 flex-row items-center gap-2 self-start rounded-lg py-1"
            >
              <ArrowLeft
                size={20}
                color="#6B7280"
                strokeWidth={2}
              />

              <Text className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
                All Seasons
              </Text>
            </Pressable>

            {/* Season heading */}
            {selectedSeason && statusStyle && (
              <View className="mb-6 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                <View className="gap-4">
                  <View>
                    <Text className="mb-2 text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                      Championship Season
                    </Text>

                    <Text className="text-xl font-bold text-gray-900 dark:text-white">
                      {selectedSeason.name}
                    </Text>

                    <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      Season #{selectedSeason.id}
                    </Text>
                  </View>

                  <View
                    className="self-start rounded-full px-3 py-1.5"
                    style={{
                      backgroundColor: statusStyle.backgroundColor,
                    }}
                  >
                    <Text
                      className="text-xs font-semibold capitalize"
                      style={{
                        color: statusStyle.color,
                      }}
                    >
                      {selectedSeason.status}
                    </Text>
                  </View>
                </View>
              </View>
            )}

            {/* Loading leaderboard */}
            {leaderboardLoading && (
              <LoadingState message="Loading season rankings..." />
            )}

            {/* Loaded leaderboard */}
            {!leaderboardLoading && leaderboard && (
              <View>
                {/* Current user's ranking */}
                {leaderboard.current_user && (
                  <View className="mb-6">
                    <UserRankCard
                      rank={leaderboard.current_user}
                    />
                  </View>
                )}

                {/* Leaderboard entries */}
                <View className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
                  <View className="border-b border-gray-200 px-5 py-4 dark:border-gray-800">
                    <Text className="font-semibold text-gray-900 dark:text-white">
                      Season Rankings
                    </Text>

                    <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      Players are ranked according to their
                      season performance.
                    </Text>
                  </View>

                  <Leaderboard data={leaderboard} />
                </View>
              </View>
            )}
          </View>
        )}
      </View>
    </ScrollView>
  );
}