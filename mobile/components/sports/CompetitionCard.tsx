// src/components/sports/CompetitionCard.tsx

import AppLink from "@/components/AppLink";

import {
  Image,
  Text,
  View,
} from "react-native";

import {
  ArrowRight,
  CalendarDays,
  Globe2,
  Trophy,
} from "lucide-react-native";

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
      className={`overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900 ${className}`}
    >
      {/* Header */}
      <View className="relative overflow-hidden bg-gray-50 px-5 py-6 dark:bg-gray-800/60">
        <View className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-indigo-600/10" />

        <View className="relative flex-row items-start justify-between gap-4">
          {/* Competition Logo */}
          <View className="h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-white p-2 shadow-sm dark:border-gray-700 dark:bg-gray-900">
            {competition.logo_url ? (
              <Image
                source={{ uri: competition.logo_url }}
                accessibilityLabel={competition.name}
                resizeMode="contain"
                className="h-full w-full"
              />
            ) : (
              <Trophy
                size={24}
                color="#4F46E5"
              />
            )}
          </View>

          {/* Arrow */}
          <View className="h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white dark:bg-gray-900">
            <ArrowRight
              size={16}
              color="#9CA3AF"
            />
          </View>
        </View>
      </View>

      {/* Content */}
      <View className="p-5">
        <View className="min-w-0">
          <Text
            numberOfLines={2}
            className="text-base font-bold leading-5 text-gray-900 dark:text-white"
          >
            {competition.name}
          </Text>

          {competition.short_name &&
            competition.short_name !== competition.name && (
              <Text
                numberOfLines={1}
                className="mt-1 text-xs font-medium text-gray-500 dark:text-gray-400"
              >
                {competition.short_name}
              </Text>
            )}
        </View>

        {/* Competition Details */}
        <View className="mt-4 flex-row flex-wrap items-center gap-x-4 gap-y-2">
          {competition.country?.name && (
            <View className="max-w-full flex-row items-center gap-1.5">
              <Globe2
                size={14}
                color="#4F46E5"
              />

              <Text
                numberOfLines={1}
                className="text-xs text-gray-500 dark:text-gray-400"
              >
                {competition.country.name}
              </Text>
            </View>
          )}

          {competition.season && (
            <View className="flex-row items-center gap-1.5">
              <CalendarDays
                size={14}
                color="#4F46E5"
              />

              <Text className="text-xs text-gray-500 dark:text-gray-400">
                {competition.season.season}
              </Text>
            </View>
          )}
        </View>

        {/* Footer */}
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