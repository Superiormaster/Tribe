import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Filter,
  RefreshCw,
  Search,
} from "lucide-react-native";

import SportsHeader from "@/components/sports/SportsHeader";
import LiveMatchCard from "@/components/sports/LiveMatchCard";
import UpcomingMatchCard from "@/components/sports/UpcomingMatchCard";
import ResultMatchCard from "@/components/sports/ResultMatchCard";
import SportsAd from "@/components/sports/SportsAd";

import { useMatches } from "@/hooks/sports/useMatches";
import { useLiveMatches } from "@/hooks/sports/useLiveMatches";
import { useLiveClock } from "@/hooks/sports/useLiveClock";

type MatchFilter = "all" | "live" | "upcoming" | "results";

type DateFilter = "yesterday" | "today" | "tomorrow";

export default function MatchesPage() {
  const [filter, setFilter] = useState<MatchFilter>("all");
  const [dateFilter, setDateFilter] = useState<DateFilter>("today");
  const [search, setSearch] = useState("");

  const loadingMoreRef = useRef(false);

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
    loadingMore: matchesLoadingMore,
    error: matchesError,
    hasMore,
    loadMore,
    refetch: refetchMatches,
  } = useMatches({ date });

  const allMatches = useMemo(() => matches ?? [], [matches]);

  useEffect(() => {
    loadingMoreRef.current = matchesLoadingMore;
  }, [matchesLoadingMore]);

  useEffect(() => {
    loadingMoreRef.current = false;
  }, [dateFilter]);

  const now = useLiveClock();

  const {
    matches: liveMatches,
    loading: liveLoading,
    refetch: refetchLive,
  } = useLiveMatches({
    enabled: filter === "live",
    autoRefresh: filter === "live",
  });

  const filteredMatches = useMemo(() => {
    let result = allMatches;

    if (filter === "live") {
      result = result.filter(isLiveMatch);
    }

    if (filter === "upcoming") {
      result = result.filter(isUpcomingMatch);
    }

    if (filter === "results") {
      result = result.filter(isFinishedMatch);
    }

    if (search.trim()) {
      const query = search.trim().toLowerCase();

      result = result.filter((match) => {
        const home = match.homeTeam?.name?.toLowerCase() ?? "";
        const away = match.awayTeam?.name?.toLowerCase() ?? "";
        const competition = match.competition?.name?.toLowerCase() ?? "";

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
    if (!search.trim()) {
      return liveMatches ?? [];
    }

    const query = search.trim().toLowerCase();

    return (liveMatches ?? []).filter((match) => {
      const home = match.homeTeam?.name?.toLowerCase() ?? "";
      const away = match.awayTeam?.name?.toLowerCase() ?? "";
      const competition = match.competition?.name?.toLowerCase() ?? "";

      return (
        home.includes(query) ||
        away.includes(query) ||
        competition.includes(query)
      );
    });
  }, [liveMatches, search]);

  const loading = matchesLoading || (filter === "live" && liveLoading);

  const error = matchesError && filter !== "live";

  const handleRefresh = () => {
    refetchMatches?.();

    if (filter === "live") {
      refetchLive?.();
    }
  };

  const handleLoadMore = () => {
    if (
      filter === "live" ||
      !hasMore ||
      matchesLoading ||
      matchesLoadingMore ||
      loadingMoreRef.current
    ) {
      return;
    }

    loadingMoreRef.current = true;

    Promise.resolve(loadMore())
      .catch((err: unknown) => {
        console.error("Unable to load more matches:", err);
      })
      .finally(() => {
        loadingMoreRef.current = false;
      });
  };

  const handleScroll = (
    event: NativeSyntheticEvent<NativeScrollEvent>
  ) => {
    if (
      filter === "live" ||
      !hasMore ||
      matchesLoading ||
      matchesLoadingMore ||
      loadingMoreRef.current
    ) {
      return;
    }

    const {
      contentOffset,
      contentSize,
      layoutMeasurement,
    } = event.nativeEvent;

    const distanceFromBottom =
      contentSize.height -
      (contentOffset.y + layoutMeasurement.height);

    if (distanceFromBottom < 400) {
      handleLoadMore();
    }
  };

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Matches"
        subtitle="Live scores, fixtures and results"
      />

      <ScrollView
        className="flex-1"
        contentContainerClassName="px-4 pt-5 pb-28"
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={400}
      >
        {/* Page heading */}
        <View className="mb-6 flex-row items-end justify-between">
          <View className="mr-3 flex-1">
            <View className="mb-2 flex-row items-center">
              <View className="mr-2 flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/30">
                <CalendarDays size={20} color="#4F46E5" />
              </View>

              <Text className="text-2xl font-extrabold text-gray-900 dark:text-white">
                Matches
              </Text>
            </View>

            <Text className="text-sm text-gray-500 dark:text-gray-400">
              Follow football matches, scores and upcoming fixtures.
            </Text>
          </View>

          <Pressable
            onPress={handleRefresh}
            disabled={loading}
            className="h-10 flex-row items-center justify-center rounded-xl border border-gray-200 bg-white px-3 dark:border-gray-800 dark:bg-gray-900"
          >
            {loading ? (
              <ActivityIndicator size="small" color="#6366F1" />
            ) : (
              <RefreshCw size={15} color="#6B7280" />
            )}

            <Text className="ml-2 text-xs font-bold text-gray-600 dark:text-gray-300">
              Refresh
            </Text>
          </Pressable>
        </View>

        {/* Search */}
        <View className="mb-5 flex-row items-center rounded-xl border border-gray-200 bg-white px-3 dark:border-gray-800 dark:bg-gray-900">
          <Search size={17} color="#9CA3AF" />

          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search teams or competitions..."
            placeholderTextColor="#9CA3AF"
            className="h-11 flex-1 px-3 text-sm text-gray-900 dark:text-white"
            returnKeyType="search"
            autoCapitalize="none"
          />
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
            onClick={() => setFilter("all")}
          />

          <FilterButton
            label="Live"
            active={filter === "live"}
            onClick={() => setFilter("live")}
            live
          />

          <FilterButton
            label="Upcoming"
            active={filter === "upcoming"}
            onClick={() => setFilter("upcoming")}
          />

          <FilterButton
            label="Results"
            active={filter === "results"}
            onClick={() => setFilter("results")}
          />
        </ScrollView>

        {/* Date selector */}
        {filter !== "live" && (
          <DateSelector
            selectedDate={dateFilter}
            onChange={setDateFilter}
          />
        )}

        {/* Advertisement */}
        <View className="mb-6">
          <SportsAd />
        </View>

        {/* Match content */}
        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState onRetry={handleRefresh} />
        ) : filter === "live" ? (
          <LiveSection
            matches={visibleLiveMatches}
            now={now}
          />
        ) : filter === "results" ? (
          <ResultsSection matches={filteredMatches} />
        ) : filter === "upcoming" ? (
          <UpcomingSection matches={filteredMatches} />
        ) : (
          <AllMatchesSection
            matches={filteredMatches}
            now={now}
          />
        )}

        {/* Pagination */}
        {filter !== "live" &&
          hasMore &&
          !matchesLoading &&
          !error && (
            <View className="min-h-20 items-center justify-center py-6">
              {matchesLoadingMore && (
                <View className="flex-row items-center">
                  <ActivityIndicator size="small" color="#6366F1" />

                  <Text className="ml-2 text-sm font-medium text-gray-500 dark:text-gray-400">
                    Loading more matches...
                  </Text>
                </View>
              )}
            </View>
          )}

        {/* End of matches */}
        {filter !== "live" &&
          !hasMore &&
          allMatches.length > 0 && (
            <Text className="py-8 text-center text-xs text-gray-400 dark:text-gray-500">
              You've reached the end of the matches.
            </Text>
          )}
      </ScrollView>
    </View>
  );
}

function LiveSection({
  matches,
  now,
}: {
  matches: any[];
  now?: number;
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
            now={now}
          />
        ))}
      </View>
    </View>
  );
}

function UpcomingSection({ matches }: { matches: any[] }) {
  const upcoming = matches.filter(isUpcomingMatch);

  if (upcoming.length === 0) {
    return (
      <EmptyState
        title="No upcoming matches"
        description="There are no upcoming matches for the selected date."
      />
    );
  }

  return (
    <View className="w-full">
      <SectionHeader
        title="Upcoming Matches"
        count={upcoming.length}
      />

      <View className="gap-3">
        {upcoming.map((match) => (
          <View key={match.id} className="w-full">
            <UpcomingMatchCard match={match} />
          </View>
        ))}
      </View>
    </View>
  );
}

function ResultsSection({ matches }: { matches: any[] }) {
  const results = matches.filter(isFinishedMatch);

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
  now,
}: {
  matches: any[];
  now?: number;
}) {
  const visibleMatches = matches.filter((match) => {
    return (
      isLiveMatch(match) ||
      isFinishedMatch(match) ||
      isUpcomingMatch(match)
    );
  });

  if (visibleMatches.length === 0) {
    return (
      <EmptyState
        title="No matches found"
        description="No matches match your current filters."
      />
    );
  }

  const grouped = groupByCompetition(visibleMatches);

  return (
    <View className="gap-6">
      {grouped
        .filter((group) => group.matches.length > 0)
        .map((group) => (
          <View key={group.key}>
            <SectionHeader
              title={group.name}
              count={group.matches.length}
              country={
                group.country?.name &&
                group.country.name !== "World"
                  ? group.country.name
                  : undefined
              }
              logo={group.logo}
            />

            <View className="gap-3">
              {group.matches.map((match) => {
                if (isLiveMatch(match)) {
                  return (
                    <LiveMatchCard
                      key={match.id}
                      match={match}
                      now={now}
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

                if (isUpcomingMatch(match)) {
                  return (
                    <UpcomingMatchCard
                      key={match.id}
                      match={match}
                    />
                  );
                }

                return null;
              })}
            </View>
          </View>
        ))}
    </View>
  );
}

function SectionHeader({
  title,
  count,
  country,
  logo,
  live = false,
}: {
  title: string;
  country?: string;
  count: number;
  logo?: string;
  live?: boolean;
}) {
  return (
    <View className="mb-3 flex-row items-center justify-between">
      <View className="min-w-0 flex-1 flex-row items-center">
        <View className="mr-2.5 h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white p-1.5 dark:border-gray-800 dark:bg-gray-900">
          {logo ? (
            <Image
              source={{ uri: logo }}
              resizeMode="contain"
              className="h-full w-full"
            />
          ) : live ? (
            <View className="h-2.5 w-2.5 rounded-full bg-red-500" />
          ) : (
            <Filter size={16} color="#4F46E5" />
          )}
        </View>

        <View className="min-w-0 flex-1">
          <Text
            numberOfLines={1}
            className="text-sm font-extrabold text-gray-900 dark:text-white"
          >
            {title}
          </Text>

          <Text className="text-[11px] text-gray-400 dark:text-gray-500">
            {count} {count === 1 ? "match" : "matches"}
          </Text>

          {country && (
            <Text className="text-[11px] text-gray-400 dark:text-gray-500">
              {country}
            </Text>
          )}
        </View>
      </View>

      {live && (
        <View className="ml-2 flex-row items-center rounded-full bg-red-50 px-2.5 py-1 dark:bg-red-950/30">
          <View className="mr-1.5 h-1.5 w-1.5 rounded-full bg-red-500" />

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
      className={`flex-row items-center rounded-xl px-4 py-2.5 ${
        active
          ? "bg-indigo-600"
          : "border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
      }`}
    >
      {live && (
        <View
          className={`mr-2 h-1.5 w-1.5 rounded-full ${
            active ? "bg-white" : "bg-red-500"
          }`}
        />
      )}

      <Text
        className={`text-xs font-bold ${
          active
            ? "text-white"
            : "text-gray-500 dark:text-gray-400"
        }`}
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
      <View className="flex-row items-center">
        <Pressable
          onPress={() => onChange("yesterday")}
          className={`flex-1 flex-row items-center justify-center px-2 py-3.5 ${
            selectedDate === "yesterday" ? "bg-indigo-600" : ""
          }`}
        >
          <ChevronLeft
            size={14}
            color={selectedDate === "yesterday" ? "#FFFFFF" : "#6B7280"}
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
          onPress={() => onChange("today")}
          className={`flex-1 flex-row items-center justify-center border-x border-gray-200 px-2 py-3.5 dark:border-gray-800 ${
            selectedDate === "today" ? "bg-indigo-600" : ""
          }`}
        >
          <CalendarDays
            size={14}
            color={selectedDate === "today" ? "#FFFFFF" : "#6B7280"}
          />

          <Text
            className={`ml-1.5 text-xs font-bold ${
              selectedDate === "today"
                ? "text-white"
                : "text-gray-500 dark:text-gray-400"
            }`}
          >
            Today
          </Text>
        </Pressable>

        <Pressable
          onPress={() => onChange("tomorrow")}
          className={`flex-1 flex-row items-center justify-center px-2 py-3.5 ${
            selectedDate === "tomorrow" ? "bg-indigo-600" : ""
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
            color={selectedDate === "tomorrow" ? "#FFFFFF" : "#6B7280"}
          />
        </Pressable>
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
          <View className="mb-5 flex-row items-center justify-between">
            <View>
              <View className="mb-2 h-3 w-28 rounded bg-gray-200 dark:bg-gray-800" />
              <View className="h-2.5 w-20 rounded bg-gray-100 dark:bg-gray-800" />
            </View>

            <View className="h-6 w-14 rounded-full bg-gray-100 dark:bg-gray-800" />
          </View>

          <View className="flex-row items-center justify-between">
            <View className="flex-1 flex-row items-center justify-end">
              <View className="mr-2 h-3 w-20 rounded bg-gray-200 dark:bg-gray-800" />
              <View className="h-10 w-10 rounded-full bg-gray-200 dark:bg-gray-800" />
            </View>

            <View className="mx-3 h-9 w-12 rounded-xl bg-gray-100 dark:bg-gray-800" />

            <View className="flex-1 flex-row items-center">
              <View className="mr-2 h-10 w-10 rounded-full bg-gray-200 dark:bg-gray-800" />
              <View className="h-3 w-20 rounded bg-gray-200 dark:bg-gray-800" />
            </View>
          </View>
        </View>
      ))}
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
    <View className="items-center rounded-2xl border border-gray-200 bg-white px-5 py-14 dark:border-gray-800 dark:bg-gray-900">
      <View className="h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 dark:bg-gray-800">
        <CalendarDays size={24} color="#9CA3AF" />
      </View>

      <Text className="mt-4 text-center text-base font-bold text-gray-900 dark:text-white">
        {title}
      </Text>

      <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
        {description}
      </Text>
    </View>
  );
}

function ErrorState({
  onRetry,
}: {
  onRetry: () => void;
}) {
  return (
    <View className="items-center rounded-2xl border border-gray-200 bg-white px-5 py-12 dark:border-gray-800 dark:bg-gray-900">
      <View className="h-12 w-12 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800">
        <RefreshCw size={20} color="#6B7280" />
      </View>

      <Text className="mt-4 text-center text-base font-bold text-gray-900 dark:text-white">
        Unable to load matches
      </Text>

      <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
        We couldn't retrieve the matches right now. Please try again.
      </Text>

      <Pressable
        onPress={onRetry}
        className="mt-5 flex-row items-center rounded-xl bg-indigo-600 px-4 py-2.5"
      >
        <RefreshCw size={14} color="#FFFFFF" />

        <Text className="ml-2 text-xs font-bold text-white">
          Try again
        </Text>
      </Pressable>
    </View>
  );
}

function getMatchClassification(match: any) {
  const statuses = [
    match?.status,
    match?.status_short,
    match?.status_long,
  ]
    .filter(Boolean)
    .map((status: string) =>
      String(status)
        .trim()
        .toLowerCase()
        .replace(/[-\s]+/g, "_")
    );

  const unavailableStatuses = [
    "pst",
    "postp",
    "postponed",
    "susp",
    "suspended",
    "canc",
    "cancelled",
    "canceled",
    "abd",
    "abandoned",
  ];

  const finishedStatuses = [
    "ft",
    "aet",
    "pen",
    "finished",
    "full_time",
    "fulltime",
    "match_finished",
    "completed",
    "awarded",
    "walkover",
  ];

  const liveStatuses = [
    "1h",
    "ht",
    "2h",
    "et",
    "bt",
    "p",
    "live",
    "in_play",
    "inplay",
    "playing",
    "first_half",
    "half_time",
    "halftime",
    "second_half",
    "extra_time",
    "break",
    "penalty",
  ];

  // Unavailable always takes priority.
  if (
    match?.is_postponed === true ||
    statuses.some((status) => unavailableStatuses.includes(status))
  ) {
    return "unavailable";
  }

  // Finished takes priority over live.
  if (
    match?.is_finished === true ||
    statuses.some((status) => finishedStatuses.includes(status))
  ) {
    return "finished";
  }

  if (
    match?.is_live === true ||
    statuses.some((status) => liveStatuses.includes(status))
  ) {
    return "live";
  }

  return "upcoming";
}

function isLiveMatch(match: any) {
  return getMatchClassification(match) === "live";
}

function isFinishedMatch(match: any) {
  return getMatchClassification(match) === "finished";
}

function isUpcomingMatch(match: any) {
  if (getMatchClassification(match) !== "upcoming") {
    return false;
  }

  const kickoff = new Date(
    match?.kickoff_at ??
      match?.date ??
      match?.match_date ??
      match?.start_time ??
      ""
  ).getTime();

  if (!Number.isFinite(kickoff)) {
    return false;
  }

  return kickoff > Date.now();
}

function groupByCompetition(matches: any[]) {
  const groups = new Map<
    string,
    {
      key: string;
      name: string;
      country?: {
        name?: string;
      } | null;
      logo?: string;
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
        name: competition?.name ?? "Other Matches",
        country: competition?.country ?? null,
        logo: competition?.logo_url,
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