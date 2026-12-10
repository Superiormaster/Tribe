import { Text, View } from "react-native";

interface RankCardProps {
  rank: number | null;
  totalParticipants?: number;
}

export default function RankCard({
  rank,
  totalParticipants,
}: RankCardProps) {
  if (rank === null) {
    return (
      <View className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        <Text className="text-sm font-medium text-gray-500 dark:text-gray-400">
          Final rank
        </Text>

        <Text className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">
          —
        </Text>

        <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          No ranking was assigned.
        </Text>
      </View>
    );
  }

  const progressWidth =
    (totalParticipants !== undefined && totalParticipants > 0
      ? `${Math.max(
          5,
          Math.min(
            100,
            ((totalParticipants - rank + 1) / totalParticipants) * 100
          )
        )}%`
      : "0%") as `${number}%`;

  return (
    <View className="rounded-2xl border border-indigo-200 bg-indigo-50 p-5 dark:border-indigo-900/50 dark:bg-indigo-950/20">
      <View className="flex-row items-center justify-between gap-4">
        <View className="flex-1">
          <Text className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Final rank
          </Text>

          <Text className="mt-1 text-3xl font-bold text-gray-900 dark:text-white">
            #{rank}
          </Text>

          {totalParticipants !== undefined && (
            <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Out of {totalParticipants.toLocaleString()} participants
            </Text>
          )}
        </View>

        <View className="h-14 w-14 items-center justify-center rounded-full bg-indigo-600">
          <Text className="text-xl font-bold text-white">
            {rank <= 3 ? "🏆" : `#${rank}`}
          </Text>
        </View>
      </View>

      {totalParticipants !== undefined && totalParticipants > 0 && (
        <View className="mt-5">
          <View className="h-2 overflow-hidden rounded-full bg-indigo-100 dark:bg-indigo-900/40">
            <View
              className="h-full rounded-full bg-indigo-600 dark:bg-indigo-500"
              style={{ width: progressWidth }}
            />
          </View>
        </View>
      )}
    </View>
  );
}