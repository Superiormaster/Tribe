// src/components/sports/TeamMatches.tsx

import AppLink from "@/components/AppLink";

import {
  Image,
  Text,
  View,
} from "react-native";

import {
  ArrowRight,
  CalendarDays,
  ChevronRight,
  Clock,
  Trophy,
} from "lucide-react-native";

import type { TeamMatch } from "@/hooks/sports/useTeamMatches";

interface TeamMatchesProps {
  matches?: TeamMatch[];
  title?: string;
  limit?: number;
  loading?: boolean;
  showViewAll?: boolean;
  viewAllHref?: string;
  emptyMessage?: string;
}

export default function TeamMatches({
  matches = [],
  title = "Team Matches",
  limit = 6,
  loading = false,
  showViewAll = true,
  viewAllHref = "/sports/matches",
  emptyMessage = "No matches available for this team.",
}: TeamMatchesProps) {
  const visibleMatches = matches.slice(0, limit);

  return (
    <View className="w-full">
      {/* Header */}
      <View className="mb-4 flex-row items-center justify-between gap-3">
        <View className="flex-1">
          <View className="flex-row items-center gap-2">
            <View className="h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-950/30">
              <CalendarDays size={16} color="#4F46E5" />
            </View>

            <Text className="text-lg font-bold text-gray-900 dark:text-white">
              {title}
            </Text>
          </View>

          <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Fixtures and recent results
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

            <ArrowRight size={16} color="#4F46E5" />
          </AppLink>
        )}
      </View>

      {/* Match List */}
      <View className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        {loading ? (
          <LoadingState />
        ) : visibleMatches.length === 0 ? (
          <EmptyState message={emptyMessage} />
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
    </View>
  );
}

function MatchRow({
  match,
}: {
  match: TeamMatch;
}) {
  const kickoff = match.kickoff_at;

  const isLive =
    match.is_live ||
    [
      "first_half",
      "half_time",
      "second_half",
      "extra_time",
      "penalty",
    ].includes(match.status);

  const isFinished =
    match.is_finished ||
    match.status === "finished";

  const venue = getVenueName(match);

  return (
    <AppLink
      href={`/sports/matches/${match.id}`}
      className="p-4"
    >
      <View className="flex-row items-center gap-3">
        {/* Date / Status */}
        <View className="w-16 shrink-0 items-center justify-center border-r border-gray-200 pr-3 dark:border-gray-800">
          {isLive ? (
            <>
              <View className="flex-row items-center gap-1.5">
                <View className="h-1.5 w-1.5 rounded-full bg-red-600" />

                <Text className="text-xs font-bold uppercase text-red-600 dark:text-red-400">
                  Live
                </Text>
              </View>

              <Text className="mt-1 text-xs font-semibold text-gray-500 dark:text-gray-400">
                {getMatchMinute(match)}
              </Text>
            </>
          ) : isFinished ? (
            <>
              <Text className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">
                FT
              </Text>

              <Text className="mt-1 text-[11px] text-gray-400 dark:text-gray-500">
                {formatDate(kickoff)}
              </Text>
            </>
          ) : (
            <>
              <Clock size={16} color="#4F46E5" />

              <Text className="mt-1 text-xs font-bold text-gray-900 dark:text-white">
                {formatTime(kickoff)}
              </Text>

              <Text className="mt-0.5 text-[10px] text-gray-400 dark:text-gray-500">
                {formatDate(kickoff)}
              </Text>
            </>
          )}
        </View>

        {/* Teams */}
        <View className="min-w-0 flex-1">
          <View className="mb-2 flex-row items-center gap-1.5">
            <Trophy size={12} color="#4F46E5" />

            <Text
              numberOfLines={1}
              className="flex-1 text-[11px] font-medium text-gray-400 dark:text-gray-500"
            >
              {match.competition?.name || "Football"}
            </Text>
          </View>

          <TeamRow
            name={match.homeTeam?.name ?? "Home"}
            logo={match.homeTeam?.logo_url ?? undefined}
            score={match.home_score ?? undefined}
          />

          <View className="my-1.5 border-t border-gray-100 dark:border-gray-800" />

          <TeamRow
            name={match.awayTeam?.name ?? "Away"}
            logo={match.awayTeam?.logo_url ?? undefined}
            score={match.away_score ?? undefined}
          />

          {/* Venue */}
          {venue ? (
            <Text
              numberOfLines={1}
              className="mt-2 text-[10px] text-gray-400 dark:text-gray-500"
            >
              {venue}
            </Text>
          ) : null}
        </View>

        <ChevronRight
          size={20}
          color="#9CA3AF"
        />
      </View>
    </AppLink>
  );
}

function formatDate(date?: string | null) {
  if (!date) return "";

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) {
    return "";
  }

  return value.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
}

function formatTime(date?: string | null) {
  if (!date) return "";

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) {
    return "";
  }

  return value.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function getVenueName(match: any): string {
  const venue =
    match.venue ??
    match.venue_name ??
    null;

  if (typeof venue === "string") {
    return venue;
  }

  if (venue && typeof venue === "object") {
    return (
      venue.name ??
      venue.venue_name ??
      venue.stadium ??
      ""
    );
  }

  return "";
}

function getMatchMinute(match: any): string {
  if (
    match.elapsed_minutes !== undefined &&
    match.elapsed_minutes !== null
  ) {
    return `${match.elapsed_minutes}'`;
  }

  if (match.status === "halftime") {
    return "HT";
  }

  return "";
}

function TeamRow({
  name,
  logo,
  score,
}: {
  name: string;
  logo?: string;
  score?: number;
}) {
  return (
    <View className="flex-row items-center gap-2.5">
      <View className="h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
        {logo ? (
          <Image
            source={{ uri: logo }}
            resizeMode="contain"
            className="h-full w-full"
          />
        ) : (
          <Text className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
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

      {score !== undefined && (
        <Text className="min-w-[18px] text-right text-sm font-extrabold text-gray-900 dark:text-white">
          {score}
        </Text>
      )}
    </View>
  );
}

function LoadingState() {
  return (
    <View>
      {Array.from({ length: 5 }).map((_, index) => (
        <View
          key={index}
          className="flex-row items-center gap-4 border-b border-gray-200 p-4 dark:border-gray-800"
        >
          <View className="h-10 w-16 rounded bg-gray-200 dark:bg-gray-800" />

          <View className="flex-1 gap-3">
            <View className="h-3 w-32 rounded bg-gray-200 dark:bg-gray-800" />

            <View className="h-4 w-3/4 rounded bg-gray-200 dark:bg-gray-800" />

            <View className="h-4 w-2/3 rounded bg-gray-200 dark:bg-gray-800" />
          </View>

          <View className="h-5 w-5 rounded bg-gray-200 dark:bg-gray-800" />
        </View>
      ))}
    </View>
  );
}

function EmptyState({
  message,
}: {
  message: string;
}) {
  return (
    <View className="items-center px-6 py-12">
      <CalendarDays
        size={40}
        color="#9CA3AF"
      />

      <Text className="mt-3 font-semibold text-gray-900 dark:text-gray-100">
        No matches
      </Text>

      <Text className="mt-1 text-center text-sm text-gray-500 dark:text-gray-400">
        {message}
      </Text>
    </View>
  );
}