// src/components/sports/CompetitionCard.tsx

import React from "react";

import AppLink from "@/components/AppLink";

import {
  ArrowRight,
  CalendarDays,
  Globe2,
  Trophy,
} from "lucide-react-native";

import {
  Image,
  Text,
  View,
} from "react-native";

import type { Competition } from "@/utils/sports/types/sports";

interface CompetitionCardProps {
  competition: Competition;
  href?: string;
  className?: string;
}

export default function CompetitionCard({
  competition,
  href,
  className = "",
}: CompetitionCardProps) {
  const competitionHref =
    href ?? `/sports/competitions/${competition.id}`;

  return (
    <AppLink
      href={competitionHref}
      className={[
        "overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900",
        className,
      ].join(" ")}
    >
      {/* Header */}
      <View className="relative overflow-hidden bg-gray-50 px-5 py-6 dark:bg-gray-800/60">
        <View className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-indigo-600/10" />

        <View className="relative flex-row items-start justify-between gap-4">
          <View className="h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-white p-2 shadow-sm dark:border-gray-700 dark:bg-gray-900">
            {competition.logo ? (
              <Image
                source={{
                  uri: competition.logo,
                }}
                accessibilityLabel={competition.name}
                className="h-full w-full"
                resizeMode="contain"
              />
            ) : (
              <Trophy
                size={24}
                color="#4f46e5"
              />
            )}
          </View>

          <View className="h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white dark:bg-gray-900">
            <ArrowRight
              size={16}
              color="#9ca3af"
            />
          </View>
        </View>
      </View>

      {/* Content */}
      <View className="p-5">
        <View className="min-w-0">
          <Text
            className="text-base font-bold leading-5 text-gray-900 dark:text-white"
            numberOfLines={2}
            ellipsizeMode="tail"
          >
            {competition.name}
          </Text>

          {competition.shortName &&
            competition.shortName !== competition.name && (
              <Text
                className="mt-1 text-xs font-medium text-gray-500 dark:text-gray-400"
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {competition.shortName}
              </Text>
            )}
        </View>

        <View className="mt-4 flex-row flex-wrap items-center gap-x-4 gap-y-2">
          {competition.country && (
            <View className="flex-row items-center gap-1.5">
              <Globe2
                size={14}
                color="#4f46e5"
              />

              <Text
                className="max-w-[140px] text-xs text-gray-500 dark:text-gray-400"
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {competition.country}
              </Text>
            </View>
          )}

          {competition.season && (
            <View className="flex-row items-center gap-1.5">
              <CalendarDays
                size={14}
                color="#4f46e5"
              />

              <Text className="text-xs text-gray-500 dark:text-gray-400">
                {competition.season}
              </Text>
            </View>
          )}
        </View>

        <View className="mt-5 flex-row items-center justify-between border-t border-gray-100 pt-4 dark:border-gray-800">
          <Text className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
            View competition
          </Text>

          <Text className="text-xs text-gray-400 dark:text-gray-500">
            Explore
          </Text>
        </View>
      </View>
    </AppLink>
  );
}