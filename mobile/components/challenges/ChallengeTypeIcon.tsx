import { Text, View } from "react-native";

import type {
  ChallengeType,
} from "@/utils/types/challenges";

interface ChallengeTypeIconProps {
  type: ChallengeType;
  size?: "sm" | "md" | "lg";
}

const typeConfig: Record<
  ChallengeType,
  {
    label: string;
    icon: string;
    backgroundColor: string;
    textColor: string;
  }
> = {
  football: {
    label: "Football",
    icon: "⚽",
    backgroundColor: "#ECFDF5",
    textColor: "#047857",
  },
  trivia: {
    label: "Trivia",
    icon: "🧠",
    backgroundColor: "#EEF2FF",
    textColor: "#4338CA",
  },
  head_to_head: {
    label: "Head to Head",
    icon: "⚔️",
    backgroundColor: "#FAF5FF",
    textColor: "#7E22CE",
  },
  news: {
    label: "News",
    icon: "📰",
    backgroundColor: "#EFF6FF",
    textColor: "#1D4ED8",
  },
  entertainment: {
    label: "Entertainment",
    icon: "🎬",
    backgroundColor: "#FDF2F8",
    textColor: "#BE185D",
  },
  tech: {
    label: "Tech",
    icon: "💻",
    backgroundColor: "#ECFEFF",
    textColor: "#0E7490",
  },
  finance: {
    label: "Finance",
    icon: "💰",
    backgroundColor: "#FFFBEB",
    textColor: "#B45309",
  },
  general: {
    label: "General",
    icon: "🎯",
    backgroundColor: "#F3F4F6",
    textColor: "#374151",
  },
};

export default function ChallengeTypeIcon({
  type,
  size = "md",
}: ChallengeTypeIconProps) {
  const config = typeConfig[type] ?? typeConfig.general;

  const sizeStyles =
    size === "sm"
      ? {
          width: 36,
          height: 36,
          borderRadius: 8,
          fontSize: 16,
        }
      : size === "lg"
        ? {
            width: 56,
            height: 56,
            borderRadius: 16,
            fontSize: 24,
          }
        : {
            width: 44,
            height: 44,
            borderRadius: 12,
            fontSize: 20,
          };

  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={config.label}
      className="shrink-0 items-center justify-center"
      style={{
        width: sizeStyles.width,
        height: sizeStyles.height,
        borderRadius: sizeStyles.borderRadius,
        backgroundColor: config.backgroundColor,
      }}
    >
      <Text
        style={{
          fontSize: sizeStyles.fontSize,
          color: config.textColor,
        }}
      >
        {config.icon}
      </Text>
    </View>
  );
}