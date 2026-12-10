"use client";

import type {
  ChallengeDifficulty,
  ChallengeType,
} from "@/utils/types/challenges";

interface ChallengeFiltersProps {
  status?: "all" | "upcoming" | "live";
  type?: ChallengeType | "all";
  difficulty?: ChallengeDifficulty | "all";
  onStatusChange?: (value: "all" | "upcoming" | "live") => void;
  onTypeChange?: (value: ChallengeType | "all") => void;
  onDifficultyChange?: (
    value: ChallengeDifficulty | "all"
  ) => void;
}

const types: Array<{
  value: ChallengeType;
  label: string;
}> = [
  { value: "football", label: "Football" },
  { value: "trivia", label: "Trivia" },
  { value: "head_to_head", label: "Head to Head" },
  { value: "news", label: "News" },
  { value: "entertainment", label: "Entertainment" },
  { value: "tech", label: "Tech" },
  { value: "finance", label: "Finance" },
  { value: "general", label: "General" },
];

export default function ChallengeFilters({
  status = "all",
  type = "all",
  difficulty = "all",
  onStatusChange,
  onTypeChange,
  onDifficultyChange,
}: ChallengeFiltersProps) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block">
          <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
            Status
          </span>

          <select
            value={status}
            onChange={(event) =>
              onStatusChange?.(
                event.target.value as "all" | "upcoming" | "live"
              )
            }
            className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm font-medium text-gray-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          >
            <option value="all">All challenges</option>
            <option value="upcoming">Upcoming</option>
            <option value="live">Live</option>
          </select>
        </label>

        <label className="block">
          <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
            Type
          </span>

          <select
            value={type}
            onChange={(event) =>
              onTypeChange?.(
                event.target.value as ChallengeType | "all"
              )
            }
            className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm font-medium text-gray-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          >
            <option value="all">All types</option>

            {types.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
            Difficulty
          </span>

          <select
            value={difficulty}
            onChange={(event) =>
              onDifficultyChange?.(
                event.target.value as ChallengeDifficulty | "all"
              )
            }
            className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm font-medium text-gray-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          >
            <option value="all">All difficulties</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </label>
      </div>
    </div>
  );
}