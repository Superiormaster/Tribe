import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";

import {
  Search,
  Trophy,
  RefreshCw,
  ChevronRight,
} from "lucide-react-native";

import AppLink from "@/components/AppLink";
import SportsHeader from "@/components/sports/SportsHeader";
import CompetitionCard from "@/components/sports/CompetitionCard";
import SportsAd from "@/components/sports/SportsAd";

import { useCompetitions } from "@/hooks/sports/useCompetitions";

export default function CompetitionsPage() {
  const [search, setSearch] = useState("");

  const {
    competitions,
    loading: isLoading,
    loadingMore,
    hasMore,
    error,
    loadMore,
    refetch,
  } = useCompetitions();

  const loadingMoreRef = useRef(false);

  useEffect(() => {
    loadingMoreRef.current = loadingMore;
  }, [loadingMore]);

  const filteredCompetitions = useMemo(() => {
    const items = competitions ?? [];

    if (!search.trim()) {
      return items;
    }

    const query = search.trim().toLowerCase();

    return items.filter((competition: any) => {
      const name =
        typeof competition.name === "string"
          ? competition.name.toLowerCase()
          : "";

      let country = "";

      if (typeof competition.country === "string") {
        country = competition.country.toLowerCase();
      } else if (
        competition.country &&
        typeof competition.country.name === "string"
      ) {
        country = competition.country.name.toLowerCase();
      }

      return name.includes(query) || country.includes(query);
    });
  }, [competitions, search]);

  const competitionsWithAds = useMemo(() => {
    const items: Array<{
      type: "competition" | "ad";
      key: string;
      competition?: any;
    }> = [];

    filteredCompetitions.forEach((competition: any, index: number) => {
      items.push({
        type: "competition",
        key: `competition-${competition.id}`,
        competition,
      });

      const isEveryFourthItem = (index + 1) % 4 === 0;
      const hasMoreItems = index + 1 < filteredCompetitions.length;

      if (isEveryFourthItem && hasMoreItems) {
        items.push({
          type: "ad",
          key: `ad-${index + 1}`,
        });
      }
    });

    return items;
  }, [filteredCompetitions]);

  const handleLoadMore = useCallback(() => {
    if (
      !hasMore ||
      isLoading ||
      loadingMore ||
      loadingMoreRef.current ||
      search.trim()
    ) {
      return;
    }

    loadingMoreRef.current = true;

    Promise.resolve(loadMore())
      .catch((err: unknown) => {
        console.error("Unable to load more competitions:", err);
      })
      .finally(() => {
        loadingMoreRef.current = false;
      });
  }, [hasMore, isLoading, loadingMore, loadMore, search]);

  const handleScroll = (
    event: NativeSyntheticEvent<NativeScrollEvent>
  ) => {
    if (
      !hasMore ||
      isLoading ||
      loadingMore ||
      loadingMoreRef.current ||
      search.trim()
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

    if (distanceFromBottom < 300) {
      handleLoadMore();
    }
  };

  const handleRefresh = () => {
    refetch?.();
  };

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Competitions"
        subtitle="Explore leagues and football competitions"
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
              <View className="mr-2 h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/30">
                <Trophy size={20} color="#4F46E5" />
              </View>

              <Text className="text-2xl font-extrabold text-gray-900 dark:text-white">
                Competitions
              </Text>
            </View>

            <Text className="text-sm text-gray-500 dark:text-gray-400">
              Follow your favourite leagues, tournaments and competitions.
            </Text>
          </View>

          <Pressable
            onPress={handleRefresh}
            disabled={isLoading}
            className="h-10 flex-row items-center justify-center rounded-xl border border-gray-200 bg-white px-3 dark:border-gray-800 dark:bg-gray-900"
          >
            {isLoading ? (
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
        <View className="mb-6 flex-row items-center rounded-xl border border-gray-200 bg-white px-3 dark:border-gray-800 dark:bg-gray-900">
          <Search size={17} color="#9CA3AF" />

          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search competitions..."
            placeholderTextColor="#9CA3AF"
            className="h-11 flex-1 px-3 text-sm text-gray-900 dark:text-white"
            autoCapitalize="none"
            returnKeyType="search"
          />
        </View>

        {/* Advertisement */}
        <View className="mb-6">
          <SportsAd />
        </View>

        {/* Content */}
        {isLoading ? (
          <LoadingState />
        ) : error && competitions.length === 0 ? (
          <ErrorState onRetry={handleRefresh} />
        ) : filteredCompetitions.length === 0 ? (
          <EmptyState search={search} />
        ) : (
          <>
            <View className="mb-4">
              <Text className="text-sm font-extrabold text-gray-900 dark:text-white">
                Popular Competitions
              </Text>

              <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {filteredCompetitions.length} competitions
              </Text>
            </View>

            {/* Competition cards and advertisements */}
            <View className="gap-4">
              {competitionsWithAds.map((item) => {
                if (item.type === "ad") {
                  return (
                    <View key={item.key} className="w-full">
                      <SportsAd />
                    </View>
                  );
                }

                return (
                  <View key={item.key} className="w-full">
                    <CompetitionCard
                      competition={item.competition}
                    />
                  </View>
                );
              })}
            </View>

            {/* Infinite scroll loading indicator */}
            {hasMore && !search.trim() && (
              <View className="items-center justify-center py-8">
                {loadingMore && (
                  <View className="flex-row items-center">
                    <ActivityIndicator size="small" color="#6366F1" />

                    <Text className="ml-2 text-sm font-medium text-gray-500 dark:text-gray-400">
                      Loading more competitions...
                    </Text>
                  </View>
                )}
              </View>
            )}

            {/* Additional page loading error */}
            {error && competitions.length > 0 && (
              <View className="mt-6 items-center">
                <Text className="mb-3 text-center text-sm text-red-500">
                  Unable to load more competitions.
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

            {/* End of competitions */}
            {!hasMore && competitions.length > 0 && (
              <Text className="py-8 text-center text-xs text-gray-400 dark:text-gray-500">
                You've reached the end of the competitions.
              </Text>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function LoadingState() {
  return (
    <View className="gap-4">
      {Array.from({ length: 9 }).map((_, index) => (
        <View
          key={index}
          className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900"
        >
          <View className="flex-row items-center gap-3">
            <View className="h-12 w-12 rounded-xl bg-gray-200 dark:bg-gray-800" />

            <View className="flex-1">
              <View className="mb-2 h-3 w-32 rounded bg-gray-200 dark:bg-gray-800" />
              <View className="h-2.5 w-20 rounded bg-gray-100 dark:bg-gray-800" />
            </View>
          </View>

          <View className="mt-5 h-9 w-full rounded-xl bg-gray-100 dark:bg-gray-800" />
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
    <View className="items-center rounded-2xl border border-gray-200 bg-white px-5 py-14 dark:border-gray-800 dark:bg-gray-900">
      <RefreshCw size={32} color="#9CA3AF" />

      <Text className="mt-4 text-center text-base font-extrabold text-gray-900 dark:text-white">
        Unable to load competitions
      </Text>

      <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
        We couldn't retrieve the competitions right now.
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

function EmptyState({
  search,
}: {
  search: string;
}) {
  return (
    <View className="items-center rounded-2xl border border-gray-200 bg-white px-5 py-14 dark:border-gray-800 dark:bg-gray-900">
      <View className="h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 dark:bg-gray-800">
        <Trophy size={24} color="#9CA3AF" />
      </View>

      <Text className="mt-4 text-center text-base font-extrabold text-gray-900 dark:text-white">
        No competitions found
      </Text>

      <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
        {search
          ? `No competitions match "${search}".`
          : "There are no competitions available right now."}
      </Text>

      {search.length > 0 && (
        <AppLink
          href="/sports/competitions"
          className="mt-5 flex-row items-center rounded-xl bg-indigo-600 px-4 py-2.5"
        >
          <Text className="text-xs font-bold text-white">
            View all competitions
          </Text>

          <ChevronRight
            size={14}
            color="#FFFFFF"
            style={{ marginLeft: 6 }}
          />
        </AppLink>
      )}
    </View>
  );
}