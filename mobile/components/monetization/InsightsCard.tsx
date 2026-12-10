import type { ReactNode } from "react";

import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  Clock3,
  DollarSign,
  Eye,
  Lightbulb,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react-native";

import {
  Text,
  View,
} from "react-native";

import type {
  InsightType,
  MonetizationInsight,
} from "@/utils/monetization/types/monetization";

interface InsightCardProps {
  insight: MonetizationInsight;
  className?: string;
}

interface InsightConfig {
  icon: ReactNode;
  label: string;
}

const INSIGHT_CONFIG: Record<InsightType, InsightConfig> = {
  best_posting_time: {
    icon: <Clock3 size={20} />,
    label: "Best posting time",
  },

  highest_paying_tribe: {
    icon: <Users size={20} />,
    label: "Top earning Tribe",
  },

  best_content_type: {
    icon: <BarChart3 size={20} />,
    label: "Best content type",
  },

  best_rpm: {
    icon: <DollarSign size={20} />,
    label: "Best RPM",
  },

  highest_engagement: {
    icon: <Eye size={20} />,
    label: "Highest engagement",
  },
};

function formatValue(
  value: string | number | null | undefined,
  unit?: string | null
) {
  if (value === null || value === undefined) {
    return null;
  }

  return unit ? `${value}${unit}` : String(value);
}

export default function InsightCard({
  insight,
  className = "",
}: InsightCardProps) {
  const config =
    INSIGHT_CONFIG[insight.type] ?? {
      icon: <Lightbulb size={20} />,
      label: "Insight",
    };

  const value = formatValue(
    insight.value,
    insight.unit
  );

  const change = insight.change;

  const hasChange =
    change !== null &&
    change !== undefined &&
    Number.isFinite(change);

  const isPositive = hasChange && change > 0;
  const isNegative = hasChange && change < 0;

  const changeBackground = isPositive
    ? "bg-emerald-50 dark:bg-emerald-400/10"
    : isNegative
      ? "bg-red-50 dark:bg-red-400/10"
      : "bg-gray-100 dark:bg-white/[0.06]";

  const changeText = isPositive
    ? "text-emerald-700 dark:text-emerald-400"
    : isNegative
      ? "text-red-700 dark:text-red-400"
      : "text-gray-500 dark:text-white/50";

  return (
    <View
      className={[
        "relative overflow-hidden",
        "rounded-2xl border border-gray-200 dark:border-white/[0.08]",
        "bg-white p-4 dark:bg-[#121212]",
        className,
      ].join(" ")}
    >
      {/* Subtle Tribe accent */}
      <View
        pointerEvents="none"
        className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-yellow-400/[0.05] dark:bg-[#FFD84D]/[0.04]"
      />

      <View>
        {/* Header */}
        <View className="flex-row items-start justify-between gap-3">
          <View className="flex-1 flex-row items-center gap-3">
            <View className="h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-yellow-50 dark:bg-[#FFD84D]/10">
              {config.icon}
            </View>

            <View className="min-w-0 flex-1">
              <Text className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-white/40">
                {config.label}
              </Text>

              <Text
                numberOfLines={2}
                className="mt-1 text-sm font-semibold text-gray-800 dark:text-white"
              >
                {insight.title}
              </Text>
            </View>
          </View>

          <Sparkles
            size={16}
            color="#CA8A04"
          />
        </View>

        {/* Value */}
        {value && (
          <View className="mt-5">
            <Text
              numberOfLines={2}
              adjustsFontSizeToFit
              className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white"
            >
              {value}
            </Text>
          </View>
        )}

        {/* Description */}
        {insight.description && (
          <Text
            numberOfLines={3}
            className="mt-2 text-sm leading-5 text-gray-600 dark:text-white/45"
          >
            {insight.description}
          </Text>
        )}

        {/* Change */}
        {hasChange && (
          <View className="mt-4 flex-row flex-wrap items-center gap-2">
            <View
              className={[
                "flex-row items-center gap-1 rounded-lg px-2 py-1",
                changeBackground,
              ].join(" ")}
            >
              {isPositive ? (
                <ArrowUp
                  size={14}
                  color="#059669"
                />
              ) : isNegative ? (
                <ArrowDown
                  size={14}
                  color="#DC2626"
                />
              ) : (
                <TrendingUp
                  size={14}
                  color="#9CA3AF"
                />
              )}

              <Text
                className={[
                  "text-xs font-semibold",
                  changeText,
                ].join(" ")}
              >
                {Math.abs(change).toFixed(1)}%
              </Text>
            </View>

            <Text className="text-xs text-gray-400 dark:text-white/30">
              compared with previous period
            </Text>
          </View>
        )}

        {/* Bottom accent */}
        <View className="mt-5 h-px w-full bg-gray-200 dark:bg-white/[0.06]" />

        <View className="mt-3 flex-row items-center gap-2">
          <Lightbulb
            size={14}
            color="#CA8A04"
          />

          <Text className="text-xs text-gray-400 dark:text-white/30">
            Tribe creator insight
          </Text>
        </View>
      </View>
    </View>
  );
}