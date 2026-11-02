"use client";

import {
  CheckCircle2,
  CircleDot,
  Clock3,
  Trophy,
  XCircle,
} from "lucide-react";

import type { HeadToHeadSeasonStatus } from "@/utils/types/challenges";

type SeasonStatusProps = {
  status: HeadToHeadSeasonStatus;
  size?: "sm" | "md" | "lg";
};

const STATUS_CONFIG: Record<
  HeadToHeadSeasonStatus,
  {
    label: string;
    icon: typeof CircleDot;
    className: string;
  }
> = {
  draft: {
    label: "Draft",
    icon: Clock3,
    className: "border-white/10 bg-white/5 text-white/50",
  },
  open: {
    label: "Open",
    icon: CircleDot,
    className:
      "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
  },
  live: {
    label: "Live",
    icon: Trophy,
    className:
      "border-indigo-400/20 bg-indigo-400/10 text-indigo-300",
  },
  completed: {
    label: "Completed",
    icon: CheckCircle2,
    className:
      "border-sky-400/20 bg-sky-400/10 text-sky-300",
  },
  cancelled: {
    label: "Cancelled",
    icon: XCircle,
    className:
      "border-red-400/20 bg-red-400/10 text-red-300",
  },
};

export default function SeasonStatus({
  status,
  size = "md",
}: SeasonStatusProps) {
  const normalizedStatus = String(status ?? "").toLowerCase();

  const config =
    STATUS_CONFIG[
      normalizedStatus as HeadToHeadSeasonStatus
    ] ?? STATUS_CONFIG.draft;

  const Icon = config.icon;

  const sizes = {
    sm: "px-2 py-1 text-[10px] gap-1",
    md: "px-2.5 py-1.5 text-xs gap-1.5",
    lg: "px-3 py-2 text-sm gap-2",
  };

  return (
    <span
      className={[
        "inline-flex items-center rounded-full border font-medium",
        sizes[size],
        config.className,
      ].join(" ")}
    >
      <Icon
        className={
          size === "sm"
            ? "h-3 w-3"
            : size === "lg"
              ? "h-4 w-4"
              : "h-3.5 w-3.5"
        }
      />

      <span>{config.label}</span>

      {normalizedStatus === "live" && (
        <span className="ml-0.5 h-1.5 w-1.5 animate-pulse rounded-full bg-current" />
      )}
    </span>
  );
}