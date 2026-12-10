"use client";

import type { ChallengeStatsSummary } from "@/utils/types/challenges";

type ChallengeStatsCardProps = {
  stats: ChallengeStatsSummary;
};

function formatNumber(value: number | null | undefined) {
  return Number(value ?? 0).toLocaleString("en-NG");
}

export default function ChallengeStatsCard({
  stats,
}: ChallengeStatsCardProps) {
  const items = [
    {
      label: "Challenges",
      value: formatNumber(stats.total_challenges),
    },
    {
      label: "Wins",
      value: formatNumber(stats.total_wins),
    },
    {
      label: "Losses",
      value: formatNumber(stats.total_losses),
    },
    {
      label: "Draws",
      value: formatNumber(stats.total_draws),
    },
  ];

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
        Challenge stats
      </h2>

      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
        Your overall challenge performance.
      </p>

      <div className="mt-5 grid grid-cols-2 gap-3">
        {items.map((item) => (
          <div
            key={item.label}
            className="rounded-xl bg-gray-50 p-4 dark:bg-gray-800/60"
          >
            <p className="text-2xl font-bold text-gray-900 dark:text-white">
              {item.value}
            </p>

            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {item.label}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
          <p className="text-sm font-semibold text-gray-900 dark:text-white">
            {formatNumber(stats.total_points)}
          </p>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Total points
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
          <p className="text-sm font-semibold text-gray-900 dark:text-white">
            {Number(stats.total_trbc_won).toLocaleString("en-NG")}
          </p>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            TRBC won
          </p>
        </div>
      </div>
    </div>
  );
}