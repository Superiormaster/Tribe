import { Text, View } from "react-native";

type ReputationCardProps = {
  reputationPoints?: number | null;
  totalChallenges?: number | null;
  wins?: number | null;
};

export default function ReputationCard({
  reputationPoints,
  totalChallenges,
  wins,
}: ReputationCardProps) {
  const safeReputationPoints = Number(reputationPoints ?? 0);
  const safeTotalChallenges = Number(totalChallenges ?? 0);
  const safeWins = Number(wins ?? 0);

  return (
    <View className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
      <View className="flex-row items-start justify-between gap-4">
        <View className="flex-1">
          <Text className="text-lg font-semibold text-gray-900 dark:text-white">
            Reputation
          </Text>

          <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Reputation earned from your challenge activity.
          </Text>
        </View>

        <View className="h-11 w-11 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-950/40">
          <Text className="text-xl">⭐</Text>
        </View>
      </View>

      <View className="mt-6">
        <Text className="text-3xl font-bold text-gray-900 dark:text-white">
          {safeReputationPoints.toLocaleString("en-NG")}
        </Text>

        <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Reputation points
        </Text>
      </View>

      {(totalChallenges !== undefined || wins !== undefined) && (
        <View className="mt-5 flex-row flex-wrap justify-between gap-y-3">
          {totalChallenges !== undefined && (
            <View className="w-[48%] rounded-xl bg-gray-50 p-3 dark:bg-gray-800/60">
              <Text className="text-lg font-semibold text-gray-900 dark:text-white">
                {safeTotalChallenges.toLocaleString("en-NG")}
              </Text>

              <Text className="text-xs text-gray-500 dark:text-gray-400">
                Challenges
              </Text>
            </View>
          )}

          {wins !== undefined && (
            <View className="w-[48%] rounded-xl bg-gray-50 p-3 dark:bg-gray-800/60">
              <Text className="text-lg font-semibold text-gray-900 dark:text-white">
                {safeWins.toLocaleString("en-NG")}
              </Text>

              <Text className="text-xs text-gray-500 dark:text-gray-400">
                Wins
              </Text>
            </View>
          )}
        </View>
      )}

      <Text className="mt-4 text-xs text-gray-500 dark:text-gray-400">
        Reputation is separate from TRBC and cannot be purchased.
      </Text>
    </View>
  );
}