import React, { useState } from "react";
import {
  Modal,
  Pressable,
  Text,
  View,
} from "react-native";

import {
  BarChart3,
  CalendarDays,
  ChevronDown,
  LineChart,
} from "lucide-react-native";

import {
  CHART_TYPES,
  INTERVAL_OPTIONS,
  METRIC_OPTIONS,
} from "@/hooks/analytics/constants";

import {
  ChartType,
  Interval,
  MetricType,
} from "@/hooks/analytics/types";

interface AnalyticsFiltersProps {
  metric: MetricType;
  chartType: ChartType;
  interval: Interval;

  onMetricChange: (metric: MetricType) => void;
  onChartTypeChange: (type: ChartType) => void;
  onIntervalChange: (interval: Interval) => void;
}

interface SelectProps {
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}

function Select({
  value,
  onChange,
  children,
}: SelectProps) {
  const [open, setOpen] = useState(false);

  const options = React.Children.toArray(children);

  const selectedOption = options.find((child: any) => {
    return child?.props?.value === value;
  }) as any;

  const selectedLabel =
    selectedOption?.props?.children ?? value;

  const handleSelect = (nextValue: string) => {
    onChange(nextValue);
    setOpen(false);
  };

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        className="
          h-11
          w-full
          flex-row
          items-center
          justify-between
          rounded-xl
          border
          border-indigo-700/15
          bg-white/5
          px-4
          dark:border-white/10
        "
      >
        <Text
          numberOfLines={1}
          className="
            flex-1
            text-sm
            text-gray-900
            dark:text-white
          "
        >
          {selectedLabel}
        </Text>

        <ChevronDown
          size={18}
          color="#9CA3AF"
        />
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable
          onPress={() => setOpen(false)}
          className="
            flex-1
            items-center
            justify-center
            bg-black/50
            px-5
          "
        >
          <Pressable
            onPress={(event) =>
              event.stopPropagation()
            }
            className="
              w-full
              max-w-md
              overflow-hidden
              rounded-2xl
              border
              border-gray-200
              bg-white
              dark:border-white/10
              dark:bg-gray-900
            "
          >
            <View className="border-b border-gray-200 px-4 py-4 dark:border-white/10">
              <Text className="text-base font-semibold text-gray-900 dark:text-white">
                Select option
              </Text>
            </View>

            {options.map(
              (child: any, index) => {
                const optionValue =
                  child?.props?.value;

                const optionLabel =
                  child?.props?.children;

                if (
                  optionValue === undefined
                ) {
                  return null;
                }

                const selected =
                  optionValue === value;

                return (
                  <Pressable
                    key={
                      String(optionValue) ||
                      String(index)
                    }
                    onPress={() =>
                      handleSelect(
                        String(optionValue)
                      )
                    }
                    className={`
                      w-full
                      px-4
                      py-4
                      ${
                        selected
                          ? "bg-indigo-50 dark:bg-indigo-500/15"
                          : ""
                      }
                    `}
                  >
                    <Text
                      className={`
                        text-sm
                        ${
                          selected
                            ? "font-semibold text-indigo-600 dark:text-indigo-400"
                            : "text-gray-700 dark:text-gray-300"
                        }
                      `}
                    >
                      {optionLabel}
                    </Text>
                  </Pressable>
                );
              }
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

export default function AnalyticsFilters({
  metric,
  chartType,
  interval,
  onMetricChange,
  onChartTypeChange,
  onIntervalChange,
}: AnalyticsFiltersProps) {
  return (
    <View
      className="
        rounded-3xl
        border
        border-indigo-300
        bg-gray-200
        p-5
        dark:border-white/10
        dark:bg-gray-900/70
      "
    >
      <View className="gap-5">

        {/* Metric */}

        <View className="gap-2">
          <View className="flex-row items-center gap-2">
            <BarChart3
              size={16}
              color="#4f46e5"
            />

            <Text className="text-sm font-medium text-gray-900 dark:text-white">
              Metric
            </Text>
          </View>

          <Select
            value={metric}
            onChange={(value) =>
              onMetricChange(
                value as MetricType
              )
            }
          >
            {METRIC_OPTIONS.map(
              (item) => (
                <option
                  key={item.value}
                  value={item.value}
                >
                  {item.label}
                </option>
              )
            )}
          </Select>
        </View>

        {/* Chart */}

        <View className="gap-2">
          <View className="flex-row items-center gap-2">
            <LineChart
              size={16}
              color="#4f46e5"
            />

            <Text className="text-sm font-medium text-gray-900 dark:text-white">
              Chart Type
            </Text>
          </View>

          <Select
            value={chartType}
            onChange={(value) =>
              onChartTypeChange(
                value as ChartType
              )
            }
          >
            {CHART_TYPES.map(
              (item) => (
                <option
                  key={item.value}
                  value={item.value}
                >
                  {item.label}
                </option>
              )
            )}
          </Select>
        </View>

        {/* Interval */}

        <View className="gap-2">
          <View className="flex-row items-center gap-2">
            <CalendarDays
              size={16}
              color="#4f46e5"
            />

            <Text className="text-sm font-medium text-gray-900 dark:text-white">
              Interval
            </Text>
          </View>

          <Select
            value={interval}
            onChange={(value) =>
              onIntervalChange(
                value as Interval
              )
            }
          >
            {INTERVAL_OPTIONS.map(
              (item) => (
                <option
                  key={item.value}
                  value={item.value}
                >
                  {item.label}
                </option>
              )
            )}
          </Select>
        </View>

      </View>
    </View>
  );
}