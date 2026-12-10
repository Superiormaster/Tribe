"use client";

import type {
  ChallengeStatsSummary,
} from "@/utils/types/challenges";

type GameStatsSectionProps = {
  title: string;
  stats?: ChallengeStatsSummary;
};

function formatNumber(value: number | null | undefined) {
  return Number(value ?? 0).toLocaleString("en-NG");
}

export default function GameStatsSection({
  title,
  stats,
}: GameStatsSectionProps) {
  const data = stats;

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
          {title}
        </h2>

        <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400">
          Game stats
        </span>
      </div>

      {!data || data.total_challenges === 0 ? (
        <p className="text-sm text-gray-500 dark:text-gray-400">
          No completed challenges recorded yet.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              {
                label: "Challenges",
                value: data.total_challenges,
              },
              {
                label: "Completed",
                value: data.completed_challenges,
              },
              {
                label: "Wins",
                value: data.total_wins,
              },
              {
                label: "Losses",
                value: data.total_losses,
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl bg-gray-50 p-4 dark:bg-gray-800/60"
              >
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {formatNumber(item.value)}
                </p>

                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {item.label}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
              <p className="text-lg font-semibold text-indigo-600 dark:text-indigo-400">
                {formatNumber(data.total_points)}
              </p>

              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Challenge points
              </p>
            </div>

            <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
              <p className="text-lg font-semibold text-emerald-600 dark:text-emerald-400">
                {data.win_rate.toFixed(1)}%
              </p>

              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Win rate
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-gray-500 dark:text-gray-400">
              Best winning streak
            </span>

            <span className="font-semibold text-gray-900 dark:text-white">
              {formatNumber(data.best_streak)}
            </span>
          </div>
        </>
      )}
    </section>
  );
}