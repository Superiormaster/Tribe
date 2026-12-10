"use client";

import type {
  HeadToHeadSeasonSummary,
} from "@/utils/types/challenges";

interface SeasonSelectorProps {
  seasons: HeadToHeadSeasonSummary[];

  onSelect: (seasonId: number) => void;
}

function getStatusStyle(status: string) {
  switch (status) {
    case "live":
      return "bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-400";

    case "open":
      return "bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400";

    case "completed":
      return "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300";

    default:
      return "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400";
  }
}

export default function SeasonSelector({
  seasons,
  onSelect,
}: SeasonSelectorProps) {
  if (!seasons.length) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center dark:border-gray-800 dark:bg-gray-900">
        <div className="text-4xl" aria-hidden="true">
          🏆
        </div>

        <h3 className="mt-4 font-semibold text-gray-900 dark:text-white">
          No Seasons Available
        </h3>

        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          There are no available championship seasons at
          the moment. Check back later.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {seasons.map((season) => (
        <button
          key={season.id}
          type="button"
          onClick={() => onSelect(season.id)}
          className="group rounded-2xl border border-gray-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-1 hover:border-indigo-300 hover:shadow-md dark:border-gray-800 dark:bg-gray-900 dark:hover:border-indigo-700"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-2xl dark:bg-indigo-950/40">
              🏆
            </div>

            <span
              className={`rounded-full px-3 py-1 text-[11px] font-semibold capitalize ${getStatusStyle(
                season.status
              )}`}
            >
              {season.status}
            </span>
          </div>

          <div className="mt-5">
            <h3 className="text-base font-bold text-gray-900 transition group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
              {season.name}
            </h3>

            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Season #{season.id}
            </p>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-4 dark:border-gray-800">
            <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
              View Rankings
            </span>

            <span className="text-lg text-indigo-600 transition group-hover:translate-x-1 dark:text-indigo-400">
              →
            </span>
          </div>
        </button>
      ))}
    </div>
  );
}