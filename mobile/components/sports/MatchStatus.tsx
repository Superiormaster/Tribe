// src/components/sports/MatchStatus.tsx

import React from "react";
import {
  CheckCircle2,
  CircleDot,
  Clock,
  Flag,
  Pause,
  Play,
  RotateCcw,
  XCircle,
} from "lucide-react-native";
import { Text, View } from "react-native";

interface MatchStatusProps {
  status?: string;
  minute?: number;
  extraMinute?: number;
  period?: string;
  size?: "sm" | "md" | "lg";
  showIcon?: boolean;
  showMinute?: boolean;
  className?: string;
}

type NormalizedStatus =
  | "scheduled"
  | "live"
  | "halftime"
  | "finished"
  | "postponed"
  | "cancelled"
  | "suspended"
  | "abandoned"
  | "delayed"
  | "unknown";

export default function MatchStatus({
  status,
  minute,
  extraMinute,
  period,
  size = "md",
  showIcon = true,
  showMinute = true,
  className = "",
}: MatchStatusProps) {
  const normalizedStatus = normalizeStatus(status);

  const config = getStatusConfig(normalizedStatus);

  const displayMinute =
    showMinute &&
    minute !== undefined &&
    (normalizedStatus === "live" ||
      normalizedStatus === "halftime");

  return (
    <View
      accessibilityLabel={getAriaLabel(
        normalizedStatus,
        minute
      )}
      className={[
        "flex-row items-center self-start rounded-full",
        getSizeClasses(size),
        config.containerClass,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {showIcon && (
        <View className="mr-1.5 shrink-0">
          {config.icon}
        </View>
      )}

      <Text
        className={`font-bold ${config.textClass}`}
      >
        {config.label}
      </Text>

      {displayMinute && (
        <Text
          className={`ml-1 font-extrabold ${config.textClass}`}
        >
          {minute}
          {extraMinute ? `+${extraMinute}` : ""}
          {"'"}
        </Text>
      )}

      {period && normalizedStatus === "live" && (
        <Text
          className={`ml-1.5 font-medium opacity-70 ${config.textClass}`}
        >
          {period}
        </Text>
      )}
    </View>
  );
}

function normalizeStatus(
  status?: string
): NormalizedStatus {
  if (!status) return "unknown";

  const value = status
    .trim()
    .toLowerCase()
    .replace(/[-\s]+/g, "_");

  switch (value) {
    case "scheduled":
    case "upcoming":
    case "not_started":
    case "notstarted":
    case "fixture":
      return "scheduled";

    case "live":
    case "in_play":
    case "inplay":
    case "playing":
    case "first_half":
    case "second_half":
      return "live";

    case "halftime":
    case "half_time":
    case "ht":
      return "halftime";

    case "finished":
    case "full_time":
    case "fulltime":
    case "ft":
    case "completed":
      return "finished";

    case "postponed":
      return "postponed";

    case "cancelled":
    case "canceled":
      return "cancelled";

    case "suspended":
      return "suspended";

    case "abandoned":
      return "abandoned";

    case "delayed":
      return "delayed";

    default:
      return "unknown";
  }
}

function getStatusConfig(
  status: NormalizedStatus
) {
  switch (status) {
    case "live":
      return {
        label: "LIVE",
        icon: (
          <CircleDot
            size={14}
            color="#4f46e5"
          />
        ),
        containerClass:
          "bg-indigo-50 dark:bg-indigo-950/40",
        textClass:
          "text-indigo-700 dark:text-indigo-400",
      };

    case "halftime":
      return {
        label: "HT",
        icon: (
          <Pause
            size={14}
            color="#374151"
          />
        ),
        containerClass:
          "bg-gray-100 dark:bg-gray-800",
        textClass:
          "text-gray-700 dark:text-gray-300",
      };

    case "finished":
      return {
        label: "FT",
        icon: (
          <CheckCircle2
            size={14}
            color="#4b5563"
          />
        ),
        containerClass:
          "bg-gray-100 dark:bg-gray-800",
        textClass:
          "text-gray-600 dark:text-gray-300",
      };

    case "scheduled":
      return {
        label: "Upcoming",
        icon: (
          <Clock
            size={14}
            color="#4f46e5"
          />
        ),
        containerClass:
          "bg-indigo-50 dark:bg-indigo-950/40",
        textClass:
          "text-indigo-600 dark:text-indigo-400",
      };

    case "postponed":
      return {
        label: "Postponed",
        icon: (
          <RotateCcw
            size={14}
            color="#4b5563"
          />
        ),
        containerClass:
          "bg-gray-100 dark:bg-gray-800",
        textClass:
          "text-gray-600 dark:text-gray-300",
      };

    case "cancelled":
      return {
        label: "Cancelled",
        icon: (
          <XCircle
            size={14}
            color="#4b5563"
          />
        ),
        containerClass:
          "bg-gray-100 dark:bg-gray-800",
        textClass:
          "text-gray-600 dark:text-gray-300",
      };

    case "suspended":
      return {
        label: "Suspended",
        icon: (
          <Pause
            size={14}
            color="#374151"
          />
        ),
        containerClass:
          "bg-gray-100 dark:bg-gray-800",
        textClass:
          "text-gray-700 dark:text-gray-300",
      };

    case "abandoned":
      return {
        label: "Abandoned",
        icon: (
          <Flag
            size={14}
            color="#4b5563"
          />
        ),
        containerClass:
          "bg-gray-100 dark:bg-gray-800",
        textClass:
          "text-gray-600 dark:text-gray-300",
      };

    case "delayed":
      return {
        label: "Delayed",
        icon: (
          <Clock
            size={14}
            color="#4b5563"
          />
        ),
        containerClass:
          "bg-gray-100 dark:bg-gray-800",
        textClass:
          "text-gray-600 dark:text-gray-300",
      };

    default:
      return {
        label: "Unknown",
        icon: (
          <Play
            size={14}
            color="#6b7280"
          />
        ),
        containerClass:
          "bg-gray-100 dark:bg-gray-800",
        textClass:
          "text-gray-500 dark:text-gray-400",
      };
  }
}

function getSizeClasses(
  size: "sm" | "md" | "lg"
) {
  switch (size) {
    case "sm":
      return "px-2 py-0.5";

    case "lg":
      return "px-3.5 py-1.5";

    default:
      return "px-2.5 py-1";
  }
}

function getAriaLabel(
  status: NormalizedStatus,
  minute?: number
) {
  const config = getStatusConfig(status);

  if (
    minute !== undefined &&
    status === "live"
  ) {
    return `${config.label}, ${minute} minutes`;
  }

  return config.label;
}

export function getMatchStatusLabel(
  status?: string
): string {
  return getStatusConfig(
    normalizeStatus(status)
  ).label;
}