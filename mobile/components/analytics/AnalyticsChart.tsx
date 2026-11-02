import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  Text,
  View,
} from "react-native";
import Svg, {
  Area,
  Circle,
  Defs,
  G,
  Line,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from "react-native-svg";

import AnalyticsTooltip from "./AnalyticsTooltip";

import { ChartPoint, ChartType } from "@/hooks/analytics/types";

interface AnalyticsChartProps {
  data: ChartPoint[];
  type?: ChartType;
  color?: string;
  height?: number;
  loading?: boolean;
  formatter?: (value: number) => string;
}

const SCREEN_WIDTH = Dimensions.get("window").width;

export default function AnalyticsChart({
  data,
  type = "line",
  color = "#3B82F6",
  height = 340,
  loading = false,
  formatter = (value) =>
    new Intl.NumberFormat("en", {
      notation: "compact",
    }).format(value),
}: AnalyticsChartProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [chartWidth, setChartWidth] = useState(
    Math.max(SCREEN_WIDTH - 48, 280)
  );

  const chartHeight = Math.max(height - 40, 220);

  const padding = {
    top: 20,
    right: 16,
    bottom: 40,
    left: 46,
  };

  const innerWidth =
    chartWidth - padding.left - padding.right;

  const innerHeight =
    chartHeight - padding.top - padding.bottom;

  const values = useMemo(
    () => data.map((point) => Number(point.value) || 0),
    [data]
  );

  const maxValue = useMemo(() => {
    if (!values.length) return 1;

    const max = Math.max(...values);

    return max <= 0 ? 1 : max;
  }, [values]);

  const minValue = useMemo(() => {
    if (!values.length) return 0;

    const min = Math.min(...values);

    return min >= 0 ? 0 : min;
  }, [values]);

  const valueRange = Math.max(maxValue - minValue, 1);

  const getX = (index: number) => {
    if (data.length <= 1) {
      return padding.left + innerWidth / 2;
    }

    return (
      padding.left +
      (index / (data.length - 1)) * innerWidth
    );
  };

  const getY = (value: number) => {
    return (
      padding.top +
      innerHeight -
      ((value - minValue) / valueRange) * innerHeight
    );
  };

  const points = useMemo(
    () =>
      data.map((point, index) => ({
        x: getX(index),
        y: getY(Number(point.value) || 0),
        value: Number(point.value) || 0,
        label: point.label,
      })),
    [
      data,
      chartWidth,
      chartHeight,
      innerWidth,
      innerHeight,
      maxValue,
      minValue,
      valueRange,
    ]
  );

  const linePath = useMemo(() => {
    if (!points.length) return "";

    return points
      .map(
        (point, index) =>
          `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`
      )
      .join(" ");
  }, [points]);

  const areaPath = useMemo(() => {
    if (!points.length) return "";

    const bottom = padding.top + innerHeight;

    return [
      `M ${points[0].x} ${bottom}`,
      ...points.map(
        (point, index) =>
          `${index === 0 ? "L" : "L"} ${point.x} ${point.y}`
      ),
      `L ${points[points.length - 1].x} ${bottom}`,
      "Z",
    ].join(" ");
  }, [points, innerHeight]);

  const barWidth = useMemo(() => {
    if (!data.length) return 0;

    const available =
      innerWidth / data.length;

    return Math.max(
      Math.min(available * 0.65, 42),
      8
    );
  }, [data.length, innerWidth]);

  useEffect(() => {
    setSelectedIndex(null);
  }, [data]);

  if (loading) {
    return (
      <View className="h-[340px] items-center justify-center rounded-3xl bg-white/5">
        <ActivityIndicator
          size="small"
          color={color}
        />
      </View>
    );
  }

  if (!data.length) {
    return (
      <View
        className="items-center justify-center rounded-3xl border border-indigo-300 bg-gray-200 p-6 dark:border-white/10 dark:bg-gray-900/70"
        style={{ height }}
      >
        <Text className="text-sm text-gray-500 dark:text-gray-400">
          No analytics data available
        </Text>
      </View>
    );
  }

  const selectedPoint =
    selectedIndex !== null
      ? points[selectedIndex]
      : null;

  return (
    <View
      className="rounded-3xl border border-indigo-300 bg-gray-200 p-4 dark:border-white/10 dark:bg-gray-900/70"
      style={{ height }}
      onLayout={(event) => {
        const width = event.nativeEvent.layout.width;

        if (width > 0 && width !== chartWidth) {
          setChartWidth(width);
        }
      }}
    >
      {selectedPoint && (
        <View className="absolute right-4 top-4 z-20">
          <View className="rounded-xl bg-white px-3 py-2 shadow-lg dark:bg-gray-800">
            <Text className="text-xs text-gray-500 dark:text-gray-400">
              {selectedPoint.label}
            </Text>

            <Text className="text-base font-semibold text-gray-900 dark:text-white">
              {formatter(selectedPoint.value)}
            </Text>
          </View>
        </View>
      )}

      <Svg
        width={chartWidth}
        height={chartHeight}
      >
        <Defs>
          <LinearGradient
            id="tribeArea"
            x1="0"
            y1="0"
            x2="0"
            y2="1"
          >
            <Stop
              offset="5%"
              stopColor={color}
              stopOpacity={0.4}
            />

            <Stop
              offset="95%"
              stopColor={color}
              stopOpacity={0}
            />
          </LinearGradient>
        </Defs>

        {/* Horizontal grid */}
        {[0, 0.25, 0.5, 0.75, 1].map(
          (ratio) => {
            const y =
              padding.top +
              innerHeight * ratio;

            return (
              <Line
                key={`grid-${ratio}`}
                x1={padding.left}
                x2={chartWidth - padding.right}
                y1={y}
                y2={y}
                stroke="rgba(156,163,175,0.18)"
                strokeDasharray="4 4"
              />
            );
          }
        )}

        {/* Y-axis labels */}
        {[0, 0.25, 0.5, 0.75, 1].map(
          (ratio) => {
            const value =
              maxValue -
              valueRange * ratio;

            const y =
              padding.top +
              innerHeight * ratio;

            return (
              <G key={`y-label-${ratio}`}>
                <Text
                  x={padding.left - 8}
                  y={y + 4}
                  fill="#9CA3AF"
                  fontSize="10"
                  textAnchor="end"
                >
                  {formatter(value)}
                </Text>
              </G>
            );
          }
        )}

        {/* X-axis labels */}
        {points.map((point, index) => {
          const shouldShow =
            data.length <= 6 ||
            index === 0 ||
            index === data.length - 1 ||
            index % Math.ceil(data.length / 5) === 0;

          if (!shouldShow) return null;

          return (
            <G key={`x-label-${index}`}>
              <Text
                x={point.x}
                y={chartHeight - 12}
                fill="#9CA3AF"
                fontSize="10"
                textAnchor="middle"
              >
                {point.label}
              </Text>
            </G>
          );
        })}

        {/* Line chart */}
        {type === "line" && (
          <>
            <Path
              d={linePath}
              fill="none"
              stroke={color}
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {points.map((point, index) => (
              <Circle
                key={`point-${index}`}
                cx={point.x}
                cy={point.y}
                r={selectedIndex === index ? 6 : 0}
                fill={color}
              />
            ))}
          </>
        )}

        {/* Bar chart */}
        {type === "bar" &&
          points.map((point, index) => {
            const bottom =
              padding.top + innerHeight;

            const barHeight =
              bottom - point.y;

            return (
              <Rect
                key={`bar-${index}`}
                x={point.x - barWidth / 2}
                y={point.y}
                width={barWidth}
                height={Math.max(barHeight, 0)}
                rx={8}
                ry={8}
                fill={color}
              />
            );
          })}

        {/* Area chart */}
        {type === "area" && (
          <>
            <Path
              d={areaPath}
              fill="url(#tribeArea)"
            />

            <Path
              d={linePath}
              fill="none"
              stroke={color}
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        )}
      </Svg>

      {/* Touch points */}
      <View
        pointerEvents="box-none"
        className="absolute inset-0"
      >
        {points.map((point, index) => {
          const touchSize = Math.max(
            chartWidth / Math.max(data.length, 1),
            32
          );

          return (
            <View
              key={`touch-${index}`}
              style={{
                position: "absolute",
                left: Math.max(
                  point.x - touchSize / 2,
                  0
                ),
                top: padding.top,
                width: touchSize,
                height: innerHeight,
              }}
            >
              <View
                className="flex-1"
                onTouchStart={() =>
                  setSelectedIndex(index)
                }
              />
            </View>
          );
        })}
      </View>
    </View>
  );
}