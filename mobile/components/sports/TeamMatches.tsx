// src/components/sports/TeamMatches.tsx

import {
  ArrowRight,
  CalendarDays,
  ChevronRight,
  Clock,
  Trophy,
} from "lucide-react-native";
import {
  Image,
  Pressable,
  Text,
  View,
} from "react-native";

import type { Match } from "@/utils/sports/types/sports";
import { useNavigation } from "@/utils/useNavigation";

interface TeamMatchesProps {
  matches?: Match[];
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
  const navigation = useNavigation();

  const handleViewAll = () => {
    navigation.push(viewAllHref);
  };

  return (
    <View className="w-full">
      {/* Header */}
      <View className="mb-4 flex-row items-center justify-between gap-4">
        <View className="flex-1">
          <View className="flex-row items-center gap-2">
            <View className="h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-950/30">
              <CalendarDays
                size={16}
                color="#6366F1"
              />
            </View>

            <Text className="flex-1 text-lg font-bold text-gray-900 dark:text-white">
              {title}
            </Text>
          </View>

          <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Fixtures and recent results
          </Text>
        </View>

        {showViewAll && (
          <Pressable
            onPress={handleViewAll}
            className="flex-row items-center gap-1 active:opacity-70"
          >
            <Text className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
              View all
            </Text>

            <ArrowRight
              size={16}
              color="#6366F1"
            />
          </Pressable>
        )}
      </View>

      {/* Matches */}
      <View className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        {loading ? (
          <LoadingState />
        ) : visibleMatches.length === 0 ? (
          <EmptyState message={emptyMessage} />
        ) : (
          <View>
            {visibleMatches.map(
              (match, index) => (
                <View
                  key={match.id}
                  className={
                    index > 0
                      ? "border-t border-gray-200 dark:border-gray-800"
                      : ""
                  }
                >
                  <MatchRow match={match} />
                </View>
              )
            )}
          </View>
        )}
      </View>

      {/* View all */}
      {showViewAll && (
        <Pressable
          onPress={handleViewAll}
          className="mt-3 flex-row items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 active:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:active:bg-gray-800"
        >
          <Text className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
            View all matches
          </Text>

          <ArrowRight
            size={16}
            color="#6366F1"
          />
        </Pressable>
      )}
    </View>
  );
}

function MatchRow({
  match,
}: {
  match: Match;
}) {
  const navigation = useNavigation();

  const isLive =
    match.status === "live" ||
    match.status === "halftime";

  const isFinished =
    match.status === "finished";

  const hasScore =
    match.score !== undefined &&
    match.score !== null;

  const handlePress = () => {
    navigation.push(
      `/sports/matches/${match.id}`
    );
  };

  return (
    <Pressable
      onPress={handlePress}
      className="p-4 active:bg-gray-50 dark:active:bg-gray-800/50"
    >
      <View className="flex-row items-center gap-3">
        {/* Date / Status */}
        <View className="w-16 shrink-0 items-center justify-center border-r border-gray-200 pr-3 dark:border-gray-800">
          {isLive ? (
            <>
              <View className="flex-row items-center gap-1.5">
                <View className="h-1.5 w-1.5 rounded-full bg-red-600 dark:bg-red-400" />

                <Text className="text-xs font-bold uppercase text-red-600 dark:text-red-400">
                  Live
                </Text>
              </View>

              <Text className="mt-1 text-xs font-semibold text-gray-500 dark:text-gray-400">
                {match.minute !== undefined
                  ? `${match.minute}'`
                  : match.status ===
                      "halftime"
                    ? "HT"
                    : ""}
              </Text>
            </>
          ) : isFinished ? (
            <>
              <Text className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">
                FT
              </Text>

              <Text className="mt-1 text-[11px] text-gray-400 dark:text-gray-500">
                {formatDate(match.date)}
              </Text>
            </>
          ) : (
            <>
              <Clock
                size={16}
                color="#6366F1"
              />

              <Text className="mt-1 text-xs font-bold text-gray-900 dark:text-white">
                {formatTime(
                  match.date,
                  match.kickoffTime
                )}
              </Text>

              <Text className="mt-0.5 text-[10px] text-gray-400 dark:text-gray-500">
                {formatDate(match.date)}
              </Text>
            </>
          )}
        </View>

        {/* Teams */}
        <View className="min-w-0 flex-1">
          <View className="mb-2 flex-row items-center gap-1.5">
            <Trophy
              size={12}
              color="#6366F1"
            />

            <Text
              numberOfLines={1}
              className="flex-1 text-[11px] font-medium text-gray-400 dark:text-gray-500"
            >
              {match.competition.shortName ||
                match.competition.name}
            </Text>
          </View>

          <TeamRow
            name={match.homeTeam.name}
            logo={match.homeTeam.logo}
            score={
              hasScore
                ? match.score?.home
                : undefined
            }
          />

          <View className="my-1.5 border-t border-gray-100 dark:border-gray-800" />

          <TeamRow
            name={match.awayTeam.name}
            logo={match.awayTeam.logo}
            score={
              hasScore
                ? match.score?.away
                : undefined
            }
          />
        </View>

        {/* Match Info */}
        {match.venue && (
          <View className="max-w-[90px] shrink-0">
            <Text
              numberOfLines={1}
              className="text-xs text-gray-400 dark:text-gray-500"
            >
              {match.venue}
            </Text>
          </View>
        )}

        <ChevronRight
          size={20}
          color="rgba(156,163,175,0.55)"
        />
      </View>
    </Pressable>
  );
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
    <View className="min-w-0 flex-row items-center gap-2.5">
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

function formatDate(date?: string) {
  if (!date) return "";

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) {
    return "";
  }

  return value.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
  });
}

function formatTime(
  date?: string,
  kickoffTime?: string
) {
  if (kickoffTime) {
    return kickoffTime;
  }

  if (!date) return "";

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) {
    return "";
  }

  return value.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function LoadingState() {
  return (
    <View>
      {Array.from({ length: 5 }).map(
        (_, index) => (
          <View
            key={index}
            className={[
              "flex-row items-center gap-4 p-4",
              index > 0
                ? "border-t border-gray-200 dark:border-gray-800"
                : "",
            ].join(" ")}
          >
            <View className="h-10 w-16 rounded bg-gray-200 dark:bg-gray-800" />

            <View className="flex-1 gap-3">
              <View className="h-3 w-32 rounded bg-gray-200 dark:bg-gray-800" />

              <View className="h-4 w-3/4 rounded bg-gray-200 dark:bg-gray-800" />

              <View className="h-4 w-2/3 rounded bg-gray-200 dark:bg-gray-800" />
            </View>

            <View className="h-5 w-5 rounded bg-gray-200 dark:bg-gray-800" />
          </View>
        )
      )}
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
        color="#D1D5DB"
      />

      <Text className="mt-3 text-center font-semibold text-gray-900 dark:text-gray-100">
        No matches
      </Text>

      <Text className="mt-1 text-center text-sm text-gray-500 dark:text-gray-400">
        {message}
      </Text>
    </View>
  );
}