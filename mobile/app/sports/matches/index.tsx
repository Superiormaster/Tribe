// src/app/sports/matches/page.tsx

import { useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Filter,
  RefreshCw,
  Search,
} from "lucide-react-native";
import {
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import SportsHeader from "@/components/sports/SportsHeader";
import MatchCard from "@/components/sports/MatchCard";
import LiveMatchCard from "@/components/sports/LiveMatchCard";
import UpcomingMatchCard from "@/components/sports/UpcomingMatchCard";
import ResultMatchCard from "@/components/sports/ResultMatchCard";
import SportsAd from "@/components/sports/SportsAd";

import { useMatches } from "@/hooks/sports/useMatches";
import { useLiveMatches } from "@/hooks/sports/useLiveMatches";

type MatchFilter =
  | "all"
  | "live"
  | "upcoming"
  | "results";

type DateFilter =
  | "yesterday"
  | "today"
  | "tomorrow";

export default function MatchesPage() {
  const [filter, setFilter] =
    useState<MatchFilter>("all");

  const [dateFilter, setDateFilter] =
    useState<DateFilter>("today");

  const [search, setSearch] = useState("");

  const date = useMemo(() => {
    const value = new Date();

    if (dateFilter === "yesterday") {
      value.setDate(value.getDate() - 1);
    }

    if (dateFilter === "tomorrow") {
      value.setDate(value.getDate() + 1);
    }

    return formatApiDate(value);
  }, [dateFilter]);

  const {
    matches,
    loading: matchesLoading,
    error: matchesError,
    refetch: refetchMatches,
  } = useMatches({
    date,
  });

  const {
    matches: liveMatches,
    loading: liveLoading,
    refetch: refetchLive,
  } = useLiveMatches();

  const allMatches = useMemo(() => {
    return matches ?? [];
  }, [matches]);

  const filteredMatches = useMemo(() => {
    let result = allMatches;

    if (filter === "live") {
      result = result.filter((match) =>
        isLiveMatch(match)
      );
    }

    if (filter === "upcoming") {
      result = result.filter((match) =>
        isUpcomingMatch(match)
      );
    }

    if (filter === "results") {
      result = result.filter((match) =>
        isFinishedMatch(match)
      );
    }

    if (search.trim()) {
      const query = search
        .trim()
        .toLowerCase();

      result = result.filter((match) => {
        const home =
          match.homeTeam?.name?.toLowerCase() ??
          "";

        const away =
          match.awayTeam?.name?.toLowerCase() ??
          "";

        const competition =
          match.competition?.name?.toLowerCase() ??
          "";

        return (
          home.includes(query) ||
          away.includes(query) ||
          competition.includes(query)
        );
      });
    }

    return result;
  }, [allMatches, filter, search]);

  const visibleLiveMatches = useMemo(() => {
    if (search.trim()) {
      const query = search
        .trim()
        .toLowerCase();

      return (liveMatches ?? []).filter(
        (match) => {
          const home =
            match.homeTeam?.name?.toLowerCase() ??
            "";

          const away =
            match.awayTeam?.name?.toLowerCase() ??
            "";

          const competition =
            match.competition?.name?.toLowerCase() ??
            "";

          return (
            home.includes(query) ||
            away.includes(query) ||
            competition.includes(query)
          );
        }
      );
    }

    return liveMatches ?? [];
  }, [liveMatches, search]);

  const loading =
    matchesLoading ||
    (filter === "live" && liveLoading);

  const error =
    matchesError &&
    filter !== "live";

  const handleRefresh = () => {
    refetchMatches?.();

    if (filter === "live") {
      refetchLive?.();
    }
  };

  return (
    <View className="min-h-screen flex-1 bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Matches"
        subtitle="Live scores, fixtures and results"
      />

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="px-4 py-5"
      >
        <View className="mx-auto w-full max-w-7xl">
          <View className="gap-8">

            <View className="min-w-0 flex-1">
              {/* Header */}
              <View className="mb-6 gap-4">
                <View>
                  <View className="mb-2 flex-row items-center gap-2">
                    <View className="h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/30">
                      <CalendarDays
                        size={20}
                        color="#4f46e5"
                      />
                    </View>

                    <Text className="text-2xl font-extrabold text-gray-900 dark:text-white">
                      Matches
                    </Text>
                  </View>

                  <Text className="text-sm text-gray-500 dark:text-gray-400">
                    Follow football matches, scores
                    and upcoming fixtures.
                  </Text>
                </View>

                <Pressable
                  onPress={handleRefresh}
                  disabled={loading}
                  accessibilityRole="button"
                  className={`h-10 flex-row items-center justify-center gap-2 self-start rounded-xl border px-4 ${
                    loading
                      ? "border-gray-200 bg-gray-100 opacity-60 dark:border-gray-800 dark:bg-gray-900"
                      : "border-gray-200 bg-white active:border-indigo-600 dark:border-gray-800 dark:bg-gray-900"
                  }`}
                >
                  <RefreshCw
                    size={16}
                    color={
                      loading
                        ? "#9ca3af"
                        : "#6b7280"
                    }
                  />

                  <Text className="text-xs font-bold text-gray-600 dark:text-gray-400">
                    Refresh
                  </Text>
                </Pressable>
              </View>

              {/* Search */}
              <View className="mb-5">
                <View className="relative">
                  <View className="absolute left-3 top-0 z-10 h-11 items-center justify-center">
                    <Search
                      size={16}
                      color="#9ca3af"
                    />
                  </View>

                  <TextInput
                    value={search}
                    onChangeText={setSearch}
                    placeholder="Search teams or competitions..."
                    placeholderTextColor="#9ca3af"
                    returnKeyType="search"
                    className="h-11 w-full rounded-xl border border-gray-200 bg-white pl-10 pr-4 text-sm text-gray-900 dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  />
                </View>
              </View>

              {/* Main filters */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                className="mb-5"
                contentContainerClassName="gap-2"
              >
                <FilterButton
                  label="All"
                  active={filter === "all"}
                  onClick={() =>
                    setFilter("all")
                  }
                />

                <FilterButton
                  label="Live"
                  active={filter === "live"}
                  onClick={() =>
                    setFilter("live")
                  }
                  live
                />

                <FilterButton
                  label="Upcoming"
                  active={filter === "upcoming"}
                  onClick={() =>
                    setFilter("upcoming")
                  }
                />

                <FilterButton
                  label="Results"
                  active={filter === "results"}
                  onClick={() =>
                    setFilter("results")
                  }
                />
              </ScrollView>

              {/* Date selector */}
              {filter !== "live" && (
                <DateSelector
                  selectedDate={dateFilter}
                  onChange={setDateFilter}
                />
              )}

              {/* Ad */}
              <View className="mb-6">
                <SportsAd />
              </View>

              {/* Content */}
              {loading ? (
                <LoadingState />
              ) : error ? (
                <ErrorState
                  onRetry={handleRefresh}
                />
              ) : filter === "live" ? (
                <LiveSection
                  matches={visibleLiveMatches}
                />
              ) : filter === "results" ? (
                <ResultsSection
                  matches={filteredMatches}
                />
              ) : filter === "upcoming" ? (
                <UpcomingSection
                  matches={filteredMatches}
                />
              ) : (
                <AllMatchesSection
                  matches={filteredMatches}
                />
              )}
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* Sections                                                                    */
/* -------------------------------------------------------------------------- */

function LiveSection({
  matches,
}: {
  matches: any[];
}) {
  if (matches.length === 0) {
    return (
      <EmptyState
        title="No live matches"
        description="There are no live matches available right now."
      />
    );
  }

  return (
    <View>
      <SectionHeader
        title="Live Matches"
        count={matches.length}
        live
      />

      <View className="gap-3">
        {matches.map((match) => (
          <LiveMatchCard
            key={match.id}
            match={match}
          />
        ))}
      </View>
    </View>
  );
}

function UpcomingSection({
  matches,
}: {
  matches: any[];
}) {
  const upcoming = matches.filter(
    isUpcomingMatch
  );

  if (upcoming.length === 0) {
    return (
      <EmptyState
        title="No upcoming matches"
        description="There are no upcoming matches for the selected date."
      />
    );
  }

  return (
    <View>
      <SectionHeader
        title="Upcoming Matches"
        count={upcoming.length}
      />

      <View className="gap-3">
        {upcoming.map((match) => (
          <UpcomingMatchCard
            key={match.id}
            match={match}
          />
        ))}
      </View>
    </View>
  );
}

function ResultsSection({
  matches,
}: {
  matches: any[];
}) {
  const results = matches.filter(
    isFinishedMatch
  );

  if (results.length === 0) {
    return (
      <EmptyState
        title="No results"
        description="There are no completed matches for the selected date."
      />
    );
  }

  return (
    <View>
      <SectionHeader
        title="Match Results"
        count={results.length}
      />

      <View className="gap-3">
        {results.map((match) => (
          <ResultMatchCard
            key={match.id}
            match={match}
          />
        ))}
      </View>
    </View>
  );
}

function AllMatchesSection({
  matches,
}: {
  matches: any[];
}) {
  if (matches.length === 0) {
    return (
      <EmptyState
        title="No matches found"
        description="No matches match your current filters."
      />
    );
  }

  const grouped = groupByCompetition(
    matches
  );

  return (
    <View className="gap-6">
      {grouped.map((group) => (
        <View key={group.key}>
          <SectionHeader
            title={group.name}
            count={group.matches.length}
            logo={group.logo}
          />

          <View className="gap-3">
            {group.matches.map((match) => {
              if (isLiveMatch(match)) {
                return (
                  <LiveMatchCard
                    key={match.id}
                    match={match}
                  />
                );
              }

              if (isFinishedMatch(match)) {
                return (
                  <ResultMatchCard
                    key={match.id}
                    match={match}
                  />
                );
              }

              return (
                <UpcomingMatchCard
                  key={match.id}
                  match={match}
                />
              );
            })}
          </View>
        </View>
      ))}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* UI                                                                          */
/* -------------------------------------------------------------------------- */

function SectionHeader({
  title,
  count,
  logo,
  live = false,
}: {
  title: string;
  count: number;
  logo?: string;
  live?: boolean;
}) {
  return (
    <View className="mb-3 flex-row items-center justify-between">
      <View className="min-w-0 flex-1 flex-row items-center gap-2.5">
        <View className="h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-white p-1.5 dark:border-gray-800 dark:bg-gray-900">
          {logo ? (
            <Image
              source={{ uri: logo }}
              resizeMode="contain"
              className="h-full w-full"
            />
          ) : live ? (
            <View className="h-2.5 w-2.5 rounded-full bg-red-500" />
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
            {title}
          </Text>

          <Text className="text-[11px] text-gray-400 dark:text-gray-500">
            {count}{" "}
            {count === 1
              ? "match"
              : "matches"}
          </Text>
        </View>
      </View>

      {live && (
        <View className="flex-row items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 dark:bg-red-950/30">
          <View className="h-1.5 w-1.5 rounded-full bg-red-500" />

          <Text className="text-[10px] font-bold uppercase text-red-600 dark:text-red-400">
            Live
          </Text>
        </View>
      )}
    </View>
  );
}

function FilterButton({
  label,
  active,
  onClick,
  live = false,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  live?: boolean;
}) {
  return (
    <Pressable
      onPress={onClick}
      accessibilityRole="button"
      className={`flex-row items-center gap-2 rounded-xl px-4 py-2.5 ${
        active
          ? "bg-indigo-600"
          : "border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
      }`}
    >
      {live && (
        <View
          className={`h-1.5 w-1.5 rounded-full ${
            active
              ? "bg-white"
              : "bg-red-500"
          }`}
        />
      )}

      <Text
        className={
          active
            ? "text-xs font-bold text-white"
            : "text-xs font-bold text-gray-500 dark:text-gray-400"
        }
      >
        {label}
      </Text>
    </Pressable>
  );
}

function DateSelector({
  selectedDate,
  onChange,
}: {
  selectedDate: DateFilter;
  onChange: (date: DateFilter) => void;
}) {
  return (
    <View className="mb-6 overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      <View className="flex-row items-stretch">
        <Pressable
          onPress={() =>
            onChange("yesterday")
          }
          accessibilityRole="button"
          className={`flex-1 flex-row items-center justify-center gap-1.5 px-2 py-3.5 ${
            selectedDate === "yesterday"
              ? "bg-indigo-600"
              : "bg-white active:bg-gray-50 dark:bg-gray-900 dark:active:bg-gray-800"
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
            className={
              selectedDate === "yesterday"
                ? "text-xs font-bold text-white"
                : "text-xs font-bold text-gray-500 dark:text-gray-400"
            }
          >
            Yesterday
          </Text>
        </Pressable>

        <Pressable
          onPress={() => onChange("today")}
          accessibilityRole="button"
          className={`flex-1 flex-row items-center justify-center gap-1.5 border-x border-gray-200 px-2 py-3.5 dark:border-gray-800 ${
            selectedDate === "today"
              ? "bg-indigo-600"
              : "bg-white active:bg-gray-50 dark:bg-gray-900 dark:active:bg-gray-800"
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
            className={
              selectedDate === "today"
                ? "text-xs font-bold text-white"
                : "text-xs font-bold text-gray-500 dark:text-gray-400"
            }
          >
            Today
          </Text>
        </Pressable>

        <Pressable
          onPress={() =>
            onChange("tomorrow")
          }
          accessibilityRole="button"
          className={`flex-1 flex-row items-center justify-center gap-1.5 px-2 py-3.5 ${
            selectedDate === "tomorrow"
              ? "bg-indigo-600"
              : "bg-white active:bg-gray-50 dark:bg-gray-900 dark:active:bg-gray-800"
          }`}
        >
          <Text
            className={
              selectedDate === "tomorrow"
                ? "text-xs font-bold text-white"
                : "text-xs font-bold text-gray-500 dark:text-gray-400"
            }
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
  );
}

/* -------------------------------------------------------------------------- */
/* States                                                                      */
/* -------------------------------------------------------------------------- */

function LoadingState() {
  return (
    <View className="gap-3">
      {Array.from({ length: 6 }).map(
        (_, index) => (
          <View
            key={index}
            className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900"
          >
            <View className="mb-5 flex-row justify-between">
              <View className="gap-2">
                <View className="h-3 w-28 rounded bg-gray-200 dark:bg-gray-800" />
                <View className="h-2.5 w-20 rounded bg-gray-100 dark:bg-gray-800" />
              </View>

              <View className="h-6 w-14 rounded-full bg-gray-100 dark:bg-gray-800" />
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
        )
      )}
    </View>
  );
}

function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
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
          {title}
        </Text>

        <Text className="mx-auto mt-2 max-w-md text-center text-sm text-gray-500 dark:text-gray-400">
          {description}
        </Text>
      </View>
    </View>
  );
}

function ErrorState({
  onRetry,
}: {
  onRetry: () => void;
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
          Unable to load matches
        </Text>

        <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
          We couldn't retrieve the matches right
          now. Please try again.
        </Text>

        <Pressable
          onPress={onRetry}
          accessibilityRole="button"
          className="mt-5 flex-row items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 active:bg-indigo-700"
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

/* -------------------------------------------------------------------------- */
/* Helpers                                                                     */
/* -------------------------------------------------------------------------- */

function isLiveMatch(match: any) {
  const status = normalizeStatus(
    match.status
  );

  return (
    status === "live" ||
    status === "halftime"
  );
}

function isFinishedMatch(match: any) {
  const status = normalizeStatus(
    match.status
  );

  return status === "finished";
}

function isUpcomingMatch(match: any) {
  const status = normalizeStatus(
    match.status
  );

  return (
    status === "scheduled" ||
    status === "delayed" ||
    status === "unknown"
  );
}

function normalizeStatus(
  status?: string
) {
  if (!status) return "unknown";

  const value = status
    .toLowerCase()
    .replace(/[-\s]+/g, "_");

  if (
    [
      "live",
      "in_play",
      "inplay",
      "playing",
      "first_half",
      "second_half",
    ].includes(value)
  ) {
    return "live";
  }

  if (
    ["halftime", "half_time", "ht"].includes(
      value
    )
  ) {
    return "halftime";
  }

  if (
    [
      "finished",
      "full_time",
      "fulltime",
      "ft",
      "completed",
    ].includes(value)
  ) {
    return "finished";
  }

  if (
    [
      "scheduled",
      "upcoming",
      "not_started",
      "notstarted",
      "fixture",
    ].includes(value)
  ) {
    return "scheduled";
  }

  if (value === "delayed") {
    return "delayed";
  }

  return "unknown";
}

function groupByCompetition(
  matches: any[]
) {
  const groups = new Map<
    string,
    {
      key: string;
      name: string;
      logo?: string;
      matches: any[];
    }
  >();

  matches.forEach((match) => {
    const competition =
      match.competition;

    const key =
      competition?.id?.toString() ??
      competition?.name ??
      "other";

    if (!groups.has(key)) {
      groups.set(key, {
        key,
        name:
          competition?.name ??
          "Other Matches",
        logo: competition?.logo,
        matches: [],
      });
    }

    groups.get(key)!.matches.push(match);
  });

  return Array.from(groups.values());
}

function formatApiDate(date: Date) {
  const year = date.getFullYear();

  const month = String(
    date.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    date.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
}