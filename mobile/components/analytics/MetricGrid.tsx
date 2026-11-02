import React from "react";
import { View } from "react-native";

import MetricCard from "./MetricCard";
import { MetricCard as MetricCardType } from "@/hooks/analytics/types";

interface Props {
  metrics: MetricCardType[];
  onSelect?: (metric: MetricCardType) => void;
}

export default function MetricGrid({
  metrics,
  onSelect,
}: Props) {
  if (!metrics.length) return null;

  return (
    <View className="flex-row flex-wrap gap-4">
      {metrics.map((metric, index) => (
        <View
          key={metric.id}
          className="w-[47%]"
        >
          <MetricCard
            metric={metric}
            index={index}
            onClick={() => onSelect?.(metric)}
          />
        </View>
      ))}
    </View>
  );
}