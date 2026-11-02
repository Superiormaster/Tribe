"use client";

interface RankCardProps {
  rank: number | null;
  totalParticipants?: number;
}

export default function RankCard({
  rank,
  totalParticipants,
}: RankCardProps) {
  if (rank === null) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
          Final rank
        </p>

        <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">
          —
        </p>

        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          No ranking was assigned.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-5 dark:border-indigo-900/50 dark:bg-indigo-950/20">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Final rank
          </p>

          <p className="mt-1 text-3xl font-bold text-gray-900 dark:text-white">
            #{rank}
          </p>

          {totalParticipants !== undefined && (
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Out of {totalParticipants.toLocaleString()} participants
            </p>
          )}
        </div>

        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-indigo-600 text-xl font-bold text-white">
          {rank <= 3 ? "🏆" : `#${rank}`}
        </div>
      </div>

      {totalParticipants !== undefined && totalParticipants > 0 && (
        <div className="mt-5">
          <div className="h-2 overflow-hidden rounded-full bg-indigo-100 dark:bg-indigo-900/40">
            <div
              className="h-full rounded-full bg-indigo-600 dark:bg-indigo-500"
              style={{
                width: `${Math.max(
                  5,
                  Math.min(100, ((totalParticipants - rank + 1) / totalParticipants) * 100)
                )}%`,
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}