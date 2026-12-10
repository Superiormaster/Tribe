import { Text, View } from "react-native";

interface ScoreSummaryProps {
  score: number;
  rank?: number | null;
  reputationPoints?: number;
  totalQuestions?: number;
  correctAnswers?: number;
}

export default function ScoreSummary({
  score,
  rank,
  reputationPoints = 0,
  totalQuestions,
  correctAnswers,
}: ScoreSummaryProps) {
  return (
    <View className="flex-row flex-wrap gap-3">
      {/* Score */}
      <View className="w-[48%] flex-1 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
        <Text className="text-2xl font-bold text-gray-900 dark:text-white">
          {score.toLocaleString()}
        </Text>

        <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          Score
        </Text>
      </View>

      {/* Rank */}
      {rank !== undefined && (
        <View className="w-[48%] flex-1 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <Text className="text-2xl font-bold text-gray-900 dark:text-white">
            {rank !== null ? `#${rank}` : "—"}
          </Text>

          <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Rank
          </Text>
        </View>
      )}

      {/* Correct answers */}
      {totalQuestions !== undefined && (
        <View className="w-[48%] flex-1 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <Text className="text-2xl font-bold text-gray-900 dark:text-white">
            {correctAnswers ?? 0}/{totalQuestions}
          </Text>

          <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Correct
          </Text>
        </View>
      )}

      {/* Reputation */}
      <View className="w-[48%] flex-1 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
        <Text className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
          +{reputationPoints.toLocaleString()}
        </Text>

        <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          Reputation
        </Text>
      </View>
    </View>
  );
}