// src/components/sports/CompetitionHeader.tsx

import React from "react";

import {
  ArrowLeft,
  CalendarDays,
  Globe2,
  Trophy,
} from "lucide-react-native";

import {
  Image,
  ScrollView,
  Text,
  View,
} from "react-native";

import AppLink from "@/components/AppLink";

import type { Competition } from "@/utils/sports/types/sports";

interface CompetitionHeaderProps {
  competition: Competition;
  backHref?: string;
  showBackButton?: boolean;
  className?: string;
}

export default function CompetitionHeader({
  competition,
  backHref = "/sports/competitions",
  showBackButton = true,
  className = "",
}: CompetitionHeaderProps) {
  return (
    <View
      className={[
        "relative overflow-hidden rounded-3xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900",
        className,
      ].join(" ")}
    >
      {/* Decorative background */}
      <View className="absolute -right-24 -top-24 h-64 w-64 rounded-full bg-indigo-600/10" />

      <View className="absolute -bottom-32 -left-20 h-64 w-64 rounded-full bg-gray-200/50 dark:bg-gray-800/50" />

      <View className="relative px-5 py-6">
        {/* Back button */}
        {showBackButton && (
          <AppLink
            href={backHref}
            className="mb-6 flex-row items-center gap-2 self-start"
          >
            <ArrowLeft
              size={16}
              color="#6b7280"
            />

            <Text className="text-sm font-semibold text-gray-500 dark:text-gray-400">
              Competitions
            </Text>
          </AppLink>
        )}

        <View className="flex-col gap-6">
          {/* Competition logo */}
          <View className="h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-gray-200 bg-gray-50 p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800">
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
                size={40}
                color="#4f46e5"
              />
            )}
          </View>

          {/* Information */}
          <View className="min-w-0 flex-1">
            <View className="flex-row flex-wrap items-center gap-2">
              <View className="flex-row items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 dark:bg-indigo-950/40">
                <Trophy
                  size={14}
                  color="#4f46e5"
                />

                <Text className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                  Competition
                </Text>
              </View>

              {competition.season && (
                <View className="rounded-full bg-gray-100 px-3 py-1 dark:bg-gray-800">
                  <Text className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                    {competition.season}
                  </Text>
                </View>
              )}
            </View>

            <Text className="mt-3 text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white">
              {competition.name}
            </Text>

            {competition.shortName &&
              competition.shortName !== competition.name && (
                <Text className="mt-1 text-sm font-medium text-gray-500 dark:text-gray-400">
                  {competition.shortName}
                </Text>
              )}

            <View className="mt-4 flex-row flex-wrap items-center gap-x-5 gap-y-2">
              {competition.country && (
                <View className="flex-row items-center gap-2">
                  <Globe2
                    size={16}
                    color="#4f46e5"
                  />

                  <Text className="text-sm text-gray-500 dark:text-gray-400">
                    {competition.country}
                  </Text>
                </View>
              )}

              {competition.season && (
                <View className="flex-row items-center gap-2">
                  <CalendarDays
                    size={16}
                    color="#4f46e5"
                  />

                  <Text className="text-sm text-gray-500 dark:text-gray-400">
                    {competition.season} Season
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>
      </View>

      {/* Navigation */}
      <CompetitionNavigation
        competitionId={competition.id}
      />
    </View>
  );
}

function CompetitionNavigation({
  competitionId,
}: {
  competitionId: string | number;
}) {
  const links = [
    {
      label: "Overview",
      href: `/sports/competitions/${competitionId}`,
    },
    {
      label: "Fixtures",
      href: `/sports/competitions/${competitionId}/fixtures`,
    },
    {
      label: "Results",
      href: `/sports/competitions/${competitionId}/results`,
    },
    {
      label: "Standings",
      href: `/sports/competitions/${competitionId}/standings`,
    },
    {
      label: "Teams",
      href: `/sports/competitions/${competitionId}/teams`,
    },
  ];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerClassName="border-t border-gray-200 px-2 dark:border-gray-800"
    >
      {links.map((link) => (
        <AppLink
          key={link.href}
          href={link.href}
          className="border-b-2 border-transparent px-4 py-4"
        >
          <Text className="whitespace-nowrap text-sm font-semibold text-gray-500 dark:text-gray-400">
            {link.label}
          </Text>
        </AppLink>
      ))}
    </ScrollView>
  );
}