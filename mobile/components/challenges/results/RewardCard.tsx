import { Text, View } from "react-native";

import type { ChallengeReward } from "@/utils/types/challenges";

interface RewardCardProps {
  reward: ChallengeReward;
}

function formatTrbc(value: string) {
  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return value;
  }

  return amount.toLocaleString("en-NG", {
    maximumFractionDigits: 2,
  });
}

const rewardLabels: Record<ChallengeReward["reward_type"], string> = {
  prize: "Challenge prize",
  bonus: "Bonus reward",
  refund: "Entry refund",
};

export default function RewardCard({
  reward,
}: RewardCardProps) {
  const processedDate = new Date(
    reward.processed_at
  ).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <View className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 dark:border-emerald-900/50 dark:bg-emerald-950/20">
      <View className="flex-row items-start justify-between gap-4">
        <View className="flex-1">
          <Text className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            Reward
          </Text>

          <Text className="mt-1 text-lg font-semibold text-gray-900 dark:text-white">
            {rewardLabels[reward.reward_type]}
          </Text>
        </View>

        <View className="h-11 w-11 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/40">
          <Text className="text-lg">🪙</Text>
        </View>
      </View>

      <View className="mt-5">
        <Text className="text-3xl font-bold text-emerald-600 dark:text-emerald-400">
          +{formatTrbc(reward.amount)} TRBC
        </Text>

        <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Added to your reward balance.
        </Text>
      </View>

      <View className="mt-5 border-t border-emerald-200 pt-4 dark:border-emerald-900/50">
        <View className="flex-row items-center justify-between gap-3">
          <Text className="text-xs text-gray-500 dark:text-gray-400">
            Reference
          </Text>

          <Text
            numberOfLines={1}
            ellipsizeMode="tail"
            className="max-w-[60%] flex-shrink text-right text-xs font-medium text-gray-700 dark:text-gray-300"
          >
            {reward.reference}
          </Text>
        </View>

        <View className="mt-2 flex-row items-center justify-between">
          <Text className="text-xs text-gray-500 dark:text-gray-400">
            Processed
          </Text>

          <Text className="text-xs text-gray-700 dark:text-gray-300">
            {processedDate}
          </Text>
        </View>
      </View>
    </View>
  );
}