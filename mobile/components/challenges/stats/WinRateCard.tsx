import { Text, View } from "react-native";

import type {
  ChallengeStatsSummary,
} from "@/utils/types/challenges";

type WinRateCardProps = {
  stats: ChallengeStatsSummary;
};

export default function WinRateCard({ stats }: WinRateCardProps) {
  const winRate = Math.max(0, Math.min(100, Number(stats.win_rate) || 0));

  return (
    <View className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
      <View className="flex-row items-start justify-between gap-4">
        <View className="flex-1">
          <Text className="text-lg font-semibold text-gray-900 dark:text-white">
            Win rate
          </Text>

          <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Percentage of completed challenges won.
          </Text>
        </View>

        <View>
          <Text className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
            {winRate.toFixed(1)}%
          </Text>
        </View>
      </View>

      <View className="mt-5 h-3 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
        <View
          className="h-full rounded-full bg-indigo-600"
          style={{ width: `${winRate}%` }}
        />
      </View>

      <View className="mt-3 flex-row items-center justify-between">
        <Text className="text-xs text-gray-500 dark:text-gray-400">
          {stats.total_wins} wins
        </Text>

        <Text className="text-xs text-gray-500 dark:text-gray-400">
          {stats.total_challenges} challenges
        </Text>
      </View>
    </View>
  );
}