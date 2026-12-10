"use client";

import type { ChallengeType } from "@/utils/types/challenges";

interface ChallengeTypeIconProps {
  type: ChallengeType;
  size?: "sm" | "md" | "lg";
}

const typeConfig: Record<
  ChallengeType,
  {
    label: string;
    icon: string;
    className: string;
  }
> = {
  football: {
    label: "Football",
    icon: "⚽",
    className:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400",
  },
  trivia: {
    label: "Trivia",
    icon: "🧠",
    className:
      "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/30 dark:text-indigo-400",
  },
  head_to_head: {
    label: "Head to Head",
    icon: "⚔️",
    className:
      "bg-purple-50 text-purple-700 dark:bg-purple-950/30 dark:text-purple-400",
  },
  news: {
    label: "News",
    icon: "📰",
    className:
      "bg-blue-50 text-blue-700 dark:bg-blue-950/30 dark:text-blue-400",
  },
  entertainment: {
    label: "Entertainment",
    icon: "🎬",
    className:
      "bg-pink-50 text-pink-700 dark:bg-pink-950/30 dark:text-pink-400",
  },
  tech: {
    label: "Tech",
    icon: "💻",
    className:
      "bg-cyan-50 text-cyan-700 dark:bg-cyan-950/30 dark:text-cyan-400",
  },
  finance: {
    label: "Finance",
    icon: "💰",
    className:
      "bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400",
  },
  general: {
    label: "General",
    icon: "🎯",
    className:
      "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
  },
};

export default function ChallengeTypeIcon({
  type,
  size = "md",
}: ChallengeTypeIconProps) {
  const config = typeConfig[type] ?? typeConfig.general;

  const sizeClass =
    size === "sm"
      ? "h-9 w-9 text-base rounded-lg"
      : size === "lg"
        ? "h-14 w-14 text-2xl rounded-2xl"
        : "h-11 w-11 text-xl rounded-xl";

  return (
    <div
      className={`flex shrink-0 items-center justify-center ${sizeClass} ${config.className}`}
      title={config.label}
      aria-label={config.label}
    >
      <span aria-hidden="true">{config.icon}</span>
    </div>
  );
}