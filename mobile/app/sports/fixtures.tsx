import {
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Filter,
  Loader2,
  RefreshCw,
} from "lucide-react-native";
import {
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import SportsHeader from "@/components/sports/SportsHeader";
import UpcomingMatchCard from "@/components/sports/UpcomingMatchCard";
import SportsAd from "@/components/sports/SportsAd";
import { useMatches } from "@/hooks/sports/useMatches";

type DateFilter = "yesterday" | "today" | "tomorrow";

export default function FixturesPage() {
  const [selectedDate, setSelectedDate] =
    useState<DateFilter>("today");

  const loadingMoreRef = useRef(false);

  const date = useMemo(() => {
    const value = new Date();

    if (selectedDate === "yesterday") {
      value.setDate(value.getDate() - 1);
    }

    if (selectedDate === "tomorrow") {
      value.setDate(value.getDate() + 1);
    }

    return formatApiDate(value);
  }, [selectedDate]);

  const {
    matches,
    loading: isLoading,
    loadingMore,
    error,
    hasMore,
    loadMore,
    refetch,
  } = useMatches({ date });

  useEffect(() => {
    loadingMoreRef.current = loadingMore;
  }, [loadingMore]);

  useEffect(() => {
    loadingMoreRef.current = false;
  }, [date]);

  const fixtures = useMemo(() => {
    return (matches ?? []).filter((match) => {
      const statuses = [
        match.status,
        match.status_short,
        match.status_long,
      ]
        .filter(Boolean)
        .map((value) => value!.toLowerCase().trim());

      const isLive =
        match.is_live === true ||
        statuses.some((status) =>
          [
            "live",
            "1h",
            "2h",
            "ht",
            "et",
            "bt",
            "p",
            "pen",
            "penalty",
            "halftime",
            "extra_time",
            "first_half",
            "second_half",
          ].includes(status)
        );

      const isFinished =
        match.is_finished === true ||
        statuses.some((status) =>
          [
            "finished",
            "ft",
            "aet",
            "pens",
            "full_time",
            "match finished",
            "awarded",
          ].includes(status)
        );

      const isUnavailable =
        match.is_postponed === true ||
        statuses.some((status) =>
          [
            "cancelled",
            "canceled",
            "postponed",
            "abandoned",
            "suspended",
            "susp",
            "int",
          ].includes(status)
        );

      return !isLive && !isFinished && !isUnavailable;
    });
  }, [matches]);

  const groupedFixtures = useMemo(
    () => groupFixturesByCompetition(fixtures),
    [fixtures]
  );

  const handleLoadMore = () => {
    if (
      !hasMore ||
      isLoading ||
      loadingMore ||
      loadingMoreRef.current
    ) {
      return;
    }

    loadingMoreRef.current = true;
    void loadMore();
  };

  const handleScroll = (event: any) => {
    const {
      layoutMeasurement,
      contentOffset,
      contentSize,
    } = event.nativeEvent;

    const distanceFromBottom =
      contentSize.height -
      (layoutMeasurement.height + contentOffset.y);

    if (distanceFromBottom < 400) {
      handleLoadMore();
    }
  };

  const handleRefresh = () => {
    loadingMoreRef.current = false;
    void refetch?.();
  };

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Fixtures"
        subtitle="Upcoming football matches and fixtures"
      />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 20,
          paddingBottom: 112,
        }}
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={400}
      >
        <View className="w-full">
          {/* Page heading */}
          <View className="mb-6">
            <View className="mb-4 flex-row items-center justify-between gap-4">
              <View className="min-w-0 flex-1">
                <View className="mb-2 flex-row items-center gap-2">
                  <View className="h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/30">
                    <CalendarDays
                      size={20}
                      color="#4f46e5"
                    />
                  </View>

                  <Text className="text-2xl font-extrabold text-gray-900 dark:text-white">
                    Fixtures
                  </Text>
                </View>

                <Text className="text-sm text-gray-500 dark:text-gray-400">
                  Find upcoming matches from your
                  favourite competitions.
                </Text>
              </View>

              <Pressable
                onPress={handleRefresh}
                disabled={isLoading}
                className={`h-10 flex-row items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 dark:border-gray-800 dark:bg-gray-900 ${
                  isLoading ? "opacity-60" : ""
                }`}
              >
                <RefreshCw
                  size={16}
                  color="#6b7280"
                />

                <Text className="text-xs font-bold text-gray-600 dark:text-gray-400">
                  Refresh
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Date selector */}
          <View className="mb-6 overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
            <View className="flex-row items-center">
              <Pressable
                onPress={() => setSelectedDate("yesterday")}
                className={`flex-1 flex-row items-center justify-center gap-1.5 px-2 py-4 ${
                  selectedDate === "yesterday"
                    ? "bg-indigo-600"
                    : ""
                }`}
              >
                <ChevronLeft
                  size={14}
                  color={
                    selectedDate === "yesterday"
                      ? "#ffffff"
                      : "#6b7280"
                  }
                />

                <Text
                  className={`text-xs font-bold ${
                    selectedDate === "yesterday"
                      ? "text-white"
                      : "text-gray-500 dark:text-gray-400"
                  }`}
                >
                  Yesterday
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setSelectedDate("today")}
                className={`flex-1 flex-row items-center justify-center gap-1.5 border-x border-gray-200 px-2 py-4 dark:border-gray-800 ${
                  selectedDate === "today"
                    ? "bg-indigo-600"
                    : ""
                }`}
              >
                <CalendarDays
                  size={14}
                  color={
                    selectedDate === "today"
                      ? "#ffffff"
                      : "#6b7280"
                  }
                />

                <Text
                  className={`text-xs font-bold ${
                    selectedDate === "today"
                      ? "text-white"
                      : "text-gray-500 dark:text-gray-400"
                  }`}
                >
                  Today
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setSelectedDate("tomorrow")}
                className={`flex-1 flex-row items-center justify-center gap-1.5 px-2 py-4 ${
                  selectedDate === "tomorrow"
                    ? "bg-indigo-600"
                    : ""
                }`}
              >
                <Text
                  className={`text-xs font-bold ${
                    selectedDate === "tomorrow"
                      ? "text-white"
                      : "text-gray-500 dark:text-gray-400"
                  }`}
                >
                  Tomorrow
                </Text>

                <ChevronRight
                  size={14}
                  color={
                    selectedDate === "tomorrow"
                      ? "#ffffff"
                      : "#6b7280"
                  }
                />
              </Pressable>
            </View>
          </View>

          {/* Top ad */}
          <View className="mb-6">
            <SportsAd />
          </View>

          {/* Fixtures */}
          {isLoading ? (
            <LoadingState />
          ) : error && fixtures.length === 0 ? (
            <ErrorState onRetry={handleRefresh} />
          ) : fixtures.length === 0 ? (
            <EmptyState />
          ) : (
            <View className="gap-6">
              {groupedFixtures.map((group, index) => {
                const isEveryFourthGroup =
                  (index + 1) % 4 === 0;

                const hasMoreGroups =
                  index + 1 < groupedFixtures.length;

                return (
                  <Fragment key={group.key}>
                    <FixtureGroup
                      name={group.name}
                      logo={group.logo}
                      country={group.country}
                      matches={group.matches}
                    />

                    {isEveryFourthGroup && hasMoreGroups && (
                      <SportsAd />
                    )}
                  </Fragment>
                );
              })}

              {/* Load more */}
              {hasMore && (
                <View className="min-h-16 items-center justify-center py-6">
                  {loadingMore && (
                    <View className="flex-row items-center gap-2">
                      <Loader2
                        size={20}
                        color="#6b7280"
                      />

                      <Text className="text-sm font-medium text-gray-500 dark:text-gray-400">
                        Loading more fixtures...
                      </Text>
                    </View>
                  )}
                </View>
              )}

              {/* Pagination error */}
              {error && fixtures.length > 0 && (
                <View className="mt-2 items-center">
                  <Text className="mb-3 text-center text-sm text-red-500">
                    Unable to load more fixtures.
                  </Text>

                  <Pressable
                    onPress={handleLoadMore}
                    disabled={loadingMore}
                    className="rounded-xl bg-indigo-600 px-4 py-2"
                  >
                    <Text className="text-xs font-bold text-white">
                      Try again
                    </Text>
                  </Pressable>
                </View>
              )}

              {/* End of fixtures */}
              {!hasMore && fixtures.length > 0 && (
                <Text className="py-8 text-center text-xs text-gray-400 dark:text-gray-500">
                  You've reached the end of the fixtures.
                </Text>
              )}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function FixtureGroup({
  name,
  logo,
  country,
  matches,
}: {
  name: string;
  logo?: string;
  country?: string;
  matches: any[];
}) {
  return (
    <View>
      {/* Competition heading */}
      <View className="mb-3 flex-row items-center justify-between">
        <View className="min-w-0 flex-1 flex-row items-center gap-2.5">
          <View className="h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white p-1.5 dark:border-gray-800 dark:bg-gray-900">
            {logo ? (
              <Image
                source={{ uri: logo }}
                resizeMode="contain"
                className="h-full w-full"
              />
            ) : (
              <Filter
                size={16}
                color="#4f46e5"
              />
            )}
          </View>

          <View className="min-w-0 flex-1">
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              className="text-sm font-extrabold text-gray-900 dark:text-white"
            >
              {name}
            </Text>

            {country ? (
              <Text
                numberOfLines={1}
                className="mt-0.5 text-[11px] text-gray-500 dark:text-gray-400"
              >
                {country}
              </Text>
            ) : null}

            <Text className="text-[11px] text-gray-400 dark:text-gray-500">
              {matches.length}{" "}
              {matches.length === 1 ? "fixture" : "fixtures"}
            </Text>
          </View>
        </View>
      </View>

      {/* Fixtures */}
      <View className="gap-3">
        {matches.map((match) => (
          <UpcomingMatchCard
            key={match.id}
            match={match}
          />
        ))}
      </View>
    </View>
  );
}

function LoadingState() {
  return (
    <View className="gap-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <View
          key={index}
          className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900"
        >
          <View className="mb-5 flex-row justify-between">
            <View className="gap-2">
              <View className="h-3 w-28 rounded bg-gray-200 dark:bg-gray-800" />
              <View className="h-2.5 w-20 rounded bg-gray-100 dark:bg-gray-800" />
            </View>

            <View className="h-6 w-16 rounded-full bg-gray-100 dark:bg-gray-800" />
          </View>

          <View className="flex-row items-center justify-between gap-4">
            <View className="flex-1 flex-row items-center justify-end gap-2">
              <View className="h-3 w-20 rounded bg-gray-200 dark:bg-gray-800" />
              <View className="h-10 w-10 rounded-full bg-gray-200 dark:bg-gray-800" />
            </View>

            <View className="h-9 w-12 rounded-xl bg-gray-100 dark:bg-gray-800" />

            <View className="flex-1 flex-row items-center gap-2">
              <View className="h-10 w-10 rounded-full bg-gray-200 dark:bg-gray-800" />
              <View className="h-3 w-20 rounded bg-gray-200 dark:bg-gray-800" />
            </View>
          </View>
        </View>
      ))}
    </View>
  );
}

function ErrorState({
  onRetry,
}: {
  onRetry?: () => void;
}) {
  return (
    <View className="rounded-2xl border border-gray-200 bg-white px-5 py-12 dark:border-gray-800 dark:bg-gray-900">
      <View className="items-center">
        <View className="h-12 w-12 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800">
          <RefreshCw
            size={20}
            color="#6b7280"
          />
        </View>

        <Text className="mt-4 text-center text-base font-bold text-gray-900 dark:text-white">
          Unable to load fixtures
        </Text>

        <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
          We couldn't retrieve the fixtures right now.
          Please try again.
        </Text>

        <Pressable
          onPress={onRetry}
          className="mt-5 flex-row items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5"
        >
          <RefreshCw
            size={14}
            color="#ffffff"
          />

          <Text className="text-xs font-bold text-white">
            Try again
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

function EmptyState() {
  return (
    <View className="rounded-2xl border border-gray-200 bg-white px-5 py-14 dark:border-gray-800 dark:bg-gray-900">
      <View className="items-center">
        <View className="h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 dark:bg-gray-800">
          <CalendarDays
            size={24}
            color="#9ca3af"
          />
        </View>

        <Text className="mt-4 text-center text-base font-bold text-gray-900 dark:text-white">
          No fixtures found
        </Text>

        <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
          There are no upcoming matches available
          for the selected date.
        </Text>
      </View>
    </View>
  );
}

function groupFixturesByCompetition(matches: any[]) {
  const groups = new Map<
    string,
    {
      key: string;
      name: string;
      logo?: string;
      country?: string;
      matches: any[];
    }
  >();

  matches.forEach((match) => {
    const competition = match.competition;

    const key =
      competition?.id?.toString() ??
      competition?.name ??
      "other";

    if (!groups.has(key)) {
      groups.set(key, {
        key,
        name: competition?.name ?? "Other Fixtures",
        logo:
          competition?.logo_url ??
          competition?.logo,
        country:
          typeof competition?.country === "string"
            ? competition.country
            : competition?.country?.name,
        matches: [],
      });
    }

    groups.get(key)!.matches.push(match);
  });

  return Array.from(groups.values());
}

function formatApiDate(date: Date) {
  const year = date.getFullYear();

  const month = String(date.getMonth() + 1).padStart(2, "0");

  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}