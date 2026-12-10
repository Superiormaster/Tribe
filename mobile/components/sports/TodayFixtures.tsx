// src/components/sports/TodayFixtures.tsx

import { Image, Text, View } from "react-native";

import AppLink from "@/components/AppLink";

import {
  CalendarDays,
  ChevronRight,
  Clock,
} from "lucide-react-native";

import type { Match } from "@/utils/sports/types/sports";

interface TodayFixturesProps {
  matches?: Match[];
  title?: string;
  limit?: number;
  loading?: boolean;
  showViewAll?: boolean;
  viewAllHref?: string;
}

function formatTime(kickoffAt: string) {
  const value = new Date(kickoffAt);

  if (Number.isNaN(value.getTime())) {
    return "";
  }

  return value.toLocaleTimeString("en-NG", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Africa/Lagos",
  });
}

function formatCompetition(match: Match) {
  return match.competition.short_name || match.competition.name;
}

export default function TodayFixtures({
  matches = [],
  title = "Today's Fixtures",
  limit = 10,
  loading = false,
  showViewAll = true,
  viewAllHref = "/sports/fixtures",
}: TodayFixturesProps) {
  const visibleMatches = matches.slice(0, limit);

  return (
    <View className="w-full">
      {/* Header */}
      <View className="mb-4 flex-row items-center justify-between">
        <View className="flex-1">
          <View className="flex-row items-center gap-2">
            <CalendarDays size={20} color="#4F46E5" />

            <Text className="text-lg font-bold text-gray-900 dark:text-white">
              {title}
            </Text>
          </View>

          <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            All today's scheduled matches
          </Text>
        </View>

        {showViewAll && (
          <AppLink
            href={viewAllHref}
            className="flex-row items-center gap-1"
          >
            <Text className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
              View all
            </Text>

            <ChevronRight size={16} color="#4F46E5" />
          </AppLink>
        )}
      </View>

      {/* Fixtures */}
      <View className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        {loading ? (
          <LoadingState />
        ) : visibleMatches.length === 0 ? (
          <EmptyState />
        ) : (
          <View>
            {visibleMatches.map((match, index) => (
              <View
                key={match.id}
                className={
                  index !== visibleMatches.length - 1
                    ? "border-b border-gray-200 dark:border-gray-800"
                    : ""
                }
              >
                <FixtureRow match={match} />
              </View>
            ))}
          </View>
        )}
      </View>

      {/* Mobile view-all button */}
      {showViewAll && (
        <View className="mt-3">
          <AppLink
            href={viewAllHref}
            className="flex-row items-center justify-center gap-1 rounded-xl border border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900"
          >
            <Text className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
              View all fixtures
            </Text>

            <ChevronRight size={16} color="#4F46E5" />
          </AppLink>
        </View>
      )}
    </View>
  );
}

function FixtureRow({
  match,
}: {
  match: Match;
}) {
  return (
    <AppLink
      href={`/sports/matches/${match.id}`}
      className="p-4"
    >
      <View className="flex-row items-center gap-4">
        {/* Kickoff time */}
        <View className="w-20 shrink-0 items-center justify-center border-r border-gray-200 pr-4 dark:border-gray-800">
          <Clock
            size={16}
            color="#4F46E5"
            style={{ marginBottom: 4 }}
          />

          <Text className="text-sm font-bold text-gray-900 dark:text-white">
            {formatTime(match.kickoff_at)}
          </Text>
        </View>

        {/* Competition and teams */}
        <View className="min-w-0 flex-1">
          <Text
            numberOfLines={1}
            className="mb-3 text-xs font-medium text-gray-500 dark:text-gray-400"
          >
            {formatCompetition(match)}
          </Text>

          <View className="gap-2.5">
            <TeamRow
              name={match.homeTeam.name}
              logo={match.homeTeam.logo_url ?? undefined}
            />

            <TeamRow
              name={match.awayTeam.name}
              logo={match.awayTeam.logo_url ?? undefined}
            />
          </View>
        </View>

        <ChevronRight
          size={20}
          color="#9CA3AF"
        />
      </View>
    </AppLink>
  );
}

function TeamRow({
  name,
  logo,
}: {
  name: string;
  logo?: string;
}) {
  return (
    <View className="min-w-0 flex-row items-center gap-3">
      <View className="h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
        {logo ? (
          <Image
            source={{ uri: logo }}
            className="h-full w-full"
            resizeMode="contain"
          />
        ) : (
          <Text className="text-xs font-bold text-gray-400">
            {name.charAt(0)}
          </Text>
        )}
      </View>

      <Text
        numberOfLines={1}
        className="flex-1 text-sm font-medium text-gray-900 dark:text-gray-100"
      >
        {name}
      </Text>
    </View>
  );
}

function LoadingState() {
  return (
    <View>
      {Array.from({ length: 5 }).map((_, index) => (
        <View
          key={index}
          className={`p-4 ${
            index !== 4
              ? "border-b border-gray-200 dark:border-gray-800"
              : ""
          }`}
        >
          <View className="flex-row items-center gap-4">
            <View className="h-10 w-16 rounded bg-gray-200 dark:bg-gray-800" />

            <View className="flex-1 gap-3">
              <View className="h-3 w-28 rounded bg-gray-200 dark:bg-gray-800" />

              <View className="h-4 w-3/4 rounded bg-gray-200 dark:bg-gray-800" />

              <View className="h-4 w-2/3 rounded bg-gray-200 dark:bg-gray-800" />
            </View>
          </View>
        </View>
      ))}
    </View>
  );
}

function EmptyState() {
  return (
    <View className="items-center justify-center px-6 py-12">
      <CalendarDays
        size={40}
        color="#9CA3AF"
      />

      <Text className="mt-3 text-center font-semibold text-gray-900 dark:text-gray-100">
        No fixtures today
      </Text>

      <Text className="mt-1 max-w-sm text-center text-sm text-gray-500 dark:text-gray-400">
        There are no scheduled matches for today. Check the fixtures page
        for upcoming games.
      </Text>
    </View>
  );
}