import {
  BarChart3,
  ChevronDown,
  TrendingDown,
  TrendingUp,
} from "lucide-react-native";
import {
  useMemo,
  useState,
} from "react";
import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
} from "react-native";
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Line,
  Polygon,
  Polyline,
  Stop,
} from "react-native-svg";

import { formatCurrency } from "@/utils/monetization/formatCurrency";

import type {
  RevenueChartPoint,
  MonetizationCurrency,
  RevenuePeriod,
  ChartMetric,
} from "@/utils/monetization/types/monetization";

export interface RevenueChartProps {
  data: RevenueChartPoint[];

  currency?: MonetizationCurrency;

  title?: string;
  subtitle?: string;

  loading?: boolean;
  error?: string | null;

  period?: RevenuePeriod;
  onPeriodChange?: (
    period: RevenuePeriod
  ) => void;

  onRetry?: () => void | Promise<void>;

  metric?: ChartMetric;
  onMetricChange?: (
    metric: ChartMetric
  ) => void;

  showSummary?: boolean;
  showTooltip?: boolean;

  className?: string;
}

const PERIODS = [
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "90d", label: "3 months" },
  { value: "1y", label: "1 year" },
] as const;

function formatShortDate(
  date: string,
  period: RevenueChartProps["period"]
) {
  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return date;
  }

  if (period === "1y") {
    return new Intl.DateTimeFormat(
      "en-NG",
      {
        month: "short",
      }
    ).format(parsed);
  }

  return new Intl.DateTimeFormat(
    "en-NG",
    {
      day: "numeric",
      month: "short",
    }
  ).format(parsed);
}

function formatTooltipDate(date: string) {
  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return date;
  }

  return new Intl.DateTimeFormat(
    "en-NG",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
    }
  ).format(parsed);
}

function getNiceStep(
  maxValue: number
) {
  if (maxValue <= 0) {
    return 1;
  }

  const roughStep = maxValue / 4;

  const magnitude =
    10 **
    Math.floor(
      Math.log10(roughStep)
    );

  const normalized =
    roughStep / magnitude;

  let niceNormalized = 1;

  if (normalized <= 1) {
    niceNormalized = 1;
  } else if (normalized <= 2) {
    niceNormalized = 2;
  } else if (normalized <= 5) {
    niceNormalized = 5;
  } else {
    niceNormalized = 10;
  }

  return niceNormalized * magnitude;
}

function formatAxisValue(
  value: number,
  currency: string
) {
  const symbol =
    currency === "NGN"
      ? "₦"
      : currency === "USD"
        ? "$"
        : currency === "GBP"
          ? "£"
          : currency === "EUR"
            ? "€"
            : currency;

  if (Math.abs(value) >= 1_000_000) {
    return `${symbol}${(
      value / 1_000_000
    ).toFixed(
      value % 1_000_000 === 0 ? 0 : 1
    )}M`;
  }

  if (Math.abs(value) >= 1_000) {
    return `${symbol}${(
      value / 1_000
    ).toFixed(
      value % 1_000 === 0 ? 0 : 1
    )}K`;
  }

  return `${symbol}${Math.round(value)}`;
}

function ChartSkeleton() {
  return (
    <View>
      <View className="mb-5 flex-row items-end justify-between gap-4">
        <View>
          <View className="h-7 w-32 rounded bg-white/[0.07]" />

          <View className="mt-2 h-3 w-24 rounded bg-white/[0.05]" />
        </View>

        <View className="h-9 w-24 rounded-xl bg-white/[0.06]" />
      </View>

      <View className="h-[260px] rounded-xl bg-white/[0.025]" />
    </View>
  );
}

function PeriodSelector({
  value,
  onChange,
}: {
  value: RevenuePeriod;
  onChange: (value: RevenuePeriod) => void;
}) {
  const [open, setOpen] = useState(false);

  const selected =
    PERIODS.find(
      (item) => item.value === value
    ) ?? PERIODS[2];

  return (
    <View className="relative z-50">
      <Pressable
        onPress={() =>
          setOpen((current) => !current)
        }
        className="h-9 min-w-[110px] flex-row items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-white/[0.025] px-3 active:border-[#FFD84D]/30"
        accessibilityRole="button"
        accessibilityLabel="Revenue period"
      >
        <Text className="text-xs font-medium text-white/60">
          {selected.label}
        </Text>

        <ChevronDown
          size={14}
          color="rgba(255,255,255,0.3)"
          style={{
            transform: [
              {
                rotate: open
                  ? "180deg"
                  : "0deg",
              },
            ],
          }}
        />
      </Pressable>

      {open && (
        <View className="absolute right-0 top-11 z-50 min-w-[150px] overflow-hidden rounded-xl border border-white/[0.08] bg-[#1b1b1b] p-1.5 shadow-2xl">
          {PERIODS.map((item) => {
            const active =
              item.value === value;

            return (
              <Pressable
                key={item.value}
                onPress={() => {
                  onChange(item.value);
                  setOpen(false);
                }}
                className={[
                  "rounded-lg px-3 py-2.5",
                  active
                    ? "bg-[#FFD84D]/10"
                    : "active:bg-white/[0.05]",
                ].join(" ")}
              >
                <Text
                  className={[
                    "text-xs font-medium",
                    active
                      ? "text-[#FFD84D]"
                      : "text-white/60",
                  ].join(" ")}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

export default function RevenueChart({
  data,
  currency = "NGN",
  title = "Revenue",
  subtitle = "Your earnings over time",
  loading = false,
  error = null,
  period = "30d",
  onPeriodChange,
  metric = "revenue",
  onMetricChange,
  onRetry,
  showSummary = true,
  showTooltip = true,
  className = "",
}: RevenueChartProps) {
  const [internalPeriod, setInternalPeriod] =
    useState<RevenuePeriod>(period);

  const [hoveredIndex, setHoveredIndex] =
    useState<number | null>(null);

  /*
   * Kept for API compatibility.
   * Metric selection is handled by the parent/data source.
   */
  void metric;
  void onMetricChange;

  const activePeriod =
    onPeriodChange
      ? period
      : internalPeriod;

  const handlePeriodChange = (
    value: RevenuePeriod
  ) => {
    setInternalPeriod(value);
    onPeriodChange?.(value);
  };

  const chartData = useMemo(() => {
    return data
      .map((item) => ({
        ...item,
        amount:
          Number(item.amount) || 0,
      }))
      .sort(
        (a, b) =>
          new Date(a.date).getTime() -
          new Date(b.date).getTime()
      );
  }, [data]);

  const summary = useMemo(() => {
    const total = chartData.reduce(
      (sum, item) =>
        sum + item.amount,
      0
    );

    if (chartData.length < 2) {
      return {
        total,
        change: 0,
        positive: true,
      };
    }

    const midpoint = Math.floor(
      chartData.length / 2
    );

    const previous = chartData
      .slice(0, midpoint)
      .reduce(
        (sum, item) =>
          sum + item.amount,
        0
      );

    const current = chartData
      .slice(midpoint)
      .reduce(
        (sum, item) =>
          sum + item.amount,
        0
      );

    const change =
      previous === 0
        ? current > 0
          ? 100
          : 0
        : ((current - previous) /
            previous) *
          100;

    return {
      total,
      change,
      positive: change >= 0,
    };
  }, [chartData]);

  const chart = useMemo(() => {
    if (!chartData.length) {
      return {
        maxValue: 1,
        step: 1,
        points: "",
        areaPoints: "",
        coordinates: [],
        labels: [],
      };
    }

    const rawMax = Math.max(
      ...chartData.map(
        (item) => item.amount
      ),
      0
    );

    const step = getNiceStep(rawMax);

    const maxValue =
      Math.max(
        step * 4,
        Math.ceil(
          rawMax / step
        ) * step
      ) || 1;

    const width = 1000;
    const height = 300;

    const horizontalPadding = 25;
    const verticalPadding = 20;

    const graphWidth =
      width -
      horizontalPadding * 2;

    const graphHeight =
      height -
      verticalPadding * 2;

    const coordinates =
      chartData.map(
        (item, index) => {
          const x =
            chartData.length === 1
              ? width / 2
              : horizontalPadding +
                (index /
                  (chartData.length -
                    1)) *
                  graphWidth;

          const y =
            verticalPadding +
            graphHeight -
            (item.amount /
              maxValue) *
              graphHeight;

          return {
            x,
            y,
            item,
          };
        }
      );

    const points = coordinates
      .map(
        (point) =>
          `${point.x},${point.y}`
      )
      .join(" ");

    const first = coordinates[0];

    const last =
      coordinates[
        coordinates.length - 1
      ];

    const areaPoints = [
      `${first.x},${height - verticalPadding}`,
      ...coordinates.map(
        (point) =>
          `${point.x},${point.y}`
      ),
      `${last.x},${height - verticalPadding}`,
    ].join(" ");

    const labels =
      chartData.length <= 7
        ? chartData
        : chartData.filter(
            (_, index) => {
              const interval =
                Math.ceil(
                  chartData.length /
                    6
                );

              return (
                index === 0 ||
                index ===
                  chartData.length - 1 ||
                index % interval ===
                  0
              );
            }
          );

    return {
      maxValue,
      step,
      points,
      areaPoints,
      coordinates,
      labels,
    };
  }, [chartData]);

  if (loading) {
    return (
      <View
        className={[
          "w-full overflow-hidden rounded-2xl",
          "border border-white/[0.08]",
          "bg-[#121212]",
          "p-5",
          className,
        ].join(" ")}
      >
        <ChartSkeleton />
      </View>
    );
  }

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
      <View className="border-b border-white/[0.07] p-4">
        <View className="flex-row items-start justify-between gap-4">
          <View className="min-w-0 flex-1">
            <View className="flex-row items-center gap-2">
              <View className="h-9 w-9 items-center justify-center rounded-xl bg-[#FFD84D]/10">
                <BarChart3
                  size={16}
                  color="#FFD84D"
                />
              </View>

              <View className="min-w-0 flex-1">
                <Text className="text-base font-semibold text-white">
                  {title}
                </Text>

                <Text className="mt-1 text-xs text-white/40">
                  {subtitle}
                </Text>
              </View>
            </View>

            {showSummary &&
              !error &&
              chartData.length > 0 && (
                <View className="mt-5">
                  <Text className="text-[10px] font-medium uppercase tracking-wide text-white/30">
                    Total revenue
                  </Text>

                  <View className="mt-1 flex-row flex-wrap items-center gap-3">
                    <Text className="text-2xl font-bold tracking-tight text-white">
                      {formatCurrency(
                        summary.total,
                        currency
                      )}
                    </Text>

                    <View
                      className={[
                        "flex-row items-center gap-1 rounded-lg px-2 py-1",
                        summary.positive
                          ? "bg-emerald-400/10"
                          : "bg-red-400/10",
                      ].join(" ")}
                    >
                      {summary.positive ? (
                        <TrendingUp
                          size={12}
                          color="#34d399"
                        />
                      ) : (
                        <TrendingDown
                          size={12}
                          color="#f87171"
                        />
                      )}

                      <Text
                        className={[
                          "text-[10px] font-semibold",
                          summary.positive
                            ? "text-emerald-400"
                            : "text-red-400",
                        ].join(" ")}
                      >
                        {Math.abs(
                          summary.change
                        ).toFixed(1)}
                        %
                      </Text>
                    </View>
                  </View>
                </View>
              )}
          </View>

          {/* Period selector */}
          <PeriodSelector
            value={activePeriod}
            onChange={handlePeriodChange}
          />
        </View>
      </View>

      {/* Error */}
      {error && (
        <View className="items-center justify-center px-5 py-14">
          <View className="h-12 w-12 items-center justify-center rounded-2xl bg-red-400/10">
            <TrendingDown
              size={20}
              color="#f87171"
            />
          </View>

          <Text className="mt-4 text-sm font-semibold text-white">
            Unable to load revenue
          </Text>

          <Text className="mt-1.5 max-w-sm text-center text-xs leading-5 text-white/40">
            {error}
          </Text>

          {onRetry && (
            <Pressable
              onPress={() => void onRetry()}
              className="mt-4 rounded-lg bg-[#FFD84D]/10 px-3 py-2 active:bg-[#FFD84D]/15"
            >
              <Text className="text-xs font-semibold text-[#FFD84D]">
                Try again
              </Text>
            </Pressable>
          )}
        </View>
      )}

      {/* Empty */}
      {!error &&
        chartData.length === 0 && (
          <View className="items-center justify-center px-5 py-14">
            <View className="h-14 w-14 items-center justify-center rounded-2xl bg-[#FFD84D]/10">
              <BarChart3
                size={24}
                color="#FFD84D"
              />
            </View>

            <Text className="mt-4 text-sm font-semibold text-white">
              No revenue data yet
            </Text>

            <Text className="mt-1.5 max-w-sm text-center text-xs leading-5 text-white/40">
              Your earnings will appear here as
              your content starts generating
              revenue.
            </Text>
          </View>
        )}

      {/* Chart */}
      {!error &&
        chartData.length > 0 && (
          <View className="p-4">
            <View className="relative h-[270px] w-full">
              {/* Y-axis */}
              <View className="absolute bottom-5 left-0 top-0 w-12 justify-between">
                {[4, 3, 2, 1, 0].map(
                  (multiplier) => (
                    <Text
                      key={multiplier}
                      className="text-[9px] text-white/25"
                    >
                      {formatAxisValue(
                        chart.maxValue *
                          (multiplier /
                            4),
                        currency
                      )}
                    </Text>
                  )
                )}
              </View>

              {/* SVG Chart */}
              <View className="absolute bottom-5 left-12 right-0 top-0">
                <Svg
                  viewBox="0 0 1000 300"
                  preserveAspectRatio="none"
                  width="100%"
                  height="100%"
                >
                  <Defs>
                    <LinearGradient
                      id="tribeRevenueGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <Stop
                        offset="0%"
                        stopColor="#FFD84D"
                        stopOpacity={0.22}
                      />

                      <Stop
                        offset="100%"
                        stopColor="#FFD84D"
                        stopOpacity={0}
                      />
                    </LinearGradient>
                  </Defs>

                  {/* Grid */}
                  {[0, 1, 2, 3, 4].map(
                    (line) => {
                      const y =
                        20 +
                        ((300 - 40) *
                          line) /
                          4;

                      return (
                        <Line
                          key={line}
                          x1="25"
                          x2="975"
                          y1={y}
                          y2={y}
                          stroke="rgba(255,255,255,0.055)"
                          strokeWidth="1"
                        />
                      );
                    }
                  )}

                  {/* Area */}
                  <Polygon
                    points={chart.areaPoints}
                    fill="url(#tribeRevenueGradient)"
                  />

                  {/* Line */}
                  <Polyline
                    points={chart.points}
                    fill="none"
                    stroke="#FFD84D"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Points */}
                  {chart.coordinates.map(
                    (
                      point,
                      index
                    ) => {
                      const active =
                        hoveredIndex ===
                        index;

                      return (
                        <Circle
                          key={`${point.item.date}-${index}`}
                          cx={point.x}
                          cy={point.y}
                          r={
                            active
                              ? 6
                              : 4
                          }
                          fill="#121212"
                          stroke="#FFD84D"
                          strokeWidth={
                            active
                              ? 3
                              : 2
                          }
                          onPress={() => {
                            if (
                              showTooltip
                            ) {
                              setHoveredIndex(
                                active
                                  ? null
                                  : index
                              );
                            }
                          }}
                        />
                      );
                    }
                  )}
                </Svg>

                {/* Tooltip */}
                {showTooltip &&
                  hoveredIndex !==
                    null &&
                  chart.coordinates[
                    hoveredIndex
                  ] && (
                    <View
                      className="absolute z-10 min-w-[145px] -translate-x-1/2 -translate-y-full rounded-xl border border-white/[0.08] bg-[#1b1b1b] px-3 py-2.5 shadow-2xl"
                      style={{
                        left: `${(chart.coordinates[hoveredIndex].x / 1000) * 100}%`,
                        top: `${(chart.coordinates[hoveredIndex].y / 300) * 100}%`,
                      }}
                    >
                      <Text className="text-[10px] text-white/35">
                        {formatTooltipDate(
                          chart
                            .coordinates[
                              hoveredIndex
                            ].item.date
                        )}
                      </Text>

                      <Text className="mt-1 text-sm font-semibold text-white">
                        {formatCurrency(
                          chart
                            .coordinates[
                              hoveredIndex
                            ].item.amount,
                          currency
                        )}
                      </Text>
                    </View>
                  )}
              </View>

              {/* X-axis */}
              <View className="absolute bottom-0 left-12 right-0 flex-row items-center justify-between">
                {chart.labels.map(
                  (item, index) => (
                    <Text
                      key={`${item.date}-${index}`}
                      numberOfLines={1}
                      className="max-w-[70px] text-[9px] text-white/25"
                    >
                      {formatShortDate(
                        item.date,
                        activePeriod
                      )}
                    </Text>
                  )
                )}
              </View>
            </View>

            {/* Mobile tooltip dismissal */}
            {hoveredIndex !== null &&
              showTooltip && (
                <Pressable
                  onPress={() =>
                    setHoveredIndex(null)
                  }
                  className="mt-2 self-center"
                >
                  <Text className="text-[10px] text-white/25">
                    Tap the chart point again
                    to hide details
                  </Text>
                </Pressable>
              )}
          </View>
        )}
    </View>
  );
}