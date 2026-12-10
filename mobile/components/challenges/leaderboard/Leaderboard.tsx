import type {
  HeadToHeadSeasonLeaderboardResponse,
} from "@/utils/types/challenges";

import {
  Text,
  View,
} from "react-native";

import LeaderboardRow from "./LeaderboardRow";

interface LeaderboardProps {
  data: HeadToHeadSeasonLeaderboardResponse;
}

export default function Leaderboard({
  data,
}: LeaderboardProps) {
  if (!data.entries?.length) {
    return (
      <View className="items-center p-10">
        <Text className="text-4xl">
          🏆
        </Text>

        <Text className="mt-4 font-semibold text-gray-900 dark:text-white">
          No Rankings Yet
        </Text>

        <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
          No players have recorded results in this season
          yet.
        </Text>
      </View>
    );
  }

  return (
    <View className="divide-y divide-gray-100 dark:divide-gray-800">
      {data.entries.map((entry) => (
        <LeaderboardRow
          key={entry.player_id}
          entry={entry}
        />
      ))}
    </View>
  );
}