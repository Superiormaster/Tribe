// src/components/sports/PopularCompetitions.tsx

import React from "react";
import { Image, Pressable, Text, View } from "react-native";
import {
  ChevronRight,
  Trophy,
} from "lucide-react-native";

import AppLink from "@/components/AppLink";
import type { Competition } from "@/utils/sports/types/sports";

interface PopularCompetitionsProps {
  competitions?: Competition[];
  title?: string;
  limit?: number;
  loading?: boolean;
  showViewAll?: boolean;
  viewAllHref?: string;
}

export default function PopularCompetitions({
  competitions = [],
  title = "Popular Competitions",
  limit = 6,
  loading = false,
  showViewAll = true,
  viewAllHref = "/sports/competitions",
}: PopularCompetitionsProps) {
  const visibleCompetitions = competitions.slice(0, limit);

  return (
    <View className="w-full">
      {/* Header */}
      <View className="mb-4 flex-row items-center justify-between">
        <View className="flex-1">
          <View className="flex-row items-center gap-2">
            <View className="h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-950/30">
              <Trophy
                size={16}
                color="#4f46e5"
              />
            </View>

            <Text className="text-lg font-bold text-gray-900 dark:text-white">
              {title}
            </Text>
          </View>

          <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Follow the competitions you love
          </Text>
        </View>

        {showViewAll && (
          <AppLink
            href={viewAllHref}
            className="ml-3 flex-row items-center gap-1"
          >
            <Text className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
              View all
            </Text>

            <ChevronRight
              size={16}
              color="#4f46e5"
            />
          </AppLink>
        )}
      </View>

      {/* Content */}
      {loading ? (
        <LoadingState />
      ) : visibleCompetitions.length === 0 ? (
        <EmptyState />
      ) : (
        <View className="flex-row flex-wrap gap-3">
          {visibleCompetitions.map((competition) => (
            <View
              key={competition.id}
              className="w-[48%]"
            >
              <CompetitionCard
                competition={competition}
              />
            </View>
          ))}
        </View>
      )}

      {/* Mobile View All */}
      {showViewAll && (
        <AppLink
          href={viewAllHref}
          className="mt-3 flex-row items-center justify-center gap-1 rounded-xl border border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900"
        >
          <Text className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
            View all competitions
          </Text>

          <ChevronRight
            size={16}
            color="#4f46e5"
          />
        </AppLink>
      )}
    </View>
  );
}

function CompetitionCard({
  competition,
}: {
  competition: Competition;
}) {
  return (
    <AppLink
      href={`/sports/competitions/${competition.id}`}
      className="relative overflow-hidden rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
    >
      {/* Decorative circle */}
      <View className="absolute -right-8 -top-8 h-20 w-20 rounded-full bg-indigo-50 dark:bg-indigo-950/30" />

      <View className="relative">
        {/* Logo */}
        <View className="h-12 w-12 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800">
          {competition.logo ? (
            <Image
              source={{ uri: competition.logo }}
              accessibilityLabel={competition.name}
              resizeMode="contain"
              className="h-9 w-9"
            />
          ) : (
            <Trophy
              size={20}
              color="#4f46e5"
            />
          )}
        </View>

        {/* Name */}
        <Text
          numberOfLines={2}
          className="mt-4 text-sm font-bold text-gray-900 dark:text-white"
        >
          {competition.shortName || competition.name}
        </Text>

        {/* Country */}
        {competition.country && (
          <Text
            numberOfLines={1}
            className="mt-1 text-xs text-gray-500 dark:text-gray-400"
          >
            {competition.country}
          </Text>
        )}

        {/* Footer */}
        <View className="mt-4 flex-row items-center justify-between">
          <Text className="flex-1 text-xs font-medium text-indigo-600 dark:text-indigo-400">
            View competition
          </Text>

          <ChevronRight
            size={16}
            color="#d1d5db"
          />
        </View>
      </View>
    </AppLink>
  );
}

function LoadingState() {
  return (
    <View className="flex-row flex-wrap gap-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <View
          key={index}
          className="w-[48%] rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
        >
          <View className="h-12 w-12 rounded-xl bg-gray-200 dark:bg-gray-800" />

          <View className="mt-4 h-4 w-3/4 rounded bg-gray-200 dark:bg-gray-800" />

          <View className="mt-2 h-3 w-1/2 rounded bg-gray-200 dark:bg-gray-800" />

          <View className="mt-5 h-3 w-2/3 rounded bg-gray-200 dark:bg-gray-800" />
        </View>
      ))}
    </View>
  );
}

function EmptyState() {
  return (
    <View className="items-center rounded-2xl border border-gray-200 bg-white px-6 py-10 dark:border-gray-800 dark:bg-gray-900">
      <Trophy
        size={40}
        color="#d1d5db"
      />

      <Text className="mt-3 text-center font-semibold text-gray-900 dark:text-gray-100">
        No competitions available
      </Text>

      <Text className="mt-1 text-center text-sm text-gray-500 dark:text-gray-400">
        Competitions will appear here when they are available.
      </Text>
    </View>
  );
}