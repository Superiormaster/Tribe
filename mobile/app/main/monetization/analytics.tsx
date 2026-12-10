import React, { useMemo } from "react";

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import Svg, {
  Line,
  Polyline,
} from "react-native-svg";
import { useColorScheme } from "nativewind";

import {
  ArrowLeft,
  BarChart3,
  CircleHelp,
  RefreshCw,
  TrendingDown,
  TrendingUp,
} from "lucide-react-native";

import { useNavigation } from "@/utils/useNavigation";

import { useMonetization } from "@/hooks/monetization/useMonetization";
import { useRevenueChart } from "@/hooks/monetization/useRevenueChart";

import { formatCurrency } from "@/utils/monetization/formatCurrency";

type RevenuePoint = {
  value?: number;
  amount?: number;
  revenue?: number;
  label?: string;
  date?: string;
};

const PERIODS = [
  { label: "7D", value: "7d" },
  { label: "30D", value: "30d" },
  { label: "90D", value: "90d" },
  { label: "1Y", value: "1y" },
];

const METRICS = [
  { label: "Revenue", value: "revenue" },
  { label: "Views", value: "views" },
  { label: "Engagement", value: "engagement" },
];

const CURRENCIES = ["NGN", "USD", "GBP", "EUR"] as const;
type AnalyticsCurrency =
  (typeof CURRENCIES)[number];

function NativeRevenueChart({
  data,
  currency,
}: {
  data: RevenuePoint[];
  currency: AnalyticsCurrency;
}) {
  const width = 340;
  const height = 210;

  const chartWidth = 300;
  const chartHeight = 145;

  const left = 24;
  const top = 20;

  const values = data.map((item) =>
    Number(
      item.value ??
        item.amount ??
        item.revenue ??
        0
    )
  );

  if (!values.length) {
    return (
      <View className="h-[210px] items-center justify-center rounded-2xl border border-gray-200 bg-white dark:border-white/[0.07] dark:bg-[#121212]">
        <BarChart3 size={24} color="#9CA3AF" />
  
        <Text className="mt-3 text-xs text-gray-500 dark:text-white/30">
          No analytics data yet.
        </Text>
      </View>
    );
  }

  const maxValue = Math.max(...values, 1);
  const minValue = Math.min(...values, 0);
  const range = maxValue - minValue || 1;

  const points = values
    .map((value, index) => {
      const x =
        left +
        (index / Math.max(values.length - 1, 1)) *
          chartWidth;

      const y =
        top +
        chartHeight -
        ((value - minValue) / range) *
          chartHeight;

      return `${x},${y}`;
    })
    .join(" ");

  const total = values.reduce(
    (sum, value) => sum + value,
    0
  );
  
  const { colorScheme } = useColorScheme();

  const gridColor =
    colorScheme === "dark"
      ? "rgba(255,255,255,0.06)"
      : "#E5E7EB";

  return (
    <View className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-white/[0.07] dark:bg-[#121212]">
      <View className="mb-3 flex-row items-end justify-between">
        <View>
          <Text className="text-[11px] text-gray-600 dark:text-white/35">
            Revenue
          </Text>

          <Text className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
            {formatCurrency(total, currency)}
          </Text>
        </View>

        <BarChart3 size={18} color="#FFD84D" />
      </View>

      <View className="items-center">
        <Svg width={width} height={height}>
          <Line
            x1={left}
            y1={top}
            x2={left + chartWidth}
            y2={top}
            stroke="rgba(255,255,255,0.06)"
            strokeWidth={1}
          />

          <Line
            x1={left}
            y1={top + chartHeight / 2}
            x2={left + chartWidth}
            y2={top + chartHeight / 2}
            stroke={gridColor}
            strokeWidth={1}
          />

          <Line
            x1={left}
            y1={top + chartHeight}
            x2={left + chartWidth}
            y2={top + chartHeight}
            stroke={gridColor}
            strokeWidth={1}
          />

          <Polyline
            points={points}
            fill="none"
            stroke="#FFD84D"
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </View>
    </View>
  );
}

export default function MonetizationAnalyticsPage() {
  const { back } = useNavigation();

  const {
    currency,
    setCurrency,
  } = useMonetization();

  const currentCurrency: AnalyticsCurrency =
    CURRENCIES.includes(currency as AnalyticsCurrency)
      ? (currency as AnalyticsCurrency)
      : "NGN";

  const {
    data: revenueData,
    period: revenuePeriod,
    metric: revenueMetric,
    loading: revenueLoading,
    error: revenueError,
    setPeriod: setRevenuePeriod,
    setMetric: setRevenueMetric,
    refresh: refreshRevenue,
  } = useRevenueChart({
    currency: currentCurrency,
  });

  const chartData = (
    revenueData?.data ?? []
  ) as RevenuePoint[];

  const analytics = useMemo(() => {
    if (!chartData.length) {
      return {
        total: 0,
        previous: 0,
        change: 0,
        average: 0,
      };
    }

    const values = chartData.map((item) =>
      Number(
        item.value ??
          item.amount ??
          item.revenue ??
          0
      )
    );

    const total = values.reduce(
      (sum, value) => sum + value,
      0
    );

    const midpoint = Math.floor(values.length / 2);

    const currentValues = values.slice(midpoint);
    const previousValues = values.slice(0, midpoint);

    const currentTotal = currentValues.reduce(
      (sum, value) => sum + value,
      0
    );

    const previousTotal = previousValues.reduce(
      (sum, value) => sum + value,
      0
    );

    const change =
      previousTotal > 0
        ? ((currentTotal - previousTotal) /
            previousTotal) *
          100
        : 0;

    return {
      total,
      previous: previousTotal,
      change,
      average: total / values.length,
    };
  }, [chartData]);

  const handleRefresh = async () => {
    await refreshRevenue();
  };

  return (
    <View className="flex-1 bg-gray-100 dark:bg-[#0D0D0D]">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="pb-8"
      >
        {/* Header */}
        <View className="border-b border-gray-200 bg-white px-4 pb-5 pt-5 dark:border-white/[0.07] dark:bg-[#111111]">
          <View className="flex-row items-center justify-between">
            <View className="flex-1 flex-row items-center gap-3">
              <Pressable
                onPress={back}
                accessibilityRole="button"
                accessibilityLabel="Go back"
                className="h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 dark:border-white/[0.08] dark:bg-white/[0.03]"
              >
                <ArrowLeft
                  size={17}
                  color="#6B7280"
                />
              </Pressable>

              <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#FFD84D]/10">
                <BarChart3 size={19} color="#FFD84D" />
              </View>

              <View className="min-w-0 flex-1">
                <Text className="text-lg font-bold text-gray-900 dark:text-white">
                  Earnings Analytics
                </Text>
  
                <Text className="mt-1 text-xs text-gray-500 dark:text-white/35">
                  Track your creator revenue and performance.
                </Text>
              </View>
            </View>

            <Pressable
              onPress={handleRefresh}
              disabled={revenueLoading}
              accessibilityRole="button"
              accessibilityLabel="Refresh analytics"
              accessibilityState={{
                disabled: revenueLoading,
              }}
              className="ml-2 h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 dark:border-white/[0.08] dark:bg-white/[0.03]"
            >
              {revenueLoading ? (
                <ActivityIndicator
                  size="small"
                  color="#FFD84D"
                />
              ) : (
                <RefreshCw
                  size={16}
                  color="#6B7280"
                />
              )}
            </Pressable>
          </View>
        </View>

        <View className="px-4 pt-5">
          {/* Currency */}
          <View className="mb-4">
            <Text className="mb-2 text-xs font-medium text-gray-600 dark:text-white/45">
              Currency
            </Text>

            <View className="flex-row flex-wrap gap-2">
              {CURRENCIES.map((item) => {
                const active = currentCurrency === item;

                return (
                  <Pressable
                    key={item}
                    onPress={() => setCurrency(item)}
                    accessibilityRole="radio"
                    accessibilityState={{
                      selected: active,
                    }}
                    className={[
                      "rounded-xl border px-3 py-2",
                      active
                        ? "border-[#FFD84D]/30 bg-[#FFD84D]/10"
                        : "border-gray-200 bg-white dark:border-white/[0.08] dark:bg-white/[0.03]",
                    ].join(" ")}
                  >
                    <Text
                      className={[
                        "text-[11px] font-semibold",
                        active
                          ? "text-[#FFD84D]"
                          : "text-gray-600 dark:text-white/40",
                      ].join(" ")}
                    >
                      {item}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Summary */}
          <View className="gap-3">
            <View className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-white/[0.07] dark:bg-[#121212]">
              <Text className="text-xs text-gray-600 dark:text-white/35">
                Period revenue
              </Text>
  
              <Text className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                {formatCurrency(analytics.total, currentCurrency)}
              </Text>
  
              <Text className="mt-2 text-[10px] text-gray-500 dark:text-white/25">
                Based on the selected analytics period
              </Text>
            </View>

            <View className="flex-row gap-3">
              <View className="flex-1 rounded-2xl border border-gray-200 bg-white p-4 dark:border-white/[0.07] dark:bg-[#121212]">
                <Text className="text-[11px] text-gray-600 dark:text-white/35">
                  Average per interval
                </Text>

                <Text className="mt-2 text-lg font-bold text-gray-900 dark:text-white">
                  {formatCurrency(
                    analytics.average,
                    currentCurrency
                  )}
                </Text>

                <Text className="mt-2 text-[10px] text-gray-500 dark:text-white/25">
                  Average across displayed data points
                </Text>
              </View>

              <View className="flex-1 rounded-2xl border border-gray-200 bg-white p-4 dark:border-white/[0.07] dark:bg-[#121212]">
                <Text className="text-[11px] text-gray-600 dark:text-white/35">
                  Period change
                </Text>

                <View className="mt-2 flex-row items-center gap-1.5">
                  {analytics.change >= 0 ? (
                    <TrendingUp
                      size={16}
                      color="#34D399"
                    />
                  ) : (
                    <TrendingDown
                      size={16}
                      color="#F87171"
                    />
                  )}

                  <Text
                    className={[
                      "text-lg font-bold",
                      analytics.change >= 0
                        ? "text-emerald-400"
                        : "text-red-400",
                    ].join(" ")}
                  >
                    {analytics.change >= 0 ? "+" : ""}
                    {analytics.change.toFixed(1)}%
                  </Text>
                </View>

                <Text className="mt-2 text-[10px] text-gray-500 dark:text-white/25">
                  Compared with the previous part of this period
                </Text>
              </View>
            </View>
          </View>

          {/* Period */}
          <View className="mt-5">
            <Text className="mb-2 text-xs font-medium text-gray-600 dark:text-white/45">
              Period
            </Text>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerClassName="gap-2"
            >
              {PERIODS.map((item) => {
                const active = revenuePeriod === item.value;

                return (
                  <Pressable
                    key={item.value}
                    onPress={() =>
                      setRevenuePeriod(item.value as any)
                    }
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    className={[
                      "rounded-xl border px-4 py-2.5",
                      active
                        ? "border-[#FFD84D]/30 bg-[#FFD84D]/10"
                        : "border-gray-200 bg-white dark:border-white/[0.08] dark:bg-white/[0.03]",
                    ].join(" ")}
                  >
                    <Text
                      className={[
                        "text-xs font-semibold",
                        active
                          ? "text-[#FFD84D]"
                          : "text-gray-600 dark:text-white/40",
                      ].join(" ")}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* Metric */}
          <View className="mt-5">
            <Text className="mb-2 text-xs font-medium text-gray-600 dark:text-white/45">
              Metric
            </Text>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerClassName="gap-2"
            >
              {METRICS.map((item) => {
                const active = revenueMetric === item.value;

                return (
                  <Pressable
                    key={item.value}
                    onPress={() =>
                      setRevenueMetric(item.value as any)
                    }
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    className={[
                      "rounded-xl border px-4 py-2.5",
                      active
                        ? "border-[#FFD84D]/30 bg-[#FFD84D]/10"
                        : "border-gray-200 bg-white dark:border-white/[0.08] dark:bg-white/[0.03]",
                    ].join(" ")}
                  >
                    <Text
                      className={[
                        "text-xs font-semibold",
                        active
                          ? "text-[#FFD84D]"
                          : "text-gray-600 dark:text-white/40",
                      ].join(" ")}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* Chart */}
          <View className="mt-5">
            {revenueLoading ? (
              <View className="h-[260px] items-center justify-center rounded-2xl border border-gray-200 bg-white dark:border-white/[0.07] dark:bg-[#121212]">
                <ActivityIndicator color="#FFD84D" />
  
                <Text className="mt-3 text-xs text-gray-500 dark:text-white/30">
                  Loading analytics...
                </Text>
              </View>
            ) : revenueError ? (
              <View className="rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-400/10 dark:bg-red-400/[0.04]">
                <CircleHelp size={18} color="#F87171" />
  
                <Text className="mt-3 text-sm font-semibold text-gray-900 dark:text-white">
                  Unable to load analytics
                </Text>
  
                <Text className="mt-1 text-xs leading-5 text-gray-600 dark:text-white/35">
                  {revenueError}
                </Text>
  
                <Pressable
                  onPress={handleRefresh}
                  className="mt-4 self-start rounded-xl bg-[#FFD84D] px-4 py-2.5"
                >
                  <Text className="text-xs font-semibold text-black">
                    Retry
                  </Text>
                </Pressable>
              </View>
            ) : (
              <NativeRevenueChart
                data={chartData}
                currency={currentCurrency}
              />
            )}
          </View>

          {/* Information */}
          <View className="mt-5 flex-row gap-3 rounded-2xl border border-gray-200 bg-white p-4 dark:border-white/[0.07] dark:bg-[#121212]">
            <CircleHelp
              size={17}
              color="#FFD84D"
            />

            <View className="flex-1">
              <Text className="text-sm font-semibold text-gray-900 dark:text-white">
                About your analytics
              </Text>
  
              <Text className="mt-1 text-xs leading-5 text-gray-600 dark:text-white/35">
                Analytics are based on the monetization data
                available for your selected period and currency.
                Revenue figures may change as eligible activity
                is processed and finalized.
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}