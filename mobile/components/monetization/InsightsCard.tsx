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
import { Text, View } from "react-native";

import type {
  InsightType,
  MonetizationInsight,
} from "@/utils/monetization/types/monetization";

interface InsightCardProps {
  insight: MonetizationInsight;
  className?: string;
}

interface InsightConfig {
  icon: React.ReactNode;
  label: string;
}

const INSIGHT_CONFIG: Record<InsightType, InsightConfig> = {
  best_posting_time: {
    icon: <Clock3 size={20} color="#FFD84D" />,
    label: "Best posting time",
  },

  highest_paying_tribe: {
    icon: <Users size={20} color="#FFD84D" />,
    label: "Top earning Tribe",
  },

  best_content_type: {
    icon: <BarChart3 size={20} color="#FFD84D" />,
    label: "Best content type",
  },

  best_rpm: {
    icon: <DollarSign size={20} color="#FFD84D" />,
    label: "Best RPM",
  },

  highest_engagement: {
    icon: <Eye size={20} color="#FFD84D" />,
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
    INSIGHT_CONFIG[insight.type] ??
    {
      icon: <Lightbulb size={20} color="#FFD84D" />,
      label: "Insight",
    };

  const value = formatValue(insight.value, insight.unit);

  const change = insight.change;

  const hasChange =
    change !== null &&
    change !== undefined &&
    Number.isFinite(change);

  const isPositive = hasChange && change > 0;
  const isNegative = hasChange && change < 0;

  return (
    <View
      className={[
        "relative overflow-hidden",
        "rounded-2xl border border-white/[0.08]",
        "bg-[#121212]",
        "p-4",
        className,
      ].join(" ")}
    >
      {/* Subtle Tribe accent */}
      <View className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-[#FFD84D]/[0.04]" />

      <View className="relative">
        {/* Header */}
        <View className="flex-row items-start justify-between gap-3">
          <View className="min-w-0 flex-1 flex-row items-center gap-3">
            <View className="h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFD84D]/10">
              {config.icon}
            </View>

            <View className="min-w-0 flex-1">
              <Text className="text-xs font-medium uppercase tracking-wide text-white/40">
                {config.label}
              </Text>

              <Text
                numberOfLines={2}
                className="mt-1 text-sm font-semibold text-white"
              >
                {insight.title}
              </Text>
            </View>
          </View>

          <Sparkles
            size={16}
            color="rgba(255,216,77,0.6)"
          />
        </View>

        {/* Value */}
        {value && (
          <View className="mt-5">
            <Text className="text-2xl font-bold tracking-tight text-white">
              {value}
            </Text>
          </View>
        )}

        {/* Description */}
        {insight.description && (
          <Text
            numberOfLines={3}
            className="mt-2 text-sm leading-5 text-white/45"
          >
            {insight.description}
          </Text>
        )}

        {/* Change */}
        {hasChange && (
          <View className="mt-4 flex-row items-center gap-2">
            <View
              className={[
                "flex-row items-center gap-1 rounded-lg px-2 py-1",
                isPositive
                  ? "bg-emerald-400/10"
                  : isNegative
                    ? "bg-red-400/10"
                    : "bg-white/[0.06]",
              ].join(" ")}
            >
              {isPositive ? (
                <ArrowUp
                  size={14}
                  color="#34d399"
                />
              ) : isNegative ? (
                <ArrowDown
                  size={14}
                  color="#f87171"
                />
              ) : (
                <TrendingUp
                  size={14}
                  color="rgba(255,255,255,0.5)"
                />
              )}

              <Text
                className={[
                  "text-xs font-semibold",
                  isPositive
                    ? "text-emerald-400"
                    : isNegative
                      ? "text-red-400"
                      : "text-white/50",
                ].join(" ")}
              >
                {Math.abs(change).toFixed(1)}%
              </Text>
            </View>

            <Text className="flex-1 text-xs text-white/30">
              compared with previous period
            </Text>
          </View>
        )}

        {/* Bottom accent */}
        <View className="mt-5 h-px w-full bg-white/[0.06]" />

        <View className="mt-3 flex-row items-center gap-2">
          <Lightbulb
            size={14}
            color="rgba(255,216,77,0.6)"
          />

          <Text className="text-xs text-white/30">
            Tribe creator insight
          </Text>
        </View>
      </View>
    </View>
  );
}