import { Text, View } from "react-native";

import {
  CheckCircle2,
  CircleDot,
  Clock3,
  Trophy,
  XCircle,
} from "lucide-react-native";

import type { LucideIcon } from "lucide-react-native";

import type {
  HeadToHeadSeasonStatus,
} from "@/utils/types/challenges";

type SeasonStatusProps = {
  status: HeadToHeadSeasonStatus;
  size?: "sm" | "md" | "lg";
};

const STATUS_CONFIG: Record<
  HeadToHeadSeasonStatus,
  {
    label: string;
    icon: LucideIcon;
    backgroundColor: string;
    borderColor: string;
    textColor: string;
  }
> = {
  draft: {
    label: "Draft",
    icon: Clock3,
    backgroundColor: "#1F2937",
    borderColor: "#374151",
    textColor: "#9CA3AF",
  },
  open: {
    label: "Open",
    icon: CircleDot,
    backgroundColor: "#064E3B",
    borderColor: "#065F46",
    textColor: "#6EE7B7",
  },
  live: {
    label: "Live",
    icon: Trophy,
    backgroundColor: "#312E81",
    borderColor: "#4338CA",
    textColor: "#A5B4FC",
  },
  completed: {
    label: "Completed",
    icon: CheckCircle2,
    backgroundColor: "#0C4A6E",
    borderColor: "#0369A1",
    textColor: "#7DD3FC",
  },
  cancelled: {
    label: "Cancelled",
    icon: XCircle,
    backgroundColor: "#7F1D1D",
    borderColor: "#991B1B",
    textColor: "#FCA5A5",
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
    sm: {
      paddingHorizontal: 8,
      paddingVertical: 4,
      fontSize: 10,
      iconSize: 12,
      gap: 4,
    },
    md: {
      paddingHorizontal: 10,
      paddingVertical: 6,
      fontSize: 12,
      iconSize: 14,
      gap: 6,
    },
    lg: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      fontSize: 14,
      iconSize: 16,
      gap: 8,
    },
  };

  const currentSize = sizes[size];

  return (
    <View
      accessibilityRole="text"
      accessibilityLabel={`Season status: ${config.label}`}
      className="flex-row items-center self-start rounded-full border"
      style={{
        paddingHorizontal: currentSize.paddingHorizontal,
        paddingVertical: currentSize.paddingVertical,
        gap: currentSize.gap,
        backgroundColor: config.backgroundColor,
        borderColor: config.borderColor,
      }}
    >
      <Icon
        size={currentSize.iconSize}
        color={config.textColor}
      />

      <Text
        style={{
          fontSize: currentSize.fontSize,
          fontWeight: "500",
          color: config.textColor,
        }}
      >
        {config.label}
      </Text>

      {normalizedStatus === "live" && (
        <View
          className="ml-0.5 h-1.5 w-1.5 rounded-full"
          style={{ backgroundColor: config.textColor }}
        />
      )}
    </View>
  );
}