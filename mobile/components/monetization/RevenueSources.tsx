import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Coins,
  Gift,
  MessageCircle,
  Share2,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react-native";

import { formatCurrency, CurrencyCode } from "@/utils/monetization/formatCurrency";

import type {
  RevenueSource,
  RevenueSourceKey,
} from "@/utils/monetization/types/monetization";

import { Pressable, Text, View } from "react-native";

interface RevenueSourcesProps {
  sources: RevenueSource[];
  currency?: CurrencyCode;
  loading?: boolean;
  error?: string | null;
  showPercentages?: boolean;
  onViewSource?: (source: RevenueSource) => void;
  className?: string;
}

const SOURCE_CONFIG: Record<
  RevenueSourceKey,
  {
    label: string;
    icon: typeof Coins;
  }
> = {
  ads: {
    label: "Ads",
    icon: BarChart3,
  },

  subscriptions: {
    label: "Subscriptions",
    icon: Users,
  },

  tips: {
    label: "Tips",
    icon: Coins,
  },

  rewards: {
    label: "Rewards",
    icon: Gift,
  },

  sponsorship: {
    label: "Sponsorship",
    icon: Sparkles,
  },

  content: {
    label: "Content",
    icon: Play,
  },

  other: {
    label: "Other",
    icon: Share2,
  },
};

function getSourceConfig(key: RevenueSourceKey) {
  return SOURCE_CONFIG[key];
}

function formatPercentage(value: number) {
  if (!Number.isFinite(value)) {
    return "0%";
  }

  if (value >= 100) {
    return "100%";
  }

  return `${Math.max(0, value).toFixed(
    value % 1 === 0 ? 0 : 1
  )}%`;
}

function SourceSkeleton() {
  return (
    <View className="flex-row items-center gap-3">
      <View className="h-10 w-10 rounded-xl bg-white/[0.06]" />

      <View className="min-w-0 flex-1">
        <View className="h-3 w-24 rounded bg-white/[0.07]" />

        <View className="mt-2 h-2.5 w-full max-w-[180px] rounded bg-white/[0.05]" />
      </View>

      <View className="h-3 w-16 rounded bg-white/[0.07]" />
    </View>
  );
}

export default function RevenueSources({
  sources,
  currency = "NGN",
  loading = false,
  error = null,
  showPercentages = true,
  onViewSource,
  className = "",
}: RevenueSourcesProps) {
  const totalRevenue = sources.reduce(
    (total, source) =>
      total + Number(source.amount ?? 0),
    0
  );

  const calculatedSources = sources.map(
    (source) => {
      const amount = Number(source.amount ?? 0);

      const percentage =
        source.percentage !== undefined &&
        source.percentage !== null
          ? Number(source.percentage)
          : totalRevenue > 0
            ? (amount / totalRevenue) * 100
            : 0;

      return {
        ...source,
        amount,
        percentage,
      };
    }
  );

  const sortedSources = [
    ...calculatedSources,
  ].sort(
    (a, b) => b.amount - a.amount
  );

  return (
    <View
      className={[
        "w-full overflow-hidden rounded-2xl",
        "border border-white/[0.08]",
        "bg-[#121212]",
        className,
      ].join(" ")}
    >
      {/* Header */}
      <View className="flex-row items-start justify-between gap-4 border-b border-white/[0.07] px-4 py-4">
        <View className="flex-1">
          <View className="flex-row items-center gap-2">
            <View className="h-9 w-9 items-center justify-center rounded-xl bg-[#FFD84D]/10">
              <TrendingUp
                size={16}
                color="#FFD84D"
              />
            </View>

            <View className="min-w-0 flex-1">
              <Text className="text-base font-semibold text-white">
                Revenue sources
              </Text>

              <Text className="mt-1 text-xs text-white/40">
                Where your Tribe earnings come from
              </Text>
            </View>
          </View>
        </View>

        {!loading &&
          !error &&
          sources.length > 0 && (
            <View className="shrink-0 items-end">
              <Text className="text-[10px] uppercase tracking-wide text-white/30">
                Total revenue
              </Text>

              <Text className="mt-1 text-sm font-semibold text-[#FFD84D]">
                {formatCurrency(
                  totalRevenue,
                  currency
                )}
              </Text>
            </View>
          )}
      </View>

      {/* Error */}
      {error && !loading && (
        <View className="items-center px-5 py-10">
          <View className="h-11 w-11 items-center justify-center rounded-xl bg-red-400/10">
            <ArrowDownRight
              size={20}
              color="#f87171"
            />
          </View>

          <Text className="mt-3 text-center text-sm font-semibold text-white">
            Unable to load revenue sources
          </Text>

          <Text className="mt-1.5 max-w-sm text-center text-xs leading-5 text-white/40">
            {error}
          </Text>
        </View>
      )}

      {/* Loading */}
      {loading && (
        <View className="gap-5 p-4">
          {Array.from({ length: 5 }).map(
            (_, index) => (
              <SourceSkeleton key={index} />
            )
          )}
        </View>
      )}

      {/* Empty */}
      {!loading &&
        !error &&
        sources.length === 0 && (
          <View className="items-center justify-center px-5 py-12">
            <View className="h-14 w-14 items-center justify-center rounded-2xl bg-[#FFD84D]/10">
              <Coins
                size={24}
                color="#FFD84D"
              />
            </View>

            <Text className="mt-4 text-center text-sm font-semibold text-white">
              No revenue data yet
            </Text>

            <Text className="mt-1.5 max-w-sm text-center text-xs leading-5 text-white/40">
              Once your content starts generating
              earnings, you'll see the revenue sources
              here.
            </Text>
          </View>
        )}

      {/* Sources */}
      {!loading &&
        !error &&
        sortedSources.length > 0 && (
          <View>
            {sortedSources.map(
              (source, index) => {
                const config = getSourceConfig(
                  source.key
                );

                const Icon = config.icon;

                const isTopSource =
                  index === 0 &&
                  source.amount > 0;

                const growth =
                  source.growth !== undefined
                    ? Number(source.growth)
                    : null;

                const handlePress = () => {
                  onViewSource?.(source);
                };

                return (
                  <View
                    key={source.id}
                    className={[
                      "border-b border-white/[0.05]",
                      index ===
                        sortedSources.length - 1
                        ? "border-b-0"
                        : "",
                    ].join(" ")}
                  >
                    <Pressable
                      onPress={handlePress}
                      disabled={!onViewSource}
                      className={[
                        "w-full px-4 py-4",
                        onViewSource
                          ? "active:bg-white/[0.025]"
                          : "",
                      ].join(" ")}
                    >
                      <View className="flex-row items-center gap-3">
                        {/* Icon */}
                        <View
                          className={[
                            "h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                            isTopSource
                              ? "bg-[#FFD84D]/15"
                              : "bg-white/[0.05]",
                          ].join(" ")}
                        >
                          <Icon
                            size={16}
                            color={
                              isTopSource
                                ? "#FFD84D"
                                : "rgba(255,255,255,0.4)"
                            }
                          />
                        </View>

                        {/* Details */}
                        <View className="min-w-0 flex-1">
                          <View className="flex-row items-center gap-2">
                            <Text
                              numberOfLines={1}
                              className="flex-1 text-sm font-medium text-white"
                            >
                              {source.name ||
                                config.label}
                            </Text>

                            {isTopSource && (
                              <View className="rounded-md bg-[#FFD84D]/10 px-1.5 py-0.5">
                                <Text className="text-[9px] font-semibold text-[#FFD84D]">
                                  Top source
                                </Text>
                              </View>
                            )}
                          </View>

                          {source.description && (
                            <Text
                              numberOfLines={1}
                              className="mt-1 text-xs text-white/30"
                            >
                              {source.description}
                            </Text>
                          )}

                          {/* Progress */}
                          <View className="mt-3 flex-row items-center gap-2">
                            <View className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                              <View
                                className="h-full rounded-full bg-[#FFD84D]"
                                style={{
                                  width: `${Math.min(
                                    100,
                                    Math.max(
                                      0,
                                      source.percentage
                                    )
                                  )}%`,
                                }}
                              />
                            </View>

                            {showPercentages && (
                              <Text className="w-10 text-right text-[10px] font-medium text-white/35">
                                {formatPercentage(
                                  source.percentage
                                )}
                              </Text>
                            )}
                          </View>
                        </View>

                        {/* Amount */}
                        <View className="shrink-0 items-end">
                          <Text className="text-sm font-semibold text-white">
                            {formatCurrency(
                              source.amount,
                              source.currency ??
                                currency
                            )}
                          </Text>

                          {growth !== null &&
                            Number.isFinite(
                              growth
                            ) && (
                              <View className="mt-1 flex-row items-center gap-0.5">
                                {growth > 0 ? (
                                  <ArrowUpRight
                                    size={12}
                                    color="#34d399"
                                  />
                                ) : growth < 0 ? (
                                  <ArrowDownRight
                                    size={12}
                                    color="#f87171"
                                  />
                                ) : null}

                                <Text
                                  className={[
                                    "text-[10px] font-medium",
                                    growth > 0
                                      ? "text-emerald-400"
                                      : growth < 0
                                        ? "text-red-400"
                                        : "text-white/30",
                                  ].join(" ")}
                                >
                                  {Math.abs(
                                    growth
                                  ).toFixed(1)}
                                  %
                                </Text>
                              </View>
                            )}
                        </View>
                      </View>
                    </Pressable>
                  </View>
                );
              }
            )}
          </View>
        )}

      {/* Footer */}
      {!loading &&
        !error &&
        sortedSources.length > 0 && (
          <View className="border-t border-white/[0.06] px-4 py-3">
            <View className="flex-row items-center justify-between gap-3">
              <Text className="text-[10px] text-white/25">
                Revenue distribution
              </Text>

              <Text className="text-[10px] font-medium text-white/40">
                {sortedSources.length}{" "}
                {sortedSources.length === 1
                  ? "source"
                  : "sources"}
              </Text>
            </View>
          </View>
        )}
    </View>
  );
}