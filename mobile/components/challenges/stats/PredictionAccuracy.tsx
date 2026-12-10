import { Text, View } from "react-native";

import type {
  ChallengeStatsSummary,
} from "@/utils/types/challenges";

interface PredictionAccuracyProps {
  stats: ChallengeStatsSummary;
}

export default function PredictionAccuracy({
  stats,
}: PredictionAccuracyProps) {
  const accuracy = Math.max(
    0,
    Math.min(100, Number(stats.prediction_accuracy) || 0)
  );

  const attempts = Math.max(0, stats.prediction_attempts || 0);
  const correct = Math.max(0, stats.prediction_correct || 0);
  const incorrect = Math.max(0, attempts - correct);

  return (
    <View className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
      <View className="flex-row items-start justify-between gap-4">
        <View className="flex-1">
          <Text className="text-lg font-semibold text-gray-900 dark:text-white">
            Prediction accuracy
          </Text>

          <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            How often your predictions were correct.
          </Text>
        </View>

        <View className="shrink-0">
          <Text className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
            {accuracy.toFixed(1)}%
          </Text>
        </View>
      </View>

      <View className="mt-5">
        <View className="h-3 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
          <View
            className="h-full rounded-full bg-indigo-600 dark:bg-indigo-500"
            style={{ width: `${accuracy}%` }}
          />
        </View>
      </View>

      <View className="mt-5 flex-row justify-between gap-2">
        <View className="flex-1 rounded-xl bg-gray-50 p-3 dark:bg-gray-800/60">
          <Text className="text-lg font-bold text-gray-900 dark:text-white">
            {attempts.toLocaleString("en-NG")}
          </Text>

          <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Attempts
          </Text>
        </View>

        <View className="flex-1 rounded-xl bg-emerald-50 p-3 dark:bg-emerald-950/20">
          <Text className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
            {correct.toLocaleString("en-NG")}
          </Text>

          <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Correct
          </Text>
        </View>

        <View className="flex-1 rounded-xl bg-red-50 p-3 dark:bg-red-950/20">
          <Text className="text-lg font-bold text-red-600 dark:text-red-400">
            {incorrect.toLocaleString("en-NG")}
          </Text>

          <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Incorrect
          </Text>
        </View>
      </View>
    </View>
  );
}