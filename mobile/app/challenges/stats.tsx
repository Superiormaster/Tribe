import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { useChallengeStats } from "@/hooks/challenges/useChallengeStats";

import ChallengeStatsCard from "@/components/challenges/stats/ChallengeStatsCard";
import WinRateCard from "@/components/challenges/stats/WinRateCard";
import PredictionAccuracy from "@/components/challenges/stats/PredictionAccuracy";
import StreakCard from "@/components/challenges/stats/StreakCard";
import GameStatsSection from "@/components/challenges/stats/GameStatsSection";
import ReputationCard from "@/components/challenges/stats/ReputationCard";

function LoadingSkeleton() {
  return (
    <View className="flex-1 bg-gray-50 px-4 py-8 dark:bg-gray-900">
      <View className="w-full max-w-6xl self-center">
        <View className="mb-8 h-8 w-48 rounded-lg bg-gray-200 dark:bg-gray-800" />

        <View className="mb-8 h-4 w-80 max-w-full rounded bg-gray-200 dark:bg-gray-800" />

        <View className="gap-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <View
              key={index}
              className="h-32 rounded-2xl bg-white dark:bg-gray-800"
            />
          ))}
        </View>

        <View className="mt-6 gap-6">
          <View className="h-56 rounded-2xl bg-white dark:bg-gray-800" />
          <View className="h-56 rounded-2xl bg-white dark:bg-gray-800" />
        </View>
      </View>
    </View>
  );
}

function StatRow({
  label,
  value,
  valueClassName = "text-gray-900 dark:text-white",
}: {
  label: string;
  value: string | number;
  valueClassName?: string;
}) {
  return (
    <View className="flex-row items-center justify-between gap-3">
      <Text className="flex-1 text-sm text-gray-500 dark:text-gray-400">
        {label}
      </Text>

      <Text
        className={`shrink-0 font-semibold ${valueClassName}`}
      >
        {value}
      </Text>
    </View>
  );
}

export default function ChallengeStatsPage() {
  const {
    stats,
    gameStats,
    reputationPoints,
    loading,
    error,
    refetch,
  } = useChallengeStats();

  if (loading) {
    return <LoadingSkeleton />;
  }

  if (error || !stats) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50 px-4 py-8 dark:bg-gray-900">
        <View className="w-full max-w-2xl rounded-2xl border border-red-200 bg-white p-6 shadow-sm dark:border-red-900/50 dark:bg-gray-900">
          <Text className="mb-3 text-center text-3xl">
            ⚠️
          </Text>

          <Text className="text-center text-lg font-semibold text-gray-900 dark:text-white">
            Unable to load your challenge stats
          </Text>

          <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
            {error ||
              "Your statistics could not be loaded right now."}
          </Text>

          <Pressable
            onPress={() => void refetch()}
            className="mt-5 self-center rounded-xl bg-indigo-600 px-5 py-2.5"
          >
            <Text className="text-sm font-medium text-white">
              Try again
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-gray-50 dark:bg-gray-900"
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingTop: 32,
        paddingBottom: 48,
      }}
      showsVerticalScrollIndicator={false}
    >
      <View className="w-full max-w-6xl self-center">
        {/* Header */}
        <View className="mb-8">
          <View className="gap-4">
            <View>
              <Text className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                Challenge Stats
              </Text>

              <Text className="mt-2 text-sm leading-6 text-gray-500 dark:text-gray-400">
                Track your challenge performance, wins, points,
                streaks and prediction accuracy.
              </Text>
            </View>

            <Pressable
              onPress={() => void refetch()}
              className="self-start rounded-xl border border-gray-200 bg-white px-4 py-2.5 dark:border-gray-800 dark:bg-gray-900"
            >
              <Text className="text-sm font-medium text-gray-700 dark:text-gray-200">
                Refresh
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Main statistics */}
        <View className="gap-4">
          <ChallengeStatsCard stats={stats} />

          <WinRateCard stats={stats} />

          <PredictionAccuracy stats={stats} />

          <StreakCard stats={stats} />
        </View>

        {/* Game-specific statistics */}
        <View className="mt-8">
          <View className="mb-5">
            <Text className="text-xl font-bold text-gray-900 dark:text-white">
              Statistics by game
            </Text>

            <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              See how you perform in each challenge category.
            </Text>
          </View>

          <View className="gap-6">
            <GameStatsSection
              title="Football"
              stats={gameStats.football}
            />

            <GameStatsSection
              title="Quiz"
              stats={gameStats.quiz}
            />

            <GameStatsSection
              title="Head-to-Head"
              stats={gameStats.head_to_head}
            />
          </View>
        </View>

        {/* Detailed sections */}
        <View className="mt-6 gap-6">
          <ReputationCard
            reputationPoints={reputationPoints}
            totalChallenges={stats.total_challenges}
            wins={stats.total_wins}
          />

          {/* Challenge overview */}
          <View className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <Text className="text-lg font-semibold text-gray-900 dark:text-white">
              Challenge Overview
            </Text>

            <View className="mt-5 gap-4">
              <StatRow
                label="Challenges completed"
                value={stats.completed_challenges}
              />

              <StatRow
                label="Wins"
                value={stats.total_wins}
              />

              <StatRow
                label="Losses"
                value={stats.total_losses}
              />

              <StatRow
                label="Draws"
                value={stats.total_draws}
              />

              <View className="border-t border-gray-100 pt-4 dark:border-gray-800">
                <StatRow
                  label="Total game points"
                  value={Number(
                    stats.total_points
                  ).toLocaleString()}
                  valueClassName="text-indigo-600 dark:text-indigo-400 font-bold"
                />
              </View>
            </View>
          </View>
        </View>

        {/* TRBC and activity */}
        <View className="mt-6 gap-6">
          {/* TRBC activity */}
          <View className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <Text className="text-lg font-semibold text-gray-900 dark:text-white">
              TRBC Activity
            </Text>

            <View className="mt-5 gap-4">
              <StatRow
                label="TRBC won"
                value={`${stats.total_trbc_won} TRBC`}
              />

              <StatRow
                label="TRBC spent"
                value={`${stats.total_trbc_spent} TRBC`}
              />
            </View>
          </View>

          {/* Recent activity */}
          <View className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <Text className="text-lg font-semibold text-gray-900 dark:text-white">
              Recent Activity
            </Text>

            <View className="mt-5">
              {stats.last_challenge ? (
                <View>
                  <Text className="text-sm text-gray-500 dark:text-gray-400">
                    Last challenge
                  </Text>

                  <Text className="mt-1 font-medium text-gray-900 dark:text-white">
                    {new Date(
                      stats.last_challenge
                    ).toLocaleString()}
                  </Text>
                </View>
              ) : (
                <Text className="text-sm text-gray-500 dark:text-gray-400">
                  You have not completed a challenge yet.
                </Text>
              )}
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}