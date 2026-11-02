import React from "react";
import {
  Text,
  View,
} from "react-native";

import {
  Star,
  Plus,
  Minus,
  Activity,
  TrendingUp,
} from "lucide-react-native";

import GrowthBadge from "./GrowthBadge";

interface AudienceSectionProps {
  stars: number;
  newStars: number;
  lostStars: number;
  activeStars: number;
  growth: number;
}

interface AudienceCard {
  title: string;
  value: number;
  icon: React.ReactNode;
  color: string;
}

export default function AudienceSection({
  stars,
  newStars,
  lostStars,
  activeStars,
  growth,
}: AudienceSectionProps) {
  const cards: AudienceCard[] = [
    {
      title: "Total Stars",
      value: stars,
      icon: (
        <Star
          size={22}
          color="#4f46e5"
        />
      ),
      color: "text-indigo-600 dark:text-indigo-400",
    },
    {
      title: "New Stars",
      value: newStars,
      icon: (
        <View className="relative">
          <Star
            size={22}
            color="#22c55e"
          />

          <View className="absolute -right-2 -top-2 rounded-full bg-gray-300 p-0.5 dark:bg-gray-800">
            <Plus
              size={11}
              strokeWidth={3}
              color="#22c55e"
            />
          </View>
        </View>
      ),
      color: "text-green-500",
    },
    {
      title: "Lost Stars",
      value: lostStars,
      icon: (
        <View className="relative">
          <Star
            size={22}
            color="#ef4444"
          />

          <View className="absolute -right-2 -top-2 rounded-full bg-gray-300 p-0.5 dark:bg-gray-800">
            <Minus
              size={11}
              strokeWidth={3}
              color="#ef4444"
            />
          </View>
        </View>
      ),
      color: "text-red-500",
    },
    {
      title: "Active Stars",
      value: activeStars,
      icon: (
        <View className="relative">
          <Star
            size={22}
            color="#eab308"
          />

          <View className="absolute -right-2 -top-2 rounded-full bg-gray-300 p-0.5 dark:bg-gray-800">
            <Activity
              size={11}
              strokeWidth={3}
              color="#eab308"
            />
          </View>
        </View>
      ),
      color: "text-yellow-500",
    },
  ];

  const activePercentage =
    (activeStars / Math.max(stars, 1)) * 100;

  return (
    <View
      className="
        rounded-3xl
        border
        border-indigo-300
        bg-gray-200
        p-6
        dark:border-white/10
        dark:bg-gray-900/70
      "
    >
      {/* Header */}

      <View className="mb-8 flex-row items-center justify-between">
        <View className="flex-1">
          <Text
            className="
              text-xl
              font-bold
              text-gray-900
              dark:text-white
            "
          >
            Audience
          </Text>

          <Text
            className="
              mt-1
              text-sm
              text-gray-500
              dark:text-gray-400
            "
          >
            Your Star growth and engagement.
          </Text>
        </View>

        <View className="flex-row items-center gap-3">
          <TrendingUp
            size={22}
            color="#4f46e5"
          />

          <GrowthBadge
            value={growth}
            size="md"
          />
        </View>
      </View>

      {/* Audience cards */}

      <View className="flex-row flex-wrap gap-4">
        {cards.map((card) => (
          <View
            key={card.title}
            className="
              min-h-[150px]
              flex-1
              basis-[45%]
              rounded-2xl
              border
              border-gray-700/15
              bg-gray-300
              p-5
              dark:border-white/10
              dark:bg-white/[0.03]
            "
          >
            <View className="mb-4">
              {card.icon}
            </View>

            <Text
              className="
                text-sm
                text-gray-500
                dark:text-gray-400
              "
            >
              {card.title}
            </Text>

            <Text
              className="
                mt-2
                text-3xl
                font-bold
                text-gray-900
                dark:text-white
              "
            >
              {card.value.toLocaleString()}
            </Text>
          </View>
        ))}
      </View>

      {/* Star Health */}

      <View className="mt-8">
        <Text
          className="
            mb-3
            text-sm
            font-medium
            text-gray-500
            dark:text-gray-400
          "
        >
          Star Health
        </Text>

        <View className="h-3 overflow-hidden rounded-full bg-gray-300 dark:bg-white/10">
          <View
            className="h-full rounded-full bg-indigo-600 dark:bg-indigo-500"
            style={{
              width: `${Math.min(
                activePercentage,
                100
              )}%`,
            }}
          />
        </View>

        <View className="mt-2 flex-row items-center justify-between">
          <Text
            className="
              text-xs
              text-gray-500
              dark:text-gray-400
            "
          >
            {activePercentage.toFixed(1)}% Active
          </Text>

          <Text
            className="
              text-xs
              text-gray-500
              dark:text-gray-400
            "
          >
            {stars.toLocaleString()} Total
          </Text>
        </View>
      </View>
    </View>
  );
}