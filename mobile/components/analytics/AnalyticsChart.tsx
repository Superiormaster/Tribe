import React, {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  ActivityIndicator,
  Text,
  View,
} from "react-native";

import { useColorScheme } from "nativewind";

import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from "react-native-svg";

import {
  ChartPoint,
  ChartType,
} from "@/hooks/analytics/types";


interface AnalyticsChartProps {
  data: ChartPoint[];
  type?: ChartType;
  color?: string;
  height?: number;
  loading?: boolean;
  formatter?: (value: number) => string;
}


export default function AnalyticsChart({
  data,
  type = "line",
  color = "#3B82F6",
  height = 340,
  loading = false,
  formatter = (value) =>
    new Intl.NumberFormat("en", {
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(value),
}: AnalyticsChartProps) {
  const { colorScheme } = useColorScheme();

  const isDark = colorScheme === "dark";

  const textColor = isDark
    ? "#FFFFFF"
    : "#374151";

  const gridColor = isDark
    ? "rgba(255,255,255,0.12)"
    : "rgba(55,65,81,0.12)";

  const [selectedIndex, setSelectedIndex] =
    useState<number | null>(null);

  const [chartWidth, setChartWidth] =
    useState(0);

  const chartHeight = Math.max(height - 40, 220);

  const padding = {
    top: 24,
    right: 12,
    bottom: 12,
    left: 0,
  };

  const axisWidth = 54;
  const labelHeight = 32;

  const innerWidth = Math.max(
    chartWidth - axisWidth - padding.right,
    1
  );

  const innerHeight = Math.max(
    chartHeight - padding.top - padding.bottom,
    1
  );

  const values = useMemo(
    () =>
      data.map(
        (point) => Number(point.value) || 0
      ),
    [data]
  );

  const maxValue = useMemo(
    () =>
      values.length
        ? Math.max(...values, 0)
        : 1,
    [values]
  );

  const minValue = useMemo(
    () =>
      values.length
        ? Math.min(...values, 0)
        : 0,
    [values]
  );

  const valueRange = Math.max(
    maxValue - minValue,
    1
  );

  const getX = (index: number) => {
    if (data.length <= 1) {
      return axisWidth + innerWidth / 2;
    }

    return (
      axisWidth +
      (index / (data.length - 1)) *
        innerWidth
    );
  };

  const getY = (value: number) =>
    padding.top +
    innerHeight -
    ((value - minValue) / valueRange) *
      innerHeight;

  const points = useMemo(
    () =>
      data.map((point, index) => ({
        x: getX(index),
        y: getY(Number(point.value) || 0),
        value: Number(point.value) || 0,
        label: String(point.label ?? ""),
      })),
    [
      data,
      chartWidth,
      innerWidth,
      innerHeight,
      maxValue,
      minValue,
      valueRange,
    ]
  );

  const linePath = useMemo(
    () =>
      points
        .map(
          (point, index) =>
            `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`
        )
        .join(" "),
    [points]
  );

  const areaPath = useMemo(() => {
    if (!points.length) return "";

    const bottom = padding.top + innerHeight;

    return [
      `M ${points[0].x} ${bottom}`,
      ...points.map(
        (point) => `L ${point.x} ${point.y}`
      ),
      `L ${points[points.length - 1].x} ${bottom}`,
      "Z",
    ].join(" ");
  }, [points, innerHeight]);

  const barWidth = Math.max(
    4,
    Math.min(
      (innerWidth / Math.max(data.length, 1)) * 0.6,
      42
    )
  );

  useEffect(() => {
    setSelectedIndex(null);
  }, [data]);

  if (loading) {
    return (
      <View
        className="items-center justify-center rounded-3xl bg-white/5"
        style={{ height }}
      >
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
        <Text className="text-sm text-gray-800 dark:text-white">
          No analytics data available
        </Text>
      </View>
    );
  }

  const selectedPoint =
    selectedIndex !== null
      ? points[selectedIndex]
      : null;

  const labelInterval = Math.max(
    1,
    Math.ceil(data.length / 5)
  );

  return (
    <View
      className="rounded-3xl border border-indigo-300 bg-white p-4 dark:border-white/10 dark:bg-gray-900/70"
      style={{ height }}
      onLayout={(event) => {
        const width =
          event.nativeEvent.layout.width - 32;

        if (width > 0 && width !== chartWidth) {
          setChartWidth(width);
        }
      }}
    >
      {/* Selected point */}

      {selectedPoint && (
        <View className="absolute right-4 top-3 z-20 rounded-xl bg-gray-100 px-3 py-2 dark:bg-gray-800">
          <Text className="text-xs text-gray-800 dark:text-white">
            {selectedPoint.label}
          </Text>

          <Text className="text-base font-semibold text-gray-900 dark:text-white">
            {formatter(selectedPoint.value)}
          </Text>
        </View>
      )}

      {chartWidth > 0 && (
        <>
          {/* Chart and Y-axis */}

          <View className="flex-row">
            {/* Y-axis labels */}

            <View
              style={{
                width: axisWidth,
                height: chartHeight,
                justifyContent: "space-between",
                paddingTop: padding.top - 7,
                paddingBottom: padding.bottom - 7,
                alignItems: "flex-start",
              }}
            >
              {[0, 0.25, 0.5, 0.75, 1].map(
                (ratio) => {
                  const value =
                    maxValue -
                    valueRange * ratio;

                  return (
                    <Text
                      key={ratio}
                      numberOfLines={1}
                      style={{
                        color: textColor,
                        fontSize: 10,
                        textAlign: "left",
                        width: axisWidth - 4,
                      }}
                    >
                      {formatter(value)}
                    </Text>
                  );
                }
              )}
            </View>

            {/* SVG chart */}

            <View>
              <Svg
                width={innerWidth + padding.right}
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

                {/* Grid */}

                {[0, 0.25, 0.5, 0.75, 1].map(
                  (ratio) => {
                    const y =
                      padding.top +
                      innerHeight * ratio;

                    return (
                      <Line
                        key={ratio}
                        x1={0}
                        x2={innerWidth}
                        y1={y}
                        y2={y}
                        stroke={gridColor}
                        strokeDasharray="4 4"
                      />
                    );
                  }
                )}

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

                    {points.map(
                      (point, index) => (
                        <Circle
                          key={index}
                          cx={point.x - axisWidth}
                          cy={point.y}
                          r={
                            selectedIndex === index
                              ? 6
                              : 0
                          }
                          fill={color}
                        />
                      )
                    )}
                  </>
                )}

                {/* Area chart */}

                {type === "area" && (
                  <>
                    <Path
                      d={areaPath.replace(
                        new RegExp(
                          `M ${axisWidth} `,
                          "g"
                        ),
                        "M 0 "
                      ).replace(
                        /L (\d+\.?\d*)/g,
                        (match, x) =>
                          `L ${Number(x) - axisWidth}`
                      )}
                      fill="url(#tribeArea)"
                    />

                    <Path
                      d={linePath
                        .replace(
                          new RegExp(
                            `M ${axisWidth} `,
                            "g"
                          ),
                          "M 0 "
                        )
                        .replace(
                          /L (\d+\.?\d*)/g,
                          (match, x) =>
                            `L ${Number(x) - axisWidth}`
                        )}
                      fill="none"
                      stroke={color}
                      strokeWidth={3}
                    />
                  </>
                )}

                {/* Bar chart */}

                {type === "bar" &&
                  points.map(
                    (point, index) => {
                      const bottom =
                        padding.top +
                        innerHeight;

                      return (
                        <Rect
                          key={index}
                          x={
                            point.x -
                            axisWidth -
                            barWidth / 2
                          }
                          y={point.y}
                          width={barWidth}
                          height={Math.max(
                            bottom - point.y,
                            0
                          )}
                          rx={6}
                          fill={color}
                        />
                      );
                    }
                  )}
              </Svg>
            </View>
          </View>

          {/* Horizontal X-axis day labels */}

          <View
            style={{
              marginLeft: axisWidth,
              marginRight: padding.right,
              height: labelHeight,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            {points.map((point, index) => {
              const shouldShow =
                data.length <= 6 ||
                index === 0 ||
                index === data.length - 1 ||
                index % labelInterval === 0;

              if (!shouldShow) {
                return (
                  <View
                    key={index}
                    style={{ flex: 1 }}
                  />
                );
              }

              return (
                <View
                  key={index}
                  style={{
                    position: "absolute",
                    left:
                      data.length <= 1
                        ? "50%"
                        : `${(index / (data.length - 1)) * 100}%`,
                    transform: [
                      { translateX: -20 },
                    ],
                    width: 40,
                    alignItems: "center",
                  }}
                >
                  <Text
                    numberOfLines={1}
                    style={{
                      color: textColor,
                      fontSize: 10,
                      textAlign: "center",
                    }}
                  >
                    {point.label}
                  </Text>
                </View>
              );
            })}
          </View>

          {/* Touch selection */}

          <View
            pointerEvents="box-none"
            className="absolute"
            style={{
              left: axisWidth + 16,
              right: 16,
              top: 16,
              height: chartHeight,
              flexDirection: "row",
            }}
          >
            {points.map((point, index) => (
              <View
                key={index}
                style={{
                  flex: 1,
                  height: "100%",
                }}
                onTouchStart={() =>
                  setSelectedIndex(index)
                }
              />
            ))}
          </View>
        </>
      )}
    </View>
  );
}