import React from "react";
import {
  Text,
  View,
} from "react-native";

import {
  TrendingUp,
  TrendingDown,
  Minus,
} from "lucide-react-native";

interface AnalyticsTooltipProps {
  active?: boolean;
  label?: string;
  value?: number | string;
  previousValue?: number;
  growth?: number;
  color?: string;
  formatter?: (value: number | string) => string;
}

export default function AnalyticsTooltip({
  active = false,
  label,
  value,
  previousValue,
  growth,
  color = "#3B82F6",
  formatter,
}: AnalyticsTooltipProps) {
  if (!active) return null;

  const displayValue =
    formatter && value !== undefined
      ? formatter(value)
      : value;

  const positive = (growth ?? 0) > 0;
  const negative = (growth ?? 0) < 0;
  const neutral = (growth ?? 0) === 0;

  return (
    <View
      className="
        min-w-[210px]
        rounded-2xl
        border
        border-white/10
        bg-white/95
        p-4
        shadow-2xl
        dark:bg-gray-900/95
      "
    >
      {/* Label */}

      <View className="flex-row items-center gap-2">
        <View
          className="h-3 w-3 rounded-full"
          style={{
            backgroundColor: color,
          }}
        />

        <Text
          className="
            text-sm
            font-medium
            text-gray-800
            dark:text-white
          "
        >
          {label}
        </Text>
      </View>

      {/* Value */}

      <Text
        className="
          mt-4
          text-2xl
          font-bold
          text-gray-900
          dark:text-white
        "
      >
        {displayValue}
      </Text>

      {/* Previous value */}

      {previousValue !== undefined && (
        <Text
          className="
            mt-1
            text-xs
            text-gray-700
            dark:text-gray-300
          "
        >
          Previous:{" "}
          {formatter
            ? formatter(previousValue)
            : previousValue}
        </Text>
      )}

      {/* Growth */}

      {growth !== undefined && (
        <View
          className={`
            mt-4
            flex-row
            self-start
            items-center
            gap-2
            rounded-full
            px-3
            py-1.5
            ${
              positive
                ? "bg-green-500/10"
                : negative
                ? "bg-red-500/10"
                : "bg-gray-500/10"
            }
          `}
        >
          {positive && (
            <TrendingUp
              size={16}
              color="#22c55e"
            />
          )}

          {negative && (
            <TrendingDown
              size={16}
              color="#ef4444"
            />
          )}

          {neutral && (
            <Minus
              size={16}
              color="#9ca3af"
            />
          )}

          <Text
            className={`
              text-sm
              font-semibold
              ${
                positive
                  ? "text-green-500"
                  : negative
                  ? "text-red-500"
                  : "text-gray-700 dark:text-gray-300"
              }
            `}
          >
            {positive && "+"}
            {growth}%
          </Text>
        </View>
      )}
    </View>
  );
}