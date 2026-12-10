import { Text, View } from "react-native";

import type {
  ChallengeStatus,
} from "@/utils/types/challenges";

interface ChallengeStatusBadgeProps {
  status: ChallengeStatus;
}

const statusConfig: Record<
  ChallengeStatus,
  {
    label: string;
    backgroundColor: string;
    textColor: string;
    dotColor: string;
  }
> = {
  draft: {
    label: "Draft",
    backgroundColor: "#F3F4F6",
    textColor: "#374151",
    dotColor: "#6B7280",
  },
  upcoming: {
    label: "Upcoming",
    backgroundColor: "#EFF6FF",
    textColor: "#1D4ED8",
    dotColor: "#3B82F6",
  },
  live: {
    label: "Live",
    backgroundColor: "#ECFDF5",
    textColor: "#047857",
    dotColor: "#10B981",
  },
  completed: {
    label: "Completed",
    backgroundColor: "#F3F4F6",
    textColor: "#374151",
    dotColor: "#6B7280",
  },
  cancelled: {
    label: "Cancelled",
    backgroundColor: "#FEF2F2",
    textColor: "#B91C1C",
    dotColor: "#EF4444",
  },
};

export default function ChallengeStatusBadge({
  status,
}: ChallengeStatusBadgeProps) {
  const config = statusConfig[status];

  return (
    <View
      className="shrink-0 flex-row items-center gap-1.5 rounded-full px-2.5 py-1"
      style={{
        backgroundColor: config.backgroundColor,
      }}
    >
      <View
        className="h-1.5 w-1.5 rounded-full"
        style={{
          backgroundColor: config.dotColor,
        }}
      />

      <Text
        className="text-xs font-semibold"
        style={{
          color: config.textColor,
        }}
      >
        {config.label}
      </Text>
    </View>
  );
}