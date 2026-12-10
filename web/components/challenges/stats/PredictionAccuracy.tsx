"use client";

import type { ChallengeStatsSummary } from "@/utils/types/challenges";

interface PredictionAccuracyProps {
  stats: ChallengeStatsSummary;
}

export default function PredictionAccuracy({
  stats,
}: PredictionAccuracyProps) {
  const accuracy = Math.max(
    0,
    Math.min(100, Number(stats.prediction_accuracy) || 0)
  );

  const attempts = Math.max(0, stats.prediction_attempts || 0);
  const correct = Math.max(0, stats.prediction_correct || 0);
  const incorrect = Math.max(0, attempts - correct);

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            Prediction accuracy
          </h2>

          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            How often your predictions were correct.
          </p>
        </div>

        <div className="shrink-0 text-right">
          <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
            {accuracy.toFixed(1)}%
          </p>
        </div>
      </div>

      <div className="mt-5">
        <div className="h-3 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
          <div
            className="h-full rounded-full bg-indigo-600 transition-all duration-500 dark:bg-indigo-500"
            style={{ width: `${accuracy}%` }}
          />
        </div>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-3">
        <div className="rounded-xl bg-gray-50 p-3 dark:bg-gray-800/60">
          <p className="text-lg font-bold text-gray-900 dark:text-white">
            {attempts.toLocaleString()}
          </p>

          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Attempts
          </p>
        </div>

        <div className="rounded-xl bg-emerald-50 p-3 dark:bg-emerald-950/20">
          <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
            {correct.toLocaleString()}
          </p>

          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Correct
          </p>
        </div>

        <div className="rounded-xl bg-red-50 p-3 dark:bg-red-950/20">
          <p className="text-lg font-bold text-red-600 dark:text-red-400">
            {incorrect.toLocaleString()}
          </p>

          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Incorrect
          </p>
        </div>
      </div>
    </div>
  );
}