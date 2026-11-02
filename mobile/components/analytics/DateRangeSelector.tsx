import React from "react";
import { Pressable, Text, View } from "react-native";
import { CalendarDays } from "lucide-react-native";

import { ANALYTICS_RANGES } from "@/hooks/analytics/constants";
import { AnalyticsRange } from "@/hooks/analytics/types";

interface DateRangeSelectorProps {
  value: AnalyticsRange;
  onChange: (range: AnalyticsRange) => void;
}

export default function DateRangeSelector({
  value,
  onChange,
}: DateRangeSelectorProps) {
  return (
    <View className="rounded-3xl border border-indigo-300 bg-gray-200 p-4 dark:border-white/10 dark:bg-gray-900/70">
      <View className="flex-row flex-wrap items-center justify-between gap-4">
        <View className="flex-row items-center gap-2">
          <CalendarDays
            size={18}
            color="#6366f1"
          />

          <Text className="text-sm font-semibold text-gray-900 dark:text-white">
            Date Range
          </Text>
        </View>

        <View className="flex-row flex-wrap gap-2">
          {ANALYTICS_RANGES.map((range) => {
            const active = value === range;

            return (
              <Pressable
                key={range}
                onPress={() => onChange(range)}
                className={`rounded-xl px-4 py-2 ${
                  active
                    ? "bg-gray-300 shadow-lg dark:bg-gray-700"
                    : "bg-white/5"
                }`}
              >
                <Text
                  className={`text-sm font-medium ${
                    active
                      ? "text-gray-700 dark:text-white"
                      : "text-gray-600 dark:text-gray-400"
                  }`}
                >
                  {range}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}