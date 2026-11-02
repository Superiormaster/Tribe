// src/components/sports/SportsAd.tsx

import React from "react";
import { Text, View } from "react-native";

interface SportsAdProps {
  label?: string;
  className?: string;
  minHeight?: number;
}

export default function SportsAd({
  label = "Advertisement",
  className = "",
  minHeight = 100,
}: SportsAdProps) {
  return (
    <View
      accessibilityLabel="Advertisement"
      className={[
        "w-full overflow-hidden rounded-xl border border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-900",
        className,
      ].join(" ")}
      style={{ minHeight }}
    >
      <View className="flex-1 items-center justify-center px-4 py-6">
        <Text className="text-[10px] font-medium uppercase tracking-wider text-gray-400 dark:text-gray-500">
          {label}
        </Text>
      </View>
    </View>
  );
}