import type {
  HeadToHeadSeasonLeaderboardEntry,
} from "@/utils/types/challenges";

import {
  Image,
  Text,
  View,
} from "react-native";

interface LeaderboardRowProps {
  entry: HeadToHeadSeasonLeaderboardEntry;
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

function getRankStyle(rank: number) {
  if (rank === 1) {
    return {
      backgroundColor: "#FEF3C7",
      color: "#B45309",
    };
  }

  if (rank === 2) {
    return {
      backgroundColor: "#E5E7EB",
      color: "#374151",
    };
  }

  if (rank === 3) {
    return {
      backgroundColor: "#FFEDD5",
      color: "#C2410C",
    };
  }

  return {
    backgroundColor: "#F3F4F6",
    color: "#6B7280",
  };
}

export default function LeaderboardRow({
  entry,
}: LeaderboardRowProps) {
  const isCurrentUser = entry.is_current_user;

  const displayName =
    entry.user.display_name ||
    entry.user.username ||
    "Tribe Member";

  const rankStyle = getRankStyle(entry.rank);

  return (
    <View
      className={`flex-row items-center gap-3 px-4 py-4 ${
        isCurrentUser
          ? "bg-indigo-50 dark:bg-indigo-950/30"
          : "bg-white dark:bg-gray-900"
      }`}
      style={
        isCurrentUser
          ? {
              borderWidth: 1,
              borderColor: "#C7D2FE",
            }
          : undefined
      }
    >
      {/* Rank */}
      <View
        className="h-9 w-9 shrink-0 items-center justify-center rounded-full"
        style={{
          backgroundColor: rankStyle.backgroundColor,
        }}
      >
        <Text
          className="text-sm font-bold"
          style={{
            color: rankStyle.color,
          }}
        >
          {entry.rank}
        </Text>
      </View>

      {/* Avatar */}
      <View className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
        {entry.user.avatar ? (
          <Image
            source={{ uri: entry.user.avatar }}
            className="h-full w-full"
            resizeMode="cover"
          />
        ) : (
          <View className="h-full w-full items-center justify-center">
            <Text className="text-sm font-semibold text-gray-500 dark:text-gray-400">
              {displayName.charAt(0).toUpperCase()}
            </Text>
          </View>
        )}
      </View>

      {/* Player information */}
      <View className="min-w-0 flex-1">
        <View className="flex-row flex-wrap items-center gap-2">
          <Text
            className="flex-shrink text-sm font-semibold text-gray-900 dark:text-white"
            numberOfLines={1}
          >
            {displayName}
          </Text>

          {isCurrentUser && (
            <View className="shrink-0 rounded-full bg-indigo-100 px-2 py-0.5 dark:bg-indigo-900/50">
              <Text className="text-[10px] font-semibold text-indigo-700 dark:text-indigo-300">
                You
              </Text>
            </View>
          )}
        </View>

        <Text
          className="text-xs text-gray-500 dark:text-gray-400"
          numberOfLines={1}
        >
          @{entry.user.username}
        </Text>

        <View className="mt-1 flex-row flex-wrap gap-x-3 gap-y-1">
          <Text className="text-[11px] text-gray-500 dark:text-gray-400">
            {entry.wins} wins
          </Text>

          <Text className="text-[11px] text-gray-500 dark:text-gray-400">
            {entry.draws} draws
          </Text>

          <Text className="text-[11px] text-gray-500 dark:text-gray-400">
            {entry.losses} losses
          </Text>

          <Text className="text-[11px] text-gray-500 dark:text-gray-400">
            {entry.challenges_completed} played
          </Text>

          <Text className="text-[11px] text-gray-500 dark:text-gray-400">
            {entry.streak} streak
          </Text>
        </View>
      </View>

      {/* Points and TRBC */}
      <View className="shrink-0 items-end">
        <Text className="text-sm font-bold text-gray-900 dark:text-white">
          {entry.points.toLocaleString()}
        </Text>

        <Text className="text-[11px] text-gray-500 dark:text-gray-400">
          points
        </Text>

        <Text className="mt-1 text-[10px] text-gray-400 dark:text-gray-500">
          {formatTrbc(entry.trbc_won)} TRBC
        </Text>
      </View>
    </View>
  );
}