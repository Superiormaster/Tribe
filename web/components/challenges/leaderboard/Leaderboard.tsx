"use client";

import type { LeaderboardResponse } from "@/types/challenges";
import LeaderboardRow from "./LeaderboardRow";

interface LeaderboardProps {
  data: LeaderboardResponse;
  currentUserId?: number | null;
}

export default function Leaderboard({
  data,
  currentUserId = null,
}: LeaderboardProps) {
  if (!data?.entries?.length) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center dark:border-gray-800 dark:bg-gray-900">
        <p className="text-sm text-gray-500 dark:text-gray-400">
          No leaderboard entries yet.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      <div className="border-b border-gray-200 px-5 py-4 dark:border-gray-800">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
          Leaderboard
        </h2>

        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          See how players are performing in challenges.
        </p>
      </div>

      <div className="divide-y divide-gray-100 dark:divide-gray-800">
        {data.entries.map((entry) => (
          <LeaderboardRow
            key={`${entry.user.id}-${entry.rank}`}
            entry={entry}
            isCurrentUser={entry.user.id === currentUserId}
          />
        ))}
      </div>
    </div>
  );
}