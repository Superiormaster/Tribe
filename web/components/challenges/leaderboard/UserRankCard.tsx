"use client";

import type {
  HeadToHeadSeasonCurrentUser,
} from "@/utils/types/challenges";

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

export default function UserRankCard({
  rank,
}: UserRankCardProps) {
  return (
    <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-5 dark:border-indigo-900/50 dark:bg-indigo-950/20">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Your Season Ranking
          </p>

          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Your performance in this championship season.
          </p>
        </div>

        <div className="flex h-12 min-w-12 items-center justify-center rounded-full bg-indigo-600 px-2 text-lg font-bold text-white">
          #{rank.rank ?? "—"}
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl bg-white/80 p-3 dark:bg-gray-900/60">
          <p className="text-lg font-bold text-gray-900 dark:text-white">
            {rank.points.toLocaleString()}
          </p>

          <p className="text-xs text-gray-500 dark:text-gray-400">
            Points
          </p>
        </div>

        <div className="rounded-xl bg-white/80 p-3 dark:bg-gray-900/60">
          <p className="text-lg font-bold text-gray-900 dark:text-white">
            {rank.wins.toLocaleString()}
          </p>

          <p className="text-xs text-gray-500 dark:text-gray-400">
            Wins
          </p>
        </div>

        <div className="rounded-xl bg-white/80 p-3 dark:bg-gray-900/60">
          <p className="text-lg font-bold text-gray-900 dark:text-white">
            {rank.challenges_completed.toLocaleString()}
          </p>

          <p className="text-xs text-gray-500 dark:text-gray-400">
            Played
          </p>
        </div>

        <div className="rounded-xl bg-white/80 p-3 dark:bg-gray-900/60">
          <p className="text-lg font-bold text-gray-900 dark:text-white">
            {rank.streak.toLocaleString()}
          </p>

          <p className="text-xs text-gray-500 dark:text-gray-400">
            Streak
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-white/80 p-3 dark:bg-gray-900/60">
          <p className="text-lg font-bold text-gray-900 dark:text-white">
            {rank.draws.toLocaleString()}
          </p>

          <p className="text-xs text-gray-500 dark:text-gray-400">
            Draws
          </p>
        </div>

        <div className="rounded-xl bg-white/80 p-3 dark:bg-gray-900/60">
          <p className="text-lg font-bold text-gray-900 dark:text-white">
            {rank.losses.toLocaleString()}
          </p>

          <p className="text-xs text-gray-500 dark:text-gray-400">
            Losses
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-indigo-200 pt-4 dark:border-indigo-900/50">
        <span className="text-xs text-gray-500 dark:text-gray-400">
          TRBC won
        </span>

        <span className="text-sm font-semibold text-gray-900 dark:text-white">
          {formatTrbc(rank.trbc_won)} TRBC
        </span>
      </div>
    </div>
  );
}