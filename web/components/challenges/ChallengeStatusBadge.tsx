"use client";

import type { ChallengeStatus } from "@/utils/types/challenges";

interface ChallengeStatusBadgeProps {
  status: ChallengeStatus;
}

const statusConfig: Record<
  ChallengeStatus,
  {
    label: string;
    className: string;
    dotClassName: string;
  }
> = {
  draft: {
    label: "Draft",
    className:
      "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
    dotClassName: "bg-gray-500",
  },
  upcoming: {
    label: "Upcoming",
    className:
      "bg-blue-50 text-blue-700 dark:bg-blue-950/30 dark:text-blue-400",
    dotClassName: "bg-blue-500",
  },
  live: {
    label: "Live",
    className:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400",
    dotClassName: "bg-emerald-500",
  },
  completed: {
    label: "Completed",
    className:
      "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
    dotClassName: "bg-gray-500",
  },
  cancelled: {
    label: "Cancelled",
    className:
      "bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-400",
    dotClassName: "bg-red-500",
  },
};

export default function ChallengeStatusBadge({
  status,
}: ChallengeStatusBadgeProps) {
  const config = statusConfig[status];

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${config.className}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${config.dotClassName}`}
        aria-hidden="true"
      />

      {config.label}
    </span>
  );
}