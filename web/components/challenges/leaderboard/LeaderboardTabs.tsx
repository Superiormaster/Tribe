"use client";

import type { LeaderboardPeriod } from "@/types/challenges";

interface LeaderboardTabsProps {
  value: LeaderboardPeriod;
  onChange: (period: LeaderboardPeriod) => void;
  disabled?: boolean;
}

const tabs: Array<{
  value: LeaderboardPeriod;
  label: string;
}> = [
  {
    value: "all_time",
    label: "All time",
  },
  {
    value: "season",
    label: "Season",
  },
  {
    value: "weekly",
    label: "Weekly",
  },
  {
    value: "monthly",
    label: "Monthly",
  },
];

export default function LeaderboardTabs({
  value,
  onChange,
  disabled = false,
}: LeaderboardTabsProps) {
  return (
    <div
      className="flex w-full gap-1 overflow-x-auto rounded-xl bg-gray-100 p-1 dark:bg-gray-800"
      role="tablist"
      aria-label="Leaderboard period"
    >
      {tabs.map((tab) => {
        const active = value === tab.value;

        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={active}
            disabled={disabled}
            onClick={() => onChange(tab.value)}
            className={`flex-1 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition ${
              active
                ? "bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-white"
                : "text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
            } ${
              disabled
                ? "cursor-not-allowed opacity-50"
                : "cursor-pointer"
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}