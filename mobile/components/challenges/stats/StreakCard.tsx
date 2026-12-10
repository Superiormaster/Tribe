import { Text, View } from "react-native";

import type {
  ChallengeStatsSummary,
} from "@/utils/types/challenges";

type StreakCardProps = {
  stats: ChallengeStatsSummary;
};

export default function StreakCard({ stats }: StreakCardProps) {
  return (
    <View className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
      <Text className="text-lg font-semibold text-gray-900 dark:text-white">
        Challenge streak
      </Text>

      <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
        Your current and best winning streaks.
      </Text>

      <View className="mt-5 flex-row justify-between gap-3">
        <View className="flex-1 rounded-xl bg-indigo-50 p-4 dark:bg-indigo-950/30">
          <Text className="text-3xl font-bold text-indigo-600 dark:text-indigo-400">
            {stats.current_streak}
          </Text>

          <Text className="mt-1 text-xs font-medium text-indigo-600/80 dark:text-indigo-400/80">
            Current streak
          </Text>
        </View>

        <View className="flex-1 rounded-xl bg-gray-50 p-4 dark:bg-gray-800/60">
          <Text className="text-3xl font-bold text-gray-900 dark:text-white">
            {stats.best_streak}
          </Text>

          <Text className="mt-1 text-xs font-medium text-gray-500 dark:text-gray-400">
            Best streak
          </Text>
        </View>
      </View>

      {stats.last_challenge && (
        <Text className="mt-4 text-xs text-gray-500 dark:text-gray-400">
          Last challenge:{" "}
          {new Date(stats.last_challenge).toLocaleDateString("en-NG", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })}
        </Text>
      )}
    </View>
  );
}