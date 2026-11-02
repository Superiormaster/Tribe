import {
  CalendarDays,
  ChevronRight,
  Clock,
} from "lucide-react-native";
import { Pressable, Text, View, Image } from "react-native";

import type { Match } from "@/utils/sports/types/sports";
import { getMatchStatusLabel } from "@/components/sports/MatchStatus";
import { useNavigation } from "@/utils/useNavigation";

interface UpcomingMatchesProps {
  matches?: Match[];
  title?: string;
  limit?: number;
  showViewAll?: boolean;
  viewAllHref?: string;
  loading?: boolean;
}

function formatMatchDate(date: string) {
  const value = new Date(date);

  if (Number.isNaN(value.getTime())) {
    return date;
  }

  return value.toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function formatKickoff(date: string, kickoffTime?: string) {
  if (kickoffTime) {
    return kickoffTime;
  }

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) {
    return "";
  }

  return value.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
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
  const visibleMatches = matches.slice(0, limit);
  const navigation = useNavigation();

  const handleViewAll = () => {
    navigation.push(viewAllHref);
  };

  return (
    <View className="w-full">
      {/* Header */}
      <View className="mb-4 flex-row items-center justify-between">
        <View className="flex-1">
          <Text className="text-lg font-bold text-gray-900 dark:text-white">
            {title}
          </Text>

          <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Don't miss the next big games
          </Text>
        </View>

        {showViewAll && (
          <Pressable
            onPress={handleViewAll}
            className="ml-3 hidden flex-row items-center gap-1 active:opacity-70"
          >
            <Text className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
              View all
            </Text>

            <ChevronRight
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
          <EmptyState />
        ) : (
          <View>
            {visibleMatches.map((match, index) => (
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
            ))}
          </View>
        )}
      </View>

      {/* Mobile View All */}
      {showViewAll && (
        <Pressable
          onPress={handleViewAll}
          className="mt-3 flex-row items-center justify-center gap-1 rounded-xl border border-gray-200 bg-white px-4 py-3 active:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:active:bg-gray-800"
        >
          <Text className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
            View all fixtures
          </Text>

          <ChevronRight
            size={16}
            color="#6366F1"
          />
        </Pressable>
      )}
    </View>
  );
}

function MatchRow({ match }: { match: Match }) {
  const navigation = useNavigation();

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
      <View className="flex-row items-center gap-4">
        {/* Match information */}
        <View className="min-w-0 flex-1">
          {/* Competition + Date */}
          <View className="mb-3 flex-row items-center gap-2">
            <Text
              numberOfLines={1}
              className="flex-1 text-xs text-gray-500 dark:text-gray-400"
            >
              {match.competition.name}
            </Text>

            <Text className="text-xs text-gray-400 dark:text-gray-600">
              •
            </Text>

            <Text className="shrink-0 text-xs text-gray-500 dark:text-gray-400">
              {formatMatchDate(match.date)}
            </Text>
          </View>

          {/* Teams */}
          <View className="gap-3">
            <TeamRow
              name={match.homeTeam.name}
              logo={match.homeTeam.logo}
            />

            <TeamRow
              name={match.awayTeam.name}
              logo={match.awayTeam.logo}
            />
          </View>
        </View>

        {/* Kickoff + Status */}
        <View className="shrink-0 items-end gap-2">
          <View className="flex-row items-center gap-1.5">
            <Clock
              size={16}
              color="#6366F1"
            />

            <Text className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {formatKickoff(
                match.date,
                match.kickoffTime
              )}
            </Text>
          </View>

          <View className="rounded-full bg-gray-100 px-2.5 py-1 dark:bg-gray-800">
            <Text className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
              {getMatchStatusLabel(match.status)}
            </Text>
          </View>
        </View>

        {/* Arrow */}
        <ChevronRight
          size={20}
          color="rgba(156,163,175,0.5)"
        />
      </View>
    </Pressable>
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
      {Array.from({ length: 4 }).map(
        (_, index) => (
          <View
            key={index}
            className={[
              "p-4",
              index > 0
                ? "border-t border-gray-200 dark:border-gray-800"
                : "",
            ].join(" ")}
          >
            <View className="mb-4 h-3 w-32 rounded bg-gray-200 dark:bg-gray-800" />

            <View className="gap-3">
              <View className="h-5 w-3/4 rounded bg-gray-200 dark:bg-gray-800" />

              <View className="h-5 w-2/3 rounded bg-gray-200 dark:bg-gray-800" />
            </View>
          </View>
        )
      )}
    </View>
  );
}

function EmptyState() {
  return (
    <View className="items-center justify-center px-6 py-12">
      <CalendarDays
        size={40}
        color="#D1D5DB"
      />

      <Text className="mt-3 font-semibold text-gray-900 dark:text-gray-100">
        No upcoming matches
      </Text>

      <Text className="mt-1 text-center text-sm text-gray-500 dark:text-gray-400">
        Check back later for upcoming fixtures.
      </Text>
    </View>
  );
}