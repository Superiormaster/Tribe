"use client";

import type {
  HeadToHeadSeasonLeaderboardResponse,
} from "@/utils/types/challenges";

import LeaderboardRow from "./LeaderboardRow";

interface LeaderboardProps {
  data: HeadToHeadSeasonLeaderboardResponse;
}

export default function Leaderboard({
  data,
}: LeaderboardProps) {
  if (!data.entries?.length) {
    return (
      <div className="p-10 text-center">
        <div className="text-4xl" aria-hidden="true">
          🏆
        </div>

        <h3 className="mt-4 font-semibold text-gray-900 dark:text-white">
          No Rankings Yet
        </h3>

        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          No players have recorded results in this season
          yet.
        </p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-gray-100 dark:divide-gray-800">
      {data.entries.map((entry) => (
        <LeaderboardRow
          key={entry.player_id}
          entry={entry}
        />
      ))}
    </div>
  );
}