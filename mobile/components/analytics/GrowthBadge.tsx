import React from "react";
import { Text, View } from "react-native";
import {
  ArrowUpRight,
  ArrowDownRight,
  Minus,
} from "lucide-react-native";

interface GrowthBadgeProps {
  value: number;
  size?: "sm" | "md" | "lg";
  showIcon?: boolean;
  prefix?: string;
  suffix?: string;
}

export default function GrowthBadge({
  value,
  size = "md",
  showIcon = true,
  prefix = "",
  suffix = "%",
}: GrowthBadgeProps) {
  const positive = value > 0;
  const negative = value < 0;
  const neutral = value === 0;

  const styles = {
    sm: {
      wrapper: "px-2 py-1",
      text: "text-xs",
      icon: 12,
    },
    md: {
      wrapper: "px-3 py-1.5",
      text: "text-sm",
      icon: 16,
    },
    lg: {
      wrapper: "px-4 py-2",
      text: "text-base",
      icon: 18,
    },
  };

  const colors = neutral
    ? "bg-gray-500/10 border-gray-500/20"
    : positive
    ? "bg-green-500/10 border-green-500/20"
    : "bg-red-500/10 border-red-500/20";

  const textColor = neutral
    ? "text-gray-400"
    : positive
    ? "text-green-500"
    : "text-red-500";

  const iconColor = neutral
    ? "#9ca3af"
    : positive
    ? "#22c55e"
    : "#ef4444";

  return (
    <View
      className={`flex-row items-center gap-1 self-start rounded-full border ${colors} ${styles[size].wrapper}`}
    >
      {showIcon &&
        (neutral ? (
          <Minus
            size={styles[size].icon}
            color={iconColor}
          />
        ) : positive ? (
          <ArrowUpRight
            size={styles[size].icon}
            color={iconColor}
          />
        ) : (
          <ArrowDownRight
            size={styles[size].icon}
            color={iconColor}
          />
        ))}

      <Text
        className={`font-semibold ${textColor} ${styles[size].text}`}
      >
        {prefix}
        {Math.abs(value)}
        {suffix}
      </Text>
    </View>
  );
}