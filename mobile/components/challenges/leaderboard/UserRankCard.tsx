import type {
  HeadToHeadSeasonCurrentUser,
} from "@/utils/types/challenges";
import { Text, View } from "react-native";

interface UserRankCardProps {
  rank: HeadToHeadSeasonCurrentUser;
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

function StatCard({
  value,
  label,
}: {
  value: string;
  label: string;
}) {
  return (
    <View className="flex-1 rounded-xl bg-white/80 p-3 dark:bg-gray-900/60">
      <Text className="text-lg font-bold text-gray-900 dark:text-white">
        {value}
      </Text>

      <Text className="text-xs text-gray-500 dark:text-gray-400">
        {label}
      </Text>
    </View>
  );
}

export default function UserRankCard({
  rank,
}: UserRankCardProps) {
  return (
    <View className="rounded-2xl border border-indigo-200 bg-indigo-50 p-5 dark:border-indigo-900/50 dark:bg-indigo-950/20">
      <View className="flex-row items-start justify-between gap-4">
        <View className="flex-1">
          <Text className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Your Season Ranking
          </Text>

          <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Your performance in this championship season.
          </Text>
        </View>

        <View className="h-12 min-w-12 items-center justify-center rounded-full bg-indigo-600 px-2">
          <Text className="text-lg font-bold text-white">
            #{rank.rank ?? "—"}
          </Text>
        </View>
      </View>

      <View className="mt-5 flex-row flex-wrap gap-3">
        <View className="w-[48%] flex-1">
          <StatCard
            value={rank.points.toLocaleString()}
            label="Points"
          />
        </View>

        <View className="w-[48%] flex-1">
          <StatCard
            value={rank.wins.toLocaleString()}
            label="Wins"
          />
        </View>

        <View className="w-[48%] flex-1">
          <StatCard
            value={rank.challenges_completed.toLocaleString()}
            label="Played"
          />
        </View>

        <View className="w-[48%] flex-1">
          <StatCard
            value={rank.streak.toLocaleString()}
            label="Streak"
          />
        </View>
      </View>

      <View className="mt-3 flex-row gap-3">
        <View className="flex-1">
          <StatCard
            value={rank.draws.toLocaleString()}
            label="Draws"
          />
        </View>

        <View className="flex-1">
          <StatCard
            value={rank.losses.toLocaleString()}
            label="Losses"
          />
        </View>
      </View>

      <View className="mt-4 flex-row items-center justify-between border-t border-indigo-200 pt-4 dark:border-indigo-900/50">
        <Text className="text-xs text-gray-500 dark:text-gray-400">
          TRBC won
        </Text>

        <Text className="text-sm font-semibold text-gray-900 dark:text-white">
          {formatTrbc(rank.trbc_won)} TRBC
        </Text>
      </View>
    </View>
  );
}