import { Text, View } from "react-native";

import type {
  ChallengeStatsSummary,
} from "@/utils/types/challenges";

type ChallengeStatsCardProps = {
  stats: ChallengeStatsSummary;
};

function formatNumber(value: number | null | undefined) {
  return Number(value ?? 0).toLocaleString("en-NG");
}

export default function ChallengeStatsCard({
  stats,
}: ChallengeStatsCardProps) {
  const items = [
    {
      label: "Challenges",
      value: formatNumber(stats.total_challenges),
    },
    {
      label: "Wins",
      value: formatNumber(stats.total_wins),
    },
    {
      label: "Losses",
      value: formatNumber(stats.total_losses),
    },
    {
      label: "Draws",
      value: formatNumber(stats.total_draws),
    },
  ];

  return (
    <View className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
      <Text className="text-lg font-semibold text-gray-900 dark:text-white">
        Challenge stats
      </Text>

      <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
        Your overall challenge performance.
      </Text>

      <View className="mt-5 flex-row flex-wrap justify-between gap-y-3">
        {items.map((item) => (
          <View
            key={item.label}
            className="w-[48%] rounded-xl bg-gray-50 p-4 dark:bg-gray-800/60"
          >
            <Text className="text-2xl font-bold text-gray-900 dark:text-white">
              {item.value}
            </Text>

            <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {item.label}
            </Text>
          </View>
        ))}
      </View>

      <View className="mt-4 flex-row flex-wrap justify-between gap-y-3">
        <View className="w-[48%] rounded-xl border border-gray-200 p-4 dark:border-gray-800">
          <Text className="text-sm font-semibold text-gray-900 dark:text-white">
            {formatNumber(stats.total_points)}
          </Text>

          <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Total points
          </Text>
        </View>

        <View className="w-[48%] rounded-xl border border-gray-200 p-4 dark:border-gray-800">
          <Text className="text-sm font-semibold text-gray-900 dark:text-white">
            {Number(stats.total_trbc_won ?? 0).toLocaleString("en-NG")}
          </Text>

          <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            TRBC won
          </Text>
        </View>
      </View>
    </View>
  );
}