import { Text, View } from "react-native";

import type { ChallengeResult } from "@/utils/types/challenges";

interface ChallengeResultCardProps {
  result: ChallengeResult;
}

const resultStyles: Record<
  ChallengeResult["result"],
  {
    label: string;
    backgroundColor: string;
    textColor: string;
  }
> = {
  win: {
    label: "Victory",
    backgroundColor: "#064E3B",
    textColor: "#34D399",
  },
  loss: {
    label: "Completed",
    backgroundColor: "#450A0A",
    textColor: "#F87171",
  },
  draw: {
    label: "Draw",
    backgroundColor: "#451A03",
    textColor: "#FBBF24",
  },
  refund: {
    label: "Refunded",
    backgroundColor: "#172554",
    textColor: "#60A5FA",
  },
  disqualified: {
    label: "Disqualified",
    backgroundColor: "#1F2937",
    textColor: "#9CA3AF",
  },
};

export default function ChallengeResultCard({
  result,
}: ChallengeResultCardProps) {
  const style = resultStyles[result.result];

  return (
    <View className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
      <View className="items-center">
        <View
          className="rounded-full px-4 py-1.5"
          style={{ backgroundColor: style.backgroundColor }}
        >
          <Text
            className="text-xs font-semibold"
            style={{ color: style.textColor }}
          >
            {style.label}
          </Text>
        </View>

        <Text className="mt-4 text-2xl font-bold text-gray-900 dark:text-white">
          Challenge Result
        </Text>

        <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
          Your challenge has been settled.
        </Text>

        <View className="mt-6 items-center">
          <Text className="text-5xl font-bold text-indigo-600 dark:text-indigo-400">
            {result.score.toLocaleString()}
          </Text>

          <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            points
          </Text>
        </View>

        {result.rank !== null && (
          <View className="mt-5 items-center">
            <Text className="text-sm text-gray-500 dark:text-gray-400">
              Final rank
            </Text>

            <Text className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
              #{result.rank}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}