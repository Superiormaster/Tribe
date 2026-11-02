import { useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import AppLink from "@/components/AppLink";
import {
  Search,
  Trophy,
  RefreshCw,
  ChevronRight,
} from "lucide-react-native";

import SportsHeader from "@/components/sports/SportsHeader";
import SportsSidebar from "@/components/sports/SportsSidebar";
import SportsMobileNav from "@/components/sports/SportsMobileNav";
import CompetitionCard from "@/components/sports/CompetitionCard";
import SportsAd from "@/components/sports/SportsAd";

import { useCompetitions } from "@/hooks/sports/useCompetitions";

export default function CompetitionsPage() {
  const [search, setSearch] = useState("");

  const {
    competitions,
    loading: isLoading,
    error,
    refetch,
  } = useCompetitions();

  const filteredCompetitions = useMemo(() => {
    const items = competitions ?? [];

    if (!search.trim()) {
      return items;
    }

    const query = search.trim().toLowerCase();

    return items.filter((competition: any) => {
      const name =
        competition.name?.toLowerCase() ?? "";

      const country =
        competition.country?.name?.toLowerCase() ??
        competition.country?.toLowerCase() ??
        "";

      return (
        name.includes(query) ||
        country.includes(query)
      );
    });
  }, [competitions, search]);

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Competitions"
        subtitle="Explore leagues and football competitions"
      />

      <SportsMobileNav />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingVertical: 20,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-1">
          <SportsSidebar />

          <View className="mt-5 flex-1">
            {/* Page heading */}
            <View className="mb-6">
              <View className="mb-2 flex-row items-center">
                <View className="mr-2 h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/30">
                  <Trophy
                    size={20}
                    color="#4f46e5"
                  />
                </View>

                <Text className="text-2xl font-extrabold text-gray-900 dark:text-white">
                  Competitions
                </Text>
              </View>

              <Text className="text-sm leading-5 text-gray-500 dark:text-gray-400">
                Follow your favourite leagues,
                tournaments and competitions.
              </Text>
            </View>

            {/* Refresh */}
            <Pressable
              onPress={() => refetch?.()}
              disabled={isLoading}
              className={[
                "mb-5 h-10 flex-row items-center justify-center self-start rounded-xl border border-gray-200 bg-white px-4 dark:border-gray-800 dark:bg-gray-900",
                isLoading ? "opacity-60" : "",
              ].join(" ")}
            >
              <RefreshCw
                size={16}
                color={
                  isLoading
                    ? "#9ca3af"
                    : "#4b5563"
                }
              />

              <Text className="ml-2 text-xs font-bold text-gray-600 dark:text-gray-400">
                Refresh
              </Text>
            </Pressable>

            {/* Search */}
            <View className="mb-6">
              <View className="relative justify-center">
                <View className="absolute left-3 z-10">
                  <Search
                    size={16}
                    color="#9ca3af"
                  />
                </View>

                <TextInput
                  value={search}
                  onChangeText={setSearch}
                  placeholder="Search competitions..."
                  placeholderTextColor="#9ca3af"
                  autoCorrect={false}
                  autoCapitalize="none"
                  returnKeyType="search"
                  className="h-11 w-full rounded-xl border border-gray-200 bg-white pl-10 pr-4 text-sm text-gray-900 dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                />
              </View>
            </View>

            {/* Ad */}
            <View className="mb-6">
              <SportsAd />
            </View>

            {/* Content */}
            {isLoading ? (
              <LoadingState />
            ) : error ? (
              <ErrorState
                onRetry={() => refetch?.()}
              />
            ) : filteredCompetitions.length === 0 ? (
              <EmptyState search={search} />
            ) : (
              <View>
                <View className="mb-4">
                  <Text className="text-sm font-extrabold text-gray-900 dark:text-white">
                    Popular Competitions
                  </Text>

                  <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {filteredCompetitions.length}{" "}
                    competitions
                  </Text>
                </View>

                <View className="gap-4">
                  {filteredCompetitions.map(
                    (competition: any) => (
                      <CompetitionCard
                        key={competition.id}
                        competition={competition}
                      />
                    )
                  )}
                </View>
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function LoadingState() {
  return (
    <View className="gap-4">
      {Array.from({ length: 9 }).map(
        (_, index) => (
          <View
            key={index}
            className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900"
          >
            <View className="flex-row items-center">
              <View className="h-12 w-12 rounded-xl bg-gray-200 dark:bg-gray-800" />

              <View className="ml-3 flex-1">
                <View className="mb-2 h-3 w-32 rounded bg-gray-200 dark:bg-gray-800" />

                <View className="h-2.5 w-20 rounded bg-gray-100 dark:bg-gray-800" />
              </View>
            </View>

            <View className="mt-5 h-9 w-full rounded-xl bg-gray-100 dark:bg-gray-800" />
          </View>
        )
      )}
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
      <RefreshCw
        size={32}
        color="#9ca3af"
      />

      <Text className="mt-4 text-center text-base font-extrabold text-gray-900 dark:text-white">
        Unable to load competitions
      </Text>

      <Text className="mt-2 max-w-md text-center text-sm leading-5 text-gray-500 dark:text-gray-400">
        We couldn't retrieve the competitions
        right now.
      </Text>

      <Pressable
        onPress={onRetry}
        className="mt-5 flex-row items-center rounded-xl bg-indigo-600 px-4 py-2.5"
      >
        <RefreshCw
          size={14}
          color="#ffffff"
        />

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
        <Trophy
          size={24}
          color="#9ca3af"
        />
      </View>

      <Text className="mt-4 text-center text-base font-extrabold text-gray-900 dark:text-white">
        No competitions found
      </Text>

      <Text className="mt-2 max-w-md text-center text-sm leading-5 text-gray-500 dark:text-gray-400">
        {search
          ? `No competitions match "${search}".`
          : "There are no competitions available right now."}
      </Text>

      {search && (
        <AppLink
          href="/sports/competitions"
          className="mt-5 flex-row items-center rounded-xl bg-indigo-600 px-4 py-2.5"
        >
          <Text className="text-xs font-bold text-white">
            View all competitions
          </Text>

          <ChevronRight
            size={14}
            color="#ffffff"
          />
        </AppLink>
      )}
    </View>
  );
}