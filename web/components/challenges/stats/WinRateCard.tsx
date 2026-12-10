"use client";

import type { ChallengeStatsSummary } from "@/utils/types/challenges";

type WinRateCardProps = {
  stats: ChallengeStatsSummary;
};

export default function WinRateCard({ stats }: WinRateCardProps) {
  const winRate = Math.max(0, Math.min(100, Number(stats.win_rate) || 0));

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            Win rate
          </h2>

          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Percentage of completed challenges won.
          </p>
        </div>

        <div className="text-right">
          <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
            {winRate.toFixed(1)}%
          </p>
        </div>
      </div>

      <div className="mt-5 h-3 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
        <div
          className="h-full rounded-full bg-indigo-600 transition-all duration-500"
          style={{ width: `${winRate}%` }}
        />
      </div>

      <div className="mt-3 flex justify-between text-xs text-gray-500 dark:text-gray-400">
        <span>{stats.total_wins} wins</span>
        <span>{stats.total_challenges} challenges</span>
      </div>
    </div>
  );
}