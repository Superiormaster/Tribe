"use client";

import type { ChallengeResult } from "@/utils/types/challenges";

interface ChallengeResultCardProps {
  result: ChallengeResult;
}

const resultStyles: Record<
  ChallengeResult["result"],
  {
    label: string;
    className: string;
  }
> = {
  win: {
    label: "Victory",
    className:
      "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400",
  },
  loss: {
    label: "Completed",
    className:
      "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400",
  },
  draw: {
    label: "Draw",
    className:
      "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400",
  },
  refund: {
    label: "Refunded",
    className:
      "bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400",
  },
  disqualified: {
    label: "Disqualified",
    className:
      "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400",
  },
};

export default function ChallengeResultCard({
  result,
}: ChallengeResultCardProps) {
  const style = resultStyles[result.result];

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
      <div className="flex flex-col items-center text-center">
        <span
          className={`rounded-full px-4 py-1.5 text-xs font-semibold ${style.className}`}
        >
          {style.label}
        </span>

        <h1 className="mt-4 text-2xl font-bold text-gray-900 dark:text-white">
          Challenge Result
        </h1>

        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          Your challenge has been settled.
        </p>

        <div className="mt-6">
          <p className="text-5xl font-bold text-indigo-600 dark:text-indigo-400">
            {result.score.toLocaleString()}
          </p>

          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            points
          </p>
        </div>

        {result.rank !== null && (
          <div className="mt-5">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Final rank
            </p>

            <p className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
              #{result.rank}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}