"use client";

import type { LeaderboardEntry } from "@/types/challenges";

interface LeaderboardRowProps {
  entry: LeaderboardEntry;
  isCurrentUser?: boolean;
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
    return "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400";
  }

  if (rank === 2) {
    return "bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300";
  }

  if (rank === 3) {
    return "bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-400";
  }

  return "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400";
}

export default function LeaderboardRow({
  entry,
  isCurrentUser = false,
}: LeaderboardRowProps) {
  return (
    <div
      className={`flex items-center gap-3 px-4 py-4 sm:px-5 ${
        isCurrentUser
          ? "bg-indigo-50/70 dark:bg-indigo-950/20"
          : ""
      }`}
    >
      <div
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${getRankStyle(
          entry.rank
        )}`}
      >
        {entry.rank}
      </div>

      <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
        {entry.user.avatar ? (
          <img
            src={entry.user.avatar}
            alt={entry.user.display_name}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sm font-semibold text-gray-500 dark:text-gray-400">
            {entry.user.display_name?.charAt(0).toUpperCase() || "U"}
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">
            {entry.user.display_name}
          </p>

          {isCurrentUser && (
            <span className="shrink-0 rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-medium text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300">
              You
            </span>
          )}
        </div>

        <p className="truncate text-xs text-gray-500 dark:text-gray-400">
          @{entry.user.username}
        </p>

        <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-gray-500 dark:text-gray-400">
          <span>{entry.wins} wins</span>
          <span>{entry.challenges_completed} completed</span>
          <span>{entry.streak} streak</span>
        </div>
      </div>

      <div className="shrink-0 text-right">
        <p className="text-sm font-bold text-gray-900 dark:text-white">
          {entry.points.toLocaleString()}
        </p>

        <p className="text-[11px] text-gray-500 dark:text-gray-400">
          points
        </p>

        <p className="mt-1 text-[10px] text-gray-400 dark:text-gray-500">
          {formatTrbc(entry.trbc_won)} TRBC
        </p>
      </div>
    </div>
  );
}