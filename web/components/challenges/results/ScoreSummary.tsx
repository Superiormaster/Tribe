"use client";

interface ScoreSummaryProps {
  score: number;
  rank?: number | null;
  reputationPoints?: number;
  totalQuestions?: number;
  correctAnswers?: number;
}

export default function ScoreSummary({
  score,
  rank,
  reputationPoints = 0,
  totalQuestions,
  correctAnswers,
}: ScoreSummaryProps) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
        <p className="text-2xl font-bold text-gray-900 dark:text-white">
          {score.toLocaleString()}
        </p>

        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          Score
        </p>
      </div>

      {rank !== undefined && (
        <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {rank !== null ? `#${rank}` : "—"}
          </p>

          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Rank
          </p>
        </div>
      )}

      {totalQuestions !== undefined && (
        <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {correctAnswers ?? 0}/{totalQuestions}
          </p>

          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Correct
          </p>
        </div>
      )}

      <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
        <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
          +{reputationPoints.toLocaleString()}
        </p>

        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          Reputation
        </p>
      </div>
    </div>
  );
}