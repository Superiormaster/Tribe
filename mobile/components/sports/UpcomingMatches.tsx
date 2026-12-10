// src/components/sports/UpcomingMatches.tsx

import React from "react";
import {
  Image,
  Pressable,
  Text,
  View,
} from "react-native";

import AppLink from "@/components/AppLink";
import {
  CalendarDays,
  ChevronRight,
  Clock,
} from "lucide-react-native";

import type { Match } from "@/utils/sports/types/sports";
import { getMatchStatusLabel } from "@/components/sports/MatchStatus";

interface UpcomingMatchesProps {
  matches?: Match[];
  title?: string;
  limit?: number;
  showViewAll?: boolean;
  viewAllHref?: string;
  loading?: boolean;
}

function formatMatchDate(kickoffAt: string) {
  const value = new Date(kickoffAt);

  if (Number.isNaN(value.getTime())) {
    return "";
  }

  return value.toLocaleDateString("en-NG", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Lagos",
  });
}

function formatKickoff(kickoffAt: string) {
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

export default function UpcomingMatches({
  matches = [],
  title = "Upcoming Matches",
  limit = 5,
  showViewAll = true,
  viewAllHref = "/sports/fixtures",
  loading = false,
}: UpcomingMatchesProps) {
  const visibleMatches = matches
    .filter((match) => {
      const status = match.status?.toLowerCase();

      return (
        match.is_live !== true &&
        match.is_finished !== true &&
        ![
          "live",
          "halftime",
          "penalty",
          "finished",
          "ft",
          "full_time",
          "cancelled",
          "postponed",
          "abandoned",
        ].includes(status)
      );
    })
    .slice(0, limit);

  return (
    <View className="w-full">
      {/* HEADER */}
      <View className="mb-4 flex-row items-center justify-between gap-3">
        <View className="flex-1">
          <Text className="text-lg font-bold text-gray-900 dark:text-white">
            {title}
          </Text>

          <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Don't miss the next big games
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

            <ChevronRight
              size={16}
              color="#6366f1"
            />
          </AppLink>
        )}
      </View>

      {/* MATCH LIST */}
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
                <MatchRow match={match} />
              </View>
            ))}
          </View>
        )}
      </View>

      {/* VIEW ALL */}
      {showViewAll && (
        <AppLink
          href={viewAllHref}
          className="mt-3 w-full"
        >
          <View className="min-h-12 flex-row items-center justify-center gap-1 rounded-xl border border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900">
            <Text className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
              View all fixtures
            </Text>

            <ChevronRight
              size={16}
              color="#6366f1"
            />
          </View>
        </AppLink>
      )}
    </View>
  );
}

function MatchRow({ match }: { match: Match }) {
  return (
    <AppLink
      href={`/sports/matches/${match.id}`}
      className="w-full"
    >
      <View className="p-4">
        <View className="flex-row items-center gap-3">
          {/* MATCH DETAILS */}
          <View className="min-w-0 flex-1">
            <View className="mb-3 flex-row items-center justify-between gap-2">
              <Text
                numberOfLines={1}
                className="flex-1 text-xs text-gray-500 dark:text-gray-400"
              >
                {match.competition.name}
              </Text>

              <Text className="shrink-0 text-xs text-gray-500 dark:text-gray-400">
                {formatMatchDate(match.kickoff_at)}
              </Text>
            </View>

            <View className="gap-3">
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

          {/* KICKOFF AND STATUS */}
          <View className="shrink-0 items-end gap-2">
            <View className="flex-row items-center gap-1.5">
              <Clock
                size={16}
                color="#6366f1"
              />

              <Text className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {formatKickoff(match.kickoff_at)}
              </Text>
            </View>

            <View className="rounded-full bg-gray-100 px-2.5 py-1 dark:bg-gray-800">
              <Text className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
                {getMatchStatusLabel(match.status)}
              </Text>
            </View>
          </View>

          <ChevronRight
            size={20}
            color="#9ca3af"
          />
        </View>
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
    <View className="flex-row items-center gap-3">
      <View className="h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
        {logo ? (
          <Image
            source={{ uri: logo }}
            resizeMode="contain"
            className="h-full w-full"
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
      {Array.from({ length: 4 }).map((_, index) => (
        <View
          key={index}
          className="border-b border-gray-200 p-4 dark:border-gray-800"
        >
          <View className="mb-4 h-3 w-32 rounded bg-gray-200 dark:bg-gray-800" />

          <View className="gap-3">
            <View className="h-5 w-3/4 rounded bg-gray-200 dark:bg-gray-800" />

            <View className="h-5 w-2/3 rounded bg-gray-200 dark:bg-gray-800" />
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
        color="#9ca3af"
      />

      <Text className="mt-3 text-center font-semibold text-gray-900 dark:text-gray-100">
        No upcoming matches
      </Text>

      <Text className="mt-1 text-center text-sm text-gray-500 dark:text-gray-400">
        Check back later for upcoming fixtures.
      </Text>
    </View>
  );
}