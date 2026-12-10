import { useCallback } from "react";
import {
  ArrowLeft,
  CalendarDays,
  RefreshCw,
} from "lucide-react-native";

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { useLocalSearchParams } from "expo-router";

import AppLink from "@/components/AppLink";

import SportsHeader from "@/components/sports/SportsHeader";
import SportsAd from "@/components/sports/SportsAd";

import CompetitionHeader from "@/components/sports/CompetitionHeader";
import UpcomingMatchCard from "@/components/sports/UpcomingMatchCard";

import { useCompetition } from "@/hooks/sports/useCompetition";
import { useCompetitionMatches } from "@/hooks/sports/useCompetitionMatches";
import { useStandings } from "@/hooks/sports/useStandings";

export default function FixturesPage() {
  const { competitionId: routeCompetitionId } =
    useLocalSearchParams<{ competitionId: string | string[] }>();

  const competitionId = Array.isArray(routeCompetitionId)
    ? routeCompetitionId[0] ?? ""
    : routeCompetitionId ?? "";

  const {
    competition,
    loading: competitionLoading,
    error: competitionError,
    refetch: refetchCompetition,
  } = useCompetition({
    competitionId,
  });

  const {
    data: competitionMatchesData,
    loading: matchesLoading,
    error: matchesError,
    refetch: refetchMatches,
  } = useCompetitionMatches({
    competitionId,
  });

  const {
    season: currentSeason,
    refetch: refetchStandings,
  } = useStandings({
    competitionId,
  });

  const upcomingMatches = competitionMatchesData?.upcoming ?? [];

  const loading = competitionLoading || matchesLoading;

  const handleRefresh = useCallback(() => {
    refetchCompetition?.();
    refetchMatches?.();
    refetchStandings?.();
  }, [
    refetchCompetition,
    refetchMatches,
    refetchStandings,
  ]);

  if (competitionLoading) {
    return <LoadingPage />;
  }

  if (competitionError) {
    return <ErrorPage onRetry={handleRefresh} />;
  }

  if (!competition) {
    return <NotFoundPage />;
  }

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title={competition.name ?? "Competition"}
        subtitle="Upcoming fixtures"
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="px-4 py-5 pb-28"
      >
        {/* Back and refresh */}
        <View className="mb-5 flex-row items-center justify-between gap-3">
          <AppLink
            href={`/sports/competitions/${competitionId}`}
            className="flex-row items-center gap-2"
          >
            <ArrowLeft size={16} color="#6B7280" />

            <Text className="text-xs font-bold text-gray-500 dark:text-gray-400">
              Competition overview
            </Text>
          </AppLink>

          <Pressable
            onPress={handleRefresh}
            disabled={loading}
            className="h-9 flex-row items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 dark:border-gray-800 dark:bg-gray-900"
          >
            {loading ? (
              <ActivityIndicator size="small" color="#2563EB" />
            ) : (
              <RefreshCw size={14} color="#6B7280" />
            )}

            <Text className="text-xs font-bold text-gray-500 dark:text-gray-400">
              Refresh
            </Text>
          </Pressable>
        </View>

        {/* Competition header */}
        <CompetitionHeader
          competition={competition}
          season={
            currentSeason
              ? Number(currentSeason)
              : undefined
          }
          showBackButton={false}
        />

        {/* Advertisement */}
        <View className="my-6">
          <SportsAd />
        </View>

        {/* Fixtures heading */}
        <View className="mb-6 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <View className="flex-row items-center gap-3">
            <View className="h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/30">
              <CalendarDays size={21} color="#4F46E5" />
            </View>

            <View className="min-w-0 flex-1">
              <Text className="text-lg font-extrabold text-gray-900 dark:text-white">
                Upcoming Fixtures
              </Text>

              <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {competition.name}
                {currentSeason ? ` · ${currentSeason} Season` : ""}
              </Text>
            </View>
          </View>

          <View className="mt-5 flex-row items-center justify-between border-t border-gray-100 pt-4 dark:border-gray-800">
            <Text className="text-xs font-semibold text-gray-500 dark:text-gray-400">
              Scheduled matches
            </Text>

            <View className="rounded-full bg-indigo-50 px-3 py-1 dark:bg-indigo-950/40">
              <Text className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400">
                {upcomingMatches.length}
              </Text>
            </View>
          </View>
        </View>

        {/* Matches advertisement */}
        <View className="mb-5">
          <SportsAd />
        </View>

        {/* Matches error */}
        {matchesError && (
          <ErrorInline text={matchesError} />
        )}

        {/* Fixtures */}
        {matchesLoading ? (
          <LoadingFixtures />
        ) : upcomingMatches.length === 0 ? (
          <EmptyFixtures />
        ) : (
          <View className="gap-3">
            {upcomingMatches.map((match) => (
              <UpcomingMatchCard
                key={match.id}
                match={match}
              />
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

/* =========================================
   PAGE LOADING
========================================= */

function LoadingPage() {
  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Competition"
        subtitle="Loading fixtures..."
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="px-4 py-8 pb-28"
      >
        <View className="rounded-3xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
          <View className="h-5 w-48 rounded bg-gray-200 dark:bg-gray-800" />

          <View className="mt-5 h-24 rounded-xl bg-gray-100 dark:bg-gray-800" />

          <View className="mt-6 gap-4">
            <View className="h-36 rounded-xl bg-gray-100 dark:bg-gray-800" />
            <View className="h-36 rounded-xl bg-gray-100 dark:bg-gray-800" />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

/* =========================================
   PAGE ERROR
========================================= */

function ErrorPage({
  onRetry,
}: {
  onRetry: () => void;
}) {
  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Competition"
        subtitle="Upcoming fixtures"
      />

      <ScrollView
        contentContainerClassName="flex-grow justify-center px-4 py-16 pb-28"
      >
        <View className="rounded-2xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
          <View className="items-center">
            <RefreshCw size={32} color="#9CA3AF" />

            <Text className="mt-4 text-center text-lg font-extrabold text-gray-900 dark:text-white">
              Unable to load fixtures
            </Text>

            <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
              Something went wrong while loading this competition.
            </Text>

            <Pressable
              onPress={onRetry}
              className="mt-5 rounded-xl bg-indigo-600 px-4 py-2.5"
            >
              <Text className="text-xs font-bold text-white">
                Try again
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

/* =========================================
   NOT FOUND
========================================= */

function NotFoundPage() {
  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Competition"
        subtitle="Upcoming fixtures"
      />

      <ScrollView
        contentContainerClassName="flex-grow justify-center px-4 py-16 pb-28"
      >
        <View className="items-center rounded-2xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
          <CalendarDays size={40} color="#9CA3AF" />

          <Text className="mt-4 text-center text-lg font-extrabold text-gray-900 dark:text-white">
            Competition not found
          </Text>

          <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
            The competition you're looking for could not be found.
          </Text>

          <AppLink
            href="/sports/competitions"
            className="mt-5 rounded-xl bg-indigo-600 px-4 py-2.5"
          >
            <Text className="text-xs font-bold text-white">
              Browse competitions
            </Text>
          </AppLink>
        </View>
      </ScrollView>
    </View>
  );
}

/* =========================================
   FIXTURES LOADING
========================================= */

function LoadingFixtures() {
  return (
    <View className="gap-3">
      {[1, 2, 3, 4].map((item) => (
        <View
          key={item}
          className="h-36 rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
        />
      ))}
    </View>
  );
}

/* =========================================
   EMPTY FIXTURES
========================================= */

function EmptyFixtures() {
  return (
    <View className="items-center rounded-2xl border border-gray-200 bg-white px-5 py-12 dark:border-gray-800 dark:bg-gray-900">
      <CalendarDays size={36} color="#9CA3AF" />

      <Text className="mt-4 text-center text-sm font-extrabold text-gray-900 dark:text-white">
        No upcoming fixtures
      </Text>

      <Text className="mt-2 text-center text-xs text-gray-500 dark:text-gray-400">
        There are no upcoming matches available for this competition.
      </Text>
    </View>
  );
}

/* =========================================
   INLINE ERROR
========================================= */

function ErrorInline({
  text,
}: {
  text: string;
}) {
  return (
    <View className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 dark:border-red-900/50 dark:bg-red-950/20">
      <Text className="text-xs text-red-600 dark:text-red-400">
        {text}
      </Text>
    </View>
  );
}