import { useCallback } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { useLocalSearchParams } from "expo-router";

import {
  ArrowLeft,
  RefreshCw,
  Trophy,
} from "lucide-react-native";

import AppLink from "@/components/AppLink";

import SportsHeader from "@/components/sports/SportsHeader";
import SportsAd from "@/components/sports/SportsAd";

import CompetitionHeader from "@/components/sports/CompetitionHeader";
import ResultMatchCard from "@/components/sports/ResultMatchCard";

import { useCompetition } from "@/hooks/sports/useCompetition";
import { useCompetitionMatches } from "@/hooks/sports/useCompetitionMatches";
import { useStandings } from "@/hooks/sports/useStandings";

export default function CompetitionResultsPage() {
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
  } = useCompetition({ competitionId });

  const {
    data: competitionMatchesData,
    loading: matchesLoading,
    error: matchesError,
    refetch: refetchMatches,
  } = useCompetitionMatches({ competitionId });

  const {
    season: currentSeason,
    refetch: refetchStandings,
  } = useStandings({ competitionId });

  const results = competitionMatchesData?.results ?? [];

  const loading = competitionLoading || matchesLoading;
  const error = competitionError || matchesError;

  const handleRefresh = useCallback(async () => {
    await Promise.all([
      refetchCompetition?.(),
      refetchMatches?.(),
      refetchStandings?.(),
    ]);
  }, [
    refetchCompetition,
    refetchMatches,
    refetchStandings,
  ]);

  return (
    <View className="flex-1 bg-gray-50 dark:bg-slate-950">
      <SportsHeader />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="px-4 pb-28 pt-6"
      >
        {/* Back navigation and refresh */}
        <View className="mb-5 flex-row items-center justify-between gap-3">
          <AppLink
            href={`/sports/competitions/${competitionId}`}
            className="flex-row items-center gap-2"
          >
            <ArrowLeft size={16} color="#94A3B8" />

            <Text className="text-sm text-gray-500 dark:text-slate-400">
              Back to competition
            </Text>
          </AppLink>

          <Pressable
            onPress={handleRefresh}
            disabled={loading}
            accessibilityLabel="Refresh results"
            className="flex-row items-center gap-2 rounded-lg border border-slate-700 px-3 py-2"
          >
            {loading ? (
              <ActivityIndicator size="small" color="#94A3B8" />
            ) : (
              <RefreshCw size={16} color="#CBD5E1" />
            )}

            <Text className="text-sm text-gray-500 dark:text-slate-300">
              Refresh
            </Text>
          </Pressable>
        </View>

        {/* Competition header */}
        {competition && (
          <CompetitionHeader
            competition={competition}
            season={
              currentSeason
                ? Number(currentSeason)
                : undefined
            }
          />
        )}

        {/* Advertisement */}
        <View className="my-5">
          <SportsAd />
        </View>

        {/* Results section */}
        <View className="mt-2">
          <View className="mb-5 flex-row items-center justify-between gap-4">
            <View className="min-w-0 flex-1">
              <View className="flex-row items-center gap-2">
                <Trophy size={20} color="#60A5FA" />

                <Text className="text-xl font-bold text-gray-900 dark:text-white">
                  Results
                </Text>
              </View>

              <Text className="mt-1 text-sm text-slate-700 dark:text-slate-400">
                Completed matches
                {competition?.name
                  ? ` in ${competition.name}`
                  : ""}
              </Text>
            </View>

            {!loading && (
              <View className="rounded-full bg-slate-200 dark:bg-slate-800 px-3 py-1">
                <Text className="text-sm text-slate-600 dark:text-slate-300">
                  {results.length}{" "}
                  {results.length === 1 ? "match" : "matches"}
                </Text>
              </View>
            )}
          </View>

          {/* Loading */}
          {loading && <ResultsLoading />}

          {/* Error */}
          {!loading && error && (
            <ResultsError
              error={error}
              onRetry={handleRefresh}
            />
          )}

          {/* Empty state */}
          {!loading && !error && results.length === 0 && (
            <EmptyResults />
          )}

          {/* Results */}
          {!loading && !error && results.length > 0 && (
            <View className="gap-3">
              {results.map((match) => (
                <ResultMatchCard
                  key={match.id}
                  match={match}
                />
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

/* =========================================
   RESULTS LOADING
========================================= */

function ResultsLoading() {
  return (
    <View className="gap-3">
      {Array.from({ length: 5 }).map((_, index) => (
        <View
          key={index}
          className="h-24 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900"
        />
      ))}
    </View>
  );
}

/* =========================================
   RESULTS ERROR
========================================= */

function ResultsError({
  error,
  onRetry,
}: {
  error: string;
  onRetry: () => void;
}) {
  return (
    <View className="rounded-xl border border-red-900/50 bg-red-950/20 p-5">
      <Text className="font-medium text-red-300">
        Unable to load results
      </Text>

      <Text className="mt-1 text-sm text-slate-400">
        {error}
      </Text>

      <Pressable
        onPress={onRetry}
        className="mt-4 self-start rounded-lg bg-red-500/10 px-4 py-2"
      >
        <Text className="text-sm font-medium text-red-300">
          Try again
        </Text>
      </Pressable>
    </View>
  );
}

/* =========================================
   EMPTY RESULTS
========================================= */

function EmptyResults() {
  return (
    <View className="items-center rounded-xl border border-slate-800 bg-slate-900/50 px-5 py-12">
      <Trophy size={40} color="#475569" />

      <Text className="mt-4 font-semibold text-white">
        No results available
      </Text>

      <Text className="mt-2 text-center text-sm text-slate-400">
        Completed matches for this competition will appear here.
      </Text>
    </View>
  );
}