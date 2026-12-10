import { Text, View } from "react-native";

import type {
  ChallengeStatsSummary,
} from "@/utils/types/challenges";

type GameStatsSectionProps = {
  title: string;
  stats?: ChallengeStatsSummary;
};

function formatNumber(value: number | null | undefined) {
  return Number(value ?? 0).toLocaleString("en-NG");
}

export default function GameStatsSection({
  title,
  stats,
}: GameStatsSectionProps) {
  const data = stats;

  return (
    <View className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <View className="mb-5 flex-row items-center justify-between">
        <Text className="flex-1 text-lg font-semibold text-gray-900 dark:text-white">
          {title}
        </Text>

        <View className="rounded-full bg-indigo-50 px-3 py-1 dark:bg-indigo-950/40">
          <Text className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
            Game stats
          </Text>
        </View>
      </View>

      {!data || data.total_challenges === 0 ? (
        <Text className="text-sm text-gray-500 dark:text-gray-400">
          No completed challenges recorded yet.
        </Text>
      ) : (
        <>
          <View className="flex-row flex-wrap justify-between gap-y-3">
            {[
              {
                label: "Challenges",
                value: data.total_challenges,
              },
              {
                label: "Completed",
                value: data.completed_challenges,
              },
              {
                label: "Wins",
                value: data.total_wins,
              },
              {
                label: "Losses",
                value: data.total_losses,
              },
            ].map((item) => (
              <View
                key={item.label}
                className="w-[48%] rounded-xl bg-gray-50 p-4 dark:bg-gray-800/60"
              >
                <Text className="text-2xl font-bold text-gray-900 dark:text-white">
                  {formatNumber(item.value)}
                </Text>

                <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {item.label}
                </Text>
              </View>
            ))}
          </View>

          <View className="mt-4 flex-row flex-wrap justify-between gap-y-3">
            <View className="w-[48%] rounded-xl border border-gray-200 p-4 dark:border-gray-800">
              <Text className="text-lg font-semibold text-indigo-600 dark:text-indigo-400">
                {formatNumber(data.total_points)}
              </Text>

              <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Challenge points
              </Text>
            </View>

            <View className="w-[48%] rounded-xl border border-gray-200 p-4 dark:border-gray-800">
              <Text className="text-lg font-semibold text-emerald-600 dark:text-emerald-400">
                {Number(data.win_rate ?? 0).toFixed(1)}%
              </Text>

              <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Win rate
              </Text>
            </View>
          </View>

          <View className="mt-4 flex-row items-center justify-between">
            <Text className="flex-1 text-sm text-gray-500 dark:text-gray-400">
              Best winning streak
            </Text>

            <Text className="text-sm font-semibold text-gray-900 dark:text-white">
              {formatNumber(data.best_streak)}
            </Text>
          </View>
        </>
      )}
    </View>
  );
}