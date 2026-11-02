import React from "react";
import { Text, View } from "react-native";
import {
  FileText,
  Clapperboard,
  Image as ImageIcon,
  PlayCircle,
  TrendingUp,
} from "lucide-react-native";

import GrowthBadge from "./GrowthBadge";

interface MediaActivityItem {
  title: string;
  icon: React.ReactNode;
  total: number;
  growth: number;
  color: string;
}

interface MediaActivityProps {
  posts?: number;
  reels?: number;
  photos?: number;
  videos?: number;
  postGrowth?: number;
  reelGrowth?: number;
  photoGrowth?: number;
  videoGrowth?: number;
}

export default function MediaActivity({
  posts,
  reels,
  photos,
  videos,
  postGrowth = 0,
  reelGrowth = 0,
  photoGrowth = 0,
  videoGrowth = 0,
}: MediaActivityProps) {
  const activities: MediaActivityItem[] = [
    {
      title: "Posts",
      total: posts ?? 0,
      growth: postGrowth,
      icon: <FileText size={22} color="#3b82f6" />,
      color: "text-blue-500",
    },
    {
      title: "Reels",
      total: reels ?? 0,
      growth: reelGrowth,
      icon: <Clapperboard size={22} color="#ec4899" />,
      color: "text-pink-500",
    },
    {
      title: "Photos",
      total: photos ?? 0,
      growth: photoGrowth,
      icon: <ImageIcon size={22} color="#22c55e" />,
      color: "text-green-500",
    },
    {
      title: "Videos",
      total: videos ?? 0,
      growth: videoGrowth,
      icon: <PlayCircle size={22} color="#f97316" />,
      color: "text-orange-500",
    },
  ];

  return (
    <View className="rounded-3xl border border-indigo-300 bg-gray-200 p-6 dark:border-white/10 dark:bg-gray-900/70">
      {/* Header */}
      <View className="mb-6 flex-row items-center justify-between">
        <View className="flex-1">
          <Text className="text-xl font-bold text-gray-900 dark:text-white">
            Media Activity
          </Text>

          <Text className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            Content published during this period
          </Text>
        </View>

        <TrendingUp size={24} color="#6366f1" />
      </View>

      {/* Activity Cards */}
      <View className="flex-row flex-wrap gap-4">
        {activities.map((item) => (
          <View
            key={item.title}
            className="w-[47%] rounded-2xl border border-gray-700/15 bg-gray-300 p-5 dark:border-white/10 dark:bg-white/[0.03]"
          >
            <View className="mb-4">
              {item.icon}
            </View>

            <Text className="text-sm text-gray-600 dark:text-gray-400">
              {item.title}
            </Text>

            <Text className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">
              {(item.total ?? 0).toLocaleString()}
            </Text>

            <View className="mt-4">
              <GrowthBadge
                value={item.growth}
                size="sm"
              />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}