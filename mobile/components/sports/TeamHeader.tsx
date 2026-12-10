// src/components/sports/TeamHeader.tsx

import { Image, ScrollView, Text, View } from "react-native";

import AppLink from "@/components/AppLink";

import {
  ArrowLeft,
  CalendarDays,
  Globe2,
  Shield,
  Trophy,
} from "lucide-react-native";

import type { TeamDetails } from "@/utils/sports/types/sports";

interface TeamHeaderProps {
  team: TeamDetails;
  teamId: string | number;
  country?: {
    name?: string | null;
    flag_url?: string | null;
  } | null;
  backHref?: string;
  showBackButton?: boolean;
  className?: string;
}

export default function TeamHeader({
  team,
  teamId,
  country,
  backHref = "/sports/teams",
  showBackButton = true,
  className = "",
}: TeamHeaderProps) {
  const countryName =
    country?.name ??
    team.country?.name ??
    null;

  const countryFlag =
    country?.flag_url ??
    team.country?.flag_url ??
    null;

  return (
    <View
      className={`relative overflow-hidden rounded-3xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900 ${className}`}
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
            <ArrowLeft size={16} color="#6B7280" />

            <Text className="text-sm font-semibold text-gray-500 dark:text-gray-400">
              Teams
            </Text>
          </AppLink>
        )}

        <View className="gap-6">
          {/* Team logo */}
          <View className="h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
            {team.logo_url ? (
              <Image
                source={{ uri: team.logo_url }}
                className="h-full w-full"
                resizeMode="contain"
                accessibilityLabel={`${team.name} logo`}
              />
            ) : (
              <Shield size={40} color="#4F46E5" />
            )}
          </View>

          {/* Team information */}
          <View className="min-w-0">
            <View className="flex-row flex-wrap items-center gap-2">
              <View className="flex-row items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 dark:bg-indigo-950/40">
                <Shield size={14} color="#4F46E5" />

                <Text className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                  Team
                </Text>
              </View>

              {team.code && (
                <View className="rounded-full bg-gray-100 px-3 py-1 dark:bg-gray-800">
                  <Text className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                    {team.code}
                  </Text>
                </View>
              )}
            </View>

            <Text className="mt-3 text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white">
              {team.name}
            </Text>

            {countryName && (
              <Text className="mt-1 text-sm font-medium text-gray-500 dark:text-gray-400">
                {countryName}
              </Text>
            )}

            {/* Metadata */}
            <View className="mt-4 flex-row flex-wrap items-center gap-x-5 gap-y-3">
              {countryFlag ? (
                <Image
                  source={{ uri: countryFlag }}
                  className="h-10 w-10"
                  resizeMode="contain"
                  accessibilityLabel={countryName ?? "Country flag"}
                />
              ) : (
                <Globe2 size={16} color="#4F46E5" />
              )}

              {team.founded_year && (
                <View className="flex-row items-center gap-2">
                  <CalendarDays size={16} color="#4F46E5" />

                  <Text className="text-sm text-gray-500 dark:text-gray-400">
                    Founded {team.founded_year}
                  </Text>
                </View>
              )}

              {team.competition && (
                <View className="flex-row items-center gap-2">
                  <Trophy size={16} color="#4F46E5" />

                  <AppLink
                    href={`/sports/competitions/${team.competition.id}`}
                  >
                    <Text className="text-sm text-gray-500 dark:text-gray-400">
                      {team.competition.name}
                    </Text>
                  </AppLink>
                </View>
              )}
            </View>
          </View>
        </View>
      </View>

      <TeamNavigation teamId={teamId} />
    </View>
  );
}

function TeamNavigation({
  teamId,
}: {
  teamId: string | number;
}) {
  const links = [
    {
      label: "Overview",
      href: `/sports/teams/${teamId}`,
    },
    {
      label: "Matches",
      href: `/sports/teams/${teamId}/matches`,
    },
    {
      label: "Results",
      href: `/sports/teams/${teamId}/results`,
    },
  ];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      className="border-t border-gray-200 dark:border-gray-800"
      contentContainerClassName="flex-row px-2"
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