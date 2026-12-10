"use client";

import type { ChallengeStatsSummary } from "@/utils/types/challenges";

type StreakCardProps = {
  stats: ChallengeStatsSummary;
};

export default function StreakCard({ stats }: StreakCardProps) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
        Challenge streak
      </h2>

      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
        Your current and best winning streaks.
      </p>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-indigo-50 p-4 dark:bg-indigo-950/30">
          <p className="text-3xl font-bold text-indigo-600 dark:text-indigo-400">
            {stats.current_streak}
          </p>

          <p className="mt-1 text-xs font-medium text-indigo-600/80 dark:text-indigo-400/80">
            Current streak
          </p>
        </div>

        <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-800/60">
          <p className="text-3xl font-bold text-gray-900 dark:text-white">
            {stats.best_streak}
          </p>

          <p className="mt-1 text-xs font-medium text-gray-500 dark:text-gray-400">
            Best streak
          </p>
        </div>
      </div>

      {stats.last_challenge && (
        <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">
          Last challenge:{" "}
          {new Date(stats.last_challenge).toLocaleDateString("en-NG", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })}
        </p>
      )}
    </div>
  );
}