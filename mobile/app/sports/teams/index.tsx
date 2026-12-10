import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  ActivityIndicator,
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  AlertCircle,
  ArrowLeft,
  ChevronRight,
  RefreshCw,
  Search,
  Shield,
  Trophy,
  Users,
} from "lucide-react-native";

import AppLink from "@/components/AppLink";

import SportsHeader from "@/components/sports/SportsHeader";
import SportsAd from "@/components/sports/SportsAd";

import { useTeams } from "@/hooks/sports/useTeams";

import type { Team } from "@/utils/sports/types/sports";

export default function TeamsPage() {
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const {
    teams,
    loading,
    loadingMore,
    hasMore,
    error,
    loadMore,
    refetch,
  } = useTeams({
    search,
  });

  const loadingMoreRef = useRef(false);

  const teamList = teams ?? [];

  // --------------------------------------------------
  // FILTER TEAMS
  // --------------------------------------------------

  const filteredTeams = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return teamList;
    }

    return teamList.filter((team) => {
      const name =
        team.name ??
        team.short_name ??
        "";

      const competition =
        team.competition?.name ??
        team.league?.name ??
        "";

      return (
        name.toLowerCase().includes(query) ||
        competition.toLowerCase().includes(query)
      );
    });
  }, [teamList, search]);

  // --------------------------------------------------
  // TRACK PAGINATION STATE
  // --------------------------------------------------

  useEffect(() => {
    loadingMoreRef.current = loadingMore;
  }, [loadingMore]);

  // --------------------------------------------------
  // LOAD MORE TEAMS
  // --------------------------------------------------

  const handleLoadMore = useCallback(() => {
    if (
      !hasMore ||
      loading ||
      loadingMore ||
      loadingMoreRef.current ||
      filteredTeams.length === 0
    ) {
      return;
    }

    loadingMoreRef.current = true;

    void loadMore();
  }, [
    hasMore,
    loading,
    loadingMore,
    loadMore,
    filteredTeams.length,
  ]);

  // --------------------------------------------------
  // INFINITE SCROLL
  // --------------------------------------------------

  const handleScroll = useCallback(
    (
      event: NativeSyntheticEvent<NativeScrollEvent>
    ) => {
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
    },
    [handleLoadMore]
  );

  // --------------------------------------------------
  // REFRESH
  // --------------------------------------------------

  const handleRefresh = useCallback(async () => {
    if (refreshing) return;

    setRefreshing(true);

    try {
      loadingMoreRef.current = false;
      await refetch?.();
    } finally {
      setRefreshing(false);
    }
  }, [refetch, refreshing]);

  // --------------------------------------------------
  // TEAM LIST WITH ADS
  // --------------------------------------------------

  const teamsWithAds = useMemo(() => {
    const items: React.ReactNode[] = [];

    filteredTeams.forEach((team, index) => {
      items.push(
        <TeamCard
          key={`team-${team.id}`}
          team={team}
        />
      );

      const isEveryFourthTeam =
        (index + 1) % 4 === 0;

      const hasMoreTeams =
        index + 1 < filteredTeams.length;

      if (isEveryFourthTeam && hasMoreTeams) {
        items.push(
          <View
            key={`team-ad-${index + 1}`}
            className="w-full"
          >
            <SportsAd />
          </View>
        );
      }
    });

    return items;
  }, [filteredTeams]);

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Teams"
        subtitle="Explore teams, fixtures, results and standings"
      />

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#4f46e5"
          />
        }
        onScroll={handleScroll}
        scrollEventThrottle={400}
        contentContainerClassName="px-4 pt-5 pb-8"
      >
        {/* TOP NAVIGATION */}

        <View className="mb-5 flex-row items-center justify-between">
          <AppLink
            href="/sports"
            className="flex-row items-center gap-2"
          >
            <ArrowLeft
              size={15}
              color="#6b7280"
            />

            <Text className="text-xs font-bold text-gray-500 dark:text-gray-400">
              Sports
            </Text>
          </AppLink>

          <Pressable
            onPress={handleRefresh}
            disabled={loading || refreshing}
            className="flex-row items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2.5 dark:border-gray-800 dark:bg-gray-900"
          >
            <RefreshCw
              size={14}
              color={
                loading || refreshing
                  ? "#9ca3af"
                  : "#6b7280"
              }
            />

            <Text className="text-xs font-bold text-gray-500 dark:text-gray-400">
              Refresh
            </Text>
          </Pressable>
        </View>

        {/* PAGE HEADING */}

        <View className="rounded-3xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
          <View className="flex-row items-center justify-between gap-4">
            <View className="flex-1">
              <View className="mb-3 h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-950/30">
                <Users
                  size={21}
                  color="#4f46e5"
                />
              </View>

              <Text className="text-2xl font-black text-gray-900 dark:text-white">
                Teams
              </Text>

              <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Browse teams and explore their matches,
                recent results, players and league standings.
              </Text>
            </View>

            <View className="items-end">
              <Text className="text-2xl font-black text-gray-900 dark:text-white">
                {teamList.length}
              </Text>

              <Text className="text-xs font-semibold text-gray-400">
                Teams available
              </Text>
            </View>
          </View>
        </View>

        {/* TOP AD */}

        <View className="my-6">
          <SportsAd />
        </View>

        {/* SEARCH */}

        <View className="mb-6">
          <View className="relative">
            <Search
              size={17}
              color="#9ca3af"
              style={{
                position: "absolute",
                left: 15,
                top: 15,
                zIndex: 2,
              }}
            />

            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search teams..."
              placeholderTextColor="#9ca3af"
              autoCapitalize="none"
              autoCorrect={false}
              className="h-12 rounded-2xl border border-gray-200 bg-white pl-11 pr-4 text-sm font-medium text-gray-900 dark:border-gray-800 dark:bg-gray-900 dark:text-white"
            />
          </View>
        </View>

        {/* LOADING */}

        {loading && teamList.length === 0 && (
          <TeamsLoading />
        )}

        {/* ERROR */}

        {!loading && error && teamList.length === 0 && (
          <TeamsError
            onRetry={handleRefresh}
          />
        )}

        {/* EMPTY */}

        {!loading &&
          !error &&
          filteredTeams.length === 0 && (
            <TeamsEmpty
              searched={Boolean(search.trim())}
            />
          )}

        {/* TEAMS */}

        {!loading &&
          filteredTeams.length > 0 && (
            <View className="gap-4">
              {teamsWithAds}
            </View>
          )}

        {/* PAGINATION */}

        {filteredTeams.length > 0 && hasMore && (
          <View className="min-h-16 items-center justify-center py-6">
            {loadingMore && (
              <View className="flex-row items-center gap-2">
                <ActivityIndicator
                  size="small"
                  color="#4f46e5"
                />

                <Text className="text-sm font-medium text-gray-500 dark:text-gray-400">
                  Loading more teams...
                </Text>
              </View>
            )}

            {!loadingMore && (
              <Pressable
                onPress={handleLoadMore}
                className="rounded-xl bg-indigo-600 px-5 py-3"
              >
                <Text className="text-xs font-bold text-white">
                  Load more teams
                </Text>
              </Pressable>
            )}
          </View>
        )}

        {/* PAGINATION ERROR */}

        {error && teamList.length > 0 && (
          <View className="mt-5 items-center rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/30">
            <Text className="mb-3 text-center text-sm text-red-600 dark:text-red-400">
              Unable to load more teams.
            </Text>

            <Pressable
              onPress={handleLoadMore}
              disabled={loadingMore}
              className="rounded-xl bg-indigo-600 px-4 py-2.5"
            >
              <Text className="text-xs font-bold text-white">
                Try again
              </Text>
            </Pressable>
          </View>
        )}

        {/* END OF LIST */}

        {!hasMore &&
          !loading &&
          filteredTeams.length > 0 && (
            <Text className="py-8 text-center text-xs text-gray-400 dark:text-gray-500">
              You've reached the end of the teams.
            </Text>
          )}

        {/* BOTTOM AD */}

        <View className="mt-8">
          <SportsAd />
        </View>
      </ScrollView>
    </View>
  );
}

// --------------------------------------------------
// TEAM CARD
// --------------------------------------------------

function TeamCard({
  team,
}: {
  team: Team;
}) {
  const logo = team.logo_url;

  const name =
    team.name ??
    team.short_name ??
    "Team";

  const competition =
    team.competition?.name ??
    team.league?.name;

  return (
    <AppLink
      href={`/sports/teams/${team.provider_id}`}
      className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900"
    >
      <View className="flex-row items-center gap-4">
        <View className="h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gray-50 dark:bg-gray-800">
          {logo ? (
            <Image
              source={{ uri: logo }}
              className="h-10 w-10"
              resizeMode="contain"
            />
          ) : (
            <Shield
              size={25}
              color="#9ca3af"
            />
          )}
        </View>

        <View className="min-w-0 flex-1">
          <Text
            numberOfLines={1}
            className="text-sm font-black text-gray-900 dark:text-white"
          >
            {name}
          </Text>

          {competition && (
            <View className="mt-1 flex-row items-center gap-1.5">
              <Trophy
                size={12}
                color="#9ca3af"
              />

              <Text
                numberOfLines={1}
                className="flex-1 text-xs font-semibold text-gray-500 dark:text-gray-400"
              >
                {competition}
              </Text>
            </View>
          )}
        </View>

        <ChevronRight
          size={17}
          color="#d1d5db"
        />
      </View>

      <View className="mt-5 flex-row items-center justify-between border-t border-gray-100 pt-4 dark:border-gray-800">
        <Text className="text-[10px] font-black uppercase tracking-wide text-gray-400">
          Team profile
        </Text>

        <Text className="text-[10px] font-black text-indigo-600 dark:text-indigo-400">
          View team
        </Text>
      </View>
    </AppLink>
  );
}

// --------------------------------------------------
// LOADING
// --------------------------------------------------

function TeamsLoading() {
  return (
    <View className="gap-4">
      {Array.from({ length: 9 }).map((_, index) => (
        <View
          key={index}
          className="h-36 rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
        />
      ))}
    </View>
  );
}

// --------------------------------------------------
// ERROR
// --------------------------------------------------

function TeamsError({
  onRetry,
}: {
  onRetry: () => void;
}) {
  return (
    <View className="items-center rounded-2xl border border-gray-200 bg-white px-6 py-14 dark:border-gray-800 dark:bg-gray-900">
      <AlertCircle
        size={36}
        color="#9ca3af"
      />

      <Text className="mt-4 text-center text-lg font-black text-gray-900 dark:text-white">
        Unable to load teams
      </Text>

      <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
        We couldn't retrieve the team list right now.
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
  );
}

// --------------------------------------------------
// EMPTY
// --------------------------------------------------

function TeamsEmpty({
  searched,
}: {
  searched: boolean;
}) {
  return (
    <View className="items-center rounded-2xl border border-gray-200 bg-white px-6 py-14 dark:border-gray-800 dark:bg-gray-900">
      <Users
        size={36}
        color="#d1d5db"
      />

      <Text className="mt-4 text-center text-lg font-black text-gray-900 dark:text-white">
        {searched
          ? "No teams found"
          : "No teams available"}
      </Text>

      <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
        {searched
          ? "Try searching for another team."
          : "There are no teams available right now."}
      </Text>
    </View>
  );
}