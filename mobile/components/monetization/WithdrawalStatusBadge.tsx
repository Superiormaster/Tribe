import { Text, View } from "react-native";

import type {
  WithdrawalStatus,
} from "@/utils/monetization/types/monetization";

interface WithdrawalStatusBadgeProps {
  status: WithdrawalStatus | string;
}

const STATUS_STYLES: Record<
  string,
  { backgroundColor: string; color: string }
> = {
  pending: {
    backgroundColor: "#FEF3C7",
    color: "#92400E",
  },

  under_review: {
    backgroundColor: "#DBEAFE",
    color: "#1E40AF",
  },

  approved: {
    backgroundColor: "#E0E7FF",
    color: "#3730A3",
  },

  processing: {
    backgroundColor: "#F3E8FF",
    color: "#6B21A8",
  },

  completed: {
    backgroundColor: "#DCFCE7",
    color: "#166534",
  },

  rejected: {
    backgroundColor: "#FEE2E2",
    color: "#991B1B",
  },

  failed: {
    backgroundColor: "#FEE2E2",
    color: "#991B1B",
  },

  cancelled: {
    backgroundColor: "#F3F4F6",
    color: "#374151",
  },
};

function formatStatus(status: string): string {
  return status
    .replace(/_/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

export default function WithdrawalStatusBadge({
  status,
}: WithdrawalStatusBadgeProps) {
  const normalizedStatus = status.toLowerCase();

  const styles = STATUS_STYLES[normalizedStatus] ?? {
    backgroundColor: "#F3F4F6",
    color: "#374151",
  };

  return (
    <View
      className="self-start items-center justify-center rounded-full px-3 py-1 dark:bg-white/10"
      style={{
        backgroundColor: styles.backgroundColor,
      }}
    >
      <Text
        className="text-xs font-semibold"
        style={{
          color: styles.color,
        }}
      >
        {formatStatus(status)}
      </Text>
    </View>
  );
}