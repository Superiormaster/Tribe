// src/components/sports/LiveMatches.tsx

import AppLink from "@/components/AppLink";

import {
  ChevronRight,
  CircleDot,
  Radio,
} from "lucide-react-native";

import {
  Image,
  Text,
  View,
} from "react-native";

import {
  getLiveElapsed,
} from "@/utils/sports/liveTime";

import type { Match } from "@/utils/sports/types/sports";

interface LiveMatchesProps {
  matches?: Match[];
  now?: number;
  title?: string;
  limit?: number;
  loading?: boolean;
  showViewAll?: boolean;
  viewAllHref?: string;
}

export default function LiveMatches({
  matches = [],
  title = "Live Matches",
  now = Date.now(),
  limit = 10,
  loading = false,
  showViewAll = true,
  viewAllHref = "/sports/live",
}: LiveMatchesProps) {
  const visibleMatches = matches.slice(0, limit);

  return (
    <View className="w-full">
      {/* Header */}
      <View className="mb-4 flex-row items-center justify-between">
        <View className="min-w-0 flex-1">
          <View className="flex-row flex-wrap items-center gap-2">
            <View className="h-7 w-7 items-center justify-center rounded-full bg-red-50 dark:bg-red-950/30">
              <Radio
                size={16}
                color="#dc2626"
              />
            </View>

            <Text className="text-lg font-bold text-gray-900 dark:text-white sm:text-xl">
              {title}
            </Text>

            {visibleMatches.length > 0 && (
              <View className="rounded-full bg-red-50 px-2 py-0.5 dark:bg-red-950/30">
                <Text className="text-[10px] font-bold uppercase tracking-wide text-red-600 dark:text-red-400">
                  Live
                </Text>
              </View>
            )}
          </View>

          <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Follow matches happening right now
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

      {/* Matches */}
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
                <LiveMatchRow
                  match={match}
                  now={now}
                />
              </View>
            ))}
          </View>
        )}
      </View>

      {/* View all */}
      {showViewAll && (
        <AppLink
          href={viewAllHref}
          className="mt-3 flex-row items-center justify-center gap-1 rounded-xl border border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900"
        >
          <Text className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
            View all live matches
          </Text>

          <ChevronRight
            size={16}
            color="#6366f1"
          />
        </AppLink>
      )}
    </View>
  );
}

function LiveMatchRow({
  match,
  now,
}: {
  match: Match;
  now?: number;
}) {
  const liveTime = getLiveElapsed(match, now);

  const minute = liveTime.label;

  const homeScore = match.score?.home ?? 0;
  const awayScore = match.score?.away ?? 0;

  return (
    <AppLink
      href={`/sports/matches/${match.id}`}
      className="p-4"
    >
      <View className="flex-row items-center gap-4">
        {/* Match time and competition */}
        <View className="w-16 shrink-0 items-center justify-center">
          <View className="flex-row items-center gap-1.5">
            <CircleDot
              size={14}
              color="#dc2626"
            />

            <Text className="text-xs font-bold uppercase text-red-600 dark:text-red-400">
              Live{/*}{minute}*/}
            </Text>
          </View>

          <Text
            numberOfLines={2}
            className="mt-1 text-center text-[11px] text-gray-400 dark:text-gray-500"
          >
            {match.competition.short_name ||
              match.competition.name}
          </Text>
        </View>

        {/* Teams and scores */}
        <View className="min-w-0 flex-1">
          <TeamRow
            name={match.homeTeam.name}
            logo={match.homeTeam.logo_url ?? undefined}
            score={homeScore}
          />

          <View className="my-2 border-t border-gray-100 dark:border-gray-800" />

          <TeamRow
            name={match.awayTeam.name}
            logo={match.awayTeam.logo_url ?? undefined}
            score={awayScore}
          />
        </View>

        {/* Live badge and arrow */}
        <View className="shrink-0 flex-row items-center gap-2">
          <View className="rounded-full bg-red-50 px-2.5 py-1 dark:bg-red-950/30">
            <Text className="text-[10px] font-bold uppercase text-red-600 dark:text-red-400">
              Live
            </Text>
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
  score,
}: {
  name: string;
  logo?: string;
  score: number;
}) {
  return (
    <View className="flex-row items-center gap-3">
      <View className="h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
        {logo ? (
          <Image
            source={{ uri: logo }}
            accessibilityLabel={name}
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
        className="min-w-0 flex-1 text-sm font-semibold text-gray-900 dark:text-gray-100"
      >
        {name}
      </Text>

      <Text className="min-w-[20px] text-right text-base font-bold text-gray-900 dark:text-white">
        {score}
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
          className={`p-4 ${
            index !== 3
              ? "border-b border-gray-200 dark:border-gray-800"
              : ""
          }`}
        >
          <View className="flex-row items-center gap-4">
            <View className="h-8 w-12 rounded bg-gray-200 dark:bg-gray-800" />

            <View className="min-w-0 flex-1">
              <View className="h-4 w-3/4 rounded bg-gray-200 dark:bg-gray-800" />

              <View className="my-3 h-px w-full bg-gray-200 dark:bg-gray-800" />

              <View className="h-4 w-2/3 rounded bg-gray-200 dark:bg-gray-800" />
            </View>

            <View className="h-5 w-5 rounded bg-gray-200 dark:bg-gray-800" />
          </View>
        </View>
      ))}
    </View>
  );
}

function EmptyState() {
  return (
    <View className="flex-col items-center justify-center px-6 py-12">
      <View className="h-12 w-12 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800">
        <Radio
          size={24}
          color="#9ca3af"
        />
      </View>

      <Text className="mt-3 text-center font-semibold text-gray-900 dark:text-gray-100">
        No live matches
      </Text>

      <Text className="mt-1 max-w-sm text-center text-sm text-gray-500 dark:text-gray-400">
        There are no matches being played right now.
        Check back during match time.
      </Text>
    </View>
  );
}