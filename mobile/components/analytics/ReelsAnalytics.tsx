import React from "react";
import { Text, View } from "react-native";
import {
  Clapperboard,
  Eye,
  Clock3,
  Timer,
  TrendingUp,
  PlayCircle,
} from "lucide-react-native";

import GrowthBadge from "./GrowthBadge";

interface ReelsAnalyticsProps {
  totalReels: number;
  totalViews: number;
  totalWatchTime: number; // minutes
  averageWatchTime: number; // seconds
  completionRate: number; // %
  growth: number;
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

function formatWatchTime(minutes: number) {
  if (minutes >= 60) {
    const hours = minutes / 60;
    return `${hours.toFixed(1)} hrs`;
  }

  return `${minutes.toLocaleString()} min`;
}

export default function ReelsAnalytics({
  totalReels,
  totalViews,
  totalWatchTime,
  averageWatchTime,
  completionRate,
  growth,
}: ReelsAnalyticsProps) {
  const stats = [
    {
      title: "Reels",
      value: totalReels.toLocaleString(),
      icon: <Clapperboard size={22} color="#6366f1" />,
    },
    {
      title: "Views",
      value: formatNumber(totalViews),
      icon: <Eye size={22} color="#22c55e" />,
    },
    {
      title: "Watch Time",
      value: formatWatchTime(totalWatchTime),
      icon: <Clock3 size={22} color="#f97316" />,
    },
    {
      title: "Avg Watch",
      value: `${averageWatchTime}s`,
      icon: <Timer size={22} color="#a855f7" />,
    },
  ];

  const progressWidth = Math.min(
    Math.max(completionRate, 0),
    100
  );

  return (
    <View className="rounded-3xl border border-indigo-300 bg-gray-200 p-6 dark:border-white/10 dark:bg-gray-900/70">
      {/* Header */}
      <View className="mb-6 flex-row items-center justify-between">
        <View className="flex-1">
          <Text className="text-xl font-bold text-gray-900 dark:text-white">
            Reels Analytics
          </Text>

          <Text className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            Performance of your short videos.
          </Text>
        </View>

        <TrendingUp size={22} color="#6366f1" />
      </View>

      {/* Stats */}
      <View className="flex-row flex-wrap gap-4">
        {stats.map((item) => (
          <View
            key={item.title}
            className="w-[47%] rounded-2xl border border-gray-700/15 bg-gray-300 p-5 dark:border-white/10 dark:bg-white/[0.03]"
          >
            <View>{item.icon}</View>

            <Text className="mt-4 text-sm text-gray-600 dark:text-gray-400">
              {item.title}
            </Text>

            <Text className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">
              {item.value}
            </Text>
          </View>
        ))}
      </View>

      {/* Completion Rate */}
      <View className="mt-8 rounded-2xl border border-gray-700/15 bg-gray-300 p-5 dark:border-white/10 dark:bg-white/[0.03]">
        <View className="mb-3 flex-row items-center justify-between">
          <Text className="text-sm font-medium text-gray-900 dark:text-white">
            Completion Rate
          </Text>

          <Text className="font-semibold text-gray-900 dark:text-white">
            {completionRate.toFixed(1)}%
          </Text>
        </View>

        {/* Progress Bar */}
        <View className="h-3 overflow-hidden rounded-full bg-gray-200 dark:bg-white/10">
          <View
            className="h-full rounded-full bg-indigo-500"
            style={{
              width: `${progressWidth}%`,
            }}
          />
        </View>

        {/* Footer */}
        <View className="mt-5 flex-row items-center justify-between">
          <GrowthBadge value={growth} />

          <View className="flex-row items-center gap-2">
            <PlayCircle size={16} color="#9ca3af" />

            <Text className="text-sm text-gray-600 dark:text-gray-400">
              Reel performance
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}