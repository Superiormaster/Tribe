import {
  CalendarDays,
  ChevronRight,
  Clock,
} from "lucide-react-native";
import {
  Image,
  Pressable,
  Text,
  View,
} from "react-native";

import type { Match } from "@/utils/sports/types/sports";
import { useNavigation } from "@/utils/useNavigation";

interface TodayFixturesProps {
  matches?: Match[];
  title?: string;
  limit?: number;
  loading?: boolean;
  showViewAll?: boolean;
  viewAllHref?: string;
}

function formatTime(
  date: string,
  kickoffTime?: string
) {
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

function formatCompetition(match: Match) {
  return (
    match.competition.shortName ||
    match.competition.name
  );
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
  const navigation = useNavigation();

  const handleViewAll = () => {
    navigation.push(viewAllHref);
  };

  return (
    <View className="w-full">
      {/* Header */}
      <View className="mb-4 flex-row items-center justify-between">
        <View className="flex-1">
          <View className="flex-row items-center gap-2">
            <CalendarDays
              size={20}
              color="#6366F1"
            />

            <Text className="flex-1 text-lg font-bold text-gray-900 dark:text-white">
              {title}
            </Text>
          </View>

          <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            All today's scheduled matches
          </Text>
        </View>

        {showViewAll && (
          <Pressable
            onPress={handleViewAll}
            className="ml-3 flex-row items-center gap-1 active:opacity-70"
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

      {/* Fixtures */}
      <View className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        {loading ? (
          <LoadingState />
        ) : visibleMatches.length === 0 ? (
          <EmptyState />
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
                  <FixtureRow match={match} />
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

function FixtureRow({
  match,
}: {
  match: Match;
}) {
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
        {/* Kickoff */}
        <View className="w-20 shrink-0 items-center justify-center border-r border-gray-200 pr-4 dark:border-gray-800">
          <Clock
            size={16}
            color="#6366F1"
          />

          <Text className="mt-1 text-sm font-bold text-gray-900 dark:text-white">
            {formatTime(
              match.date,
              match.kickoffTime
            )}
          </Text>
        </View>

        {/* Teams */}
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
              logo={match.homeTeam.logo}
            />

            <TeamRow
              name={match.awayTeam.name}
              logo={match.awayTeam.logo}
            />
          </View>
        </View>

        {/* Venue */}
        {match.venue && (
          <View className="max-w-[90px] shrink-0 rounded-full bg-gray-100 px-3 py-1.5 dark:bg-gray-800">
            <Text
              numberOfLines={1}
              className="text-xs font-medium text-gray-500 dark:text-gray-400"
            >
              {match.venue}
            </Text>
          </View>
        )}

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
    <View className="min-w-0 flex-row items-center gap-3">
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
      {Array.from({ length: 5 }).map(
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
            <View className="flex-row items-center gap-4">
              <View className="h-10 w-16 rounded bg-gray-200 dark:bg-gray-800" />

              <View className="flex-1 gap-3">
                <View className="h-3 w-28 rounded bg-gray-200 dark:bg-gray-800" />

                <View className="h-4 w-3/4 rounded bg-gray-200 dark:bg-gray-800" />

                <View className="h-4 w-2/3 rounded bg-gray-200 dark:bg-gray-800" />
              </View>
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

      <Text className="mt-3 text-center font-semibold text-gray-900 dark:text-gray-100">
        No fixtures today
      </Text>

      <Text className="mt-1 max-w-sm text-center text-sm text-gray-500 dark:text-gray-400">
        There are no scheduled matches for
        today. Check the fixtures page for
        upcoming games.
      </Text>
    </View>
  );
}