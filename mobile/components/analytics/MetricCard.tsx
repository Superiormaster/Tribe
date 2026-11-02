import React from "react";
import { Pressable, Text, View } from "react-native";
import {
  ArrowDownRight,
  ArrowUpRight,
} from "lucide-react-native";

import { MetricCard as MetricCardType } from "@/hooks/analytics/types";

interface Props {
  metric: MetricCardType;
  index?: number;
  onClick?: () => void;
}

export default function MetricCard({
  metric,
  index = 0,
  onClick,
}: Props) {
  return (
    <Pressable
      onPress={onClick}
      className="w-full rounded-3xl border border-indigo-300 bg-gray-200 p-5 dark:border-white/10 dark:bg-gray-900/70"
    >
      {/* Header */}
      <View className="flex-row items-center justify-between">
        <Text className="text-sm font-medium text-gray-600 dark:text-gray-400">
          {metric.title}
        </Text>

        {metric.icon}
      </View>

      {/* Value */}
      <Text className="mt-5 text-3xl font-bold text-gray-900 dark:text-white">
        {metric.formattedValue}
      </Text>

      {/* Growth */}
      <View className="mt-4 flex-row items-center gap-2">
        {metric.positive ? (
          <ArrowUpRight
            size={18}
            color="#22c55e"
          />
        ) : (
          <ArrowDownRight
            size={18}
            color="#ef4444"
          />
        )}

        <Text
          className={
            metric.positive
              ? "text-sm font-semibold text-green-500"
              : "text-sm font-semibold text-red-500"
          }
        >
          {metric.growth}%
        </Text>

        <Text className="text-xs text-gray-600 dark:text-gray-400">
          vs previous period
        </Text>
      </View>
    </Pressable>
  );
}