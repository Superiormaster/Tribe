import { useCallback, useState } from "react";

import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { useLocalSearchParams } from "expo-router";

import {
  ArrowLeft,
  CalendarDays,
  RefreshCw,
  Trophy,
} from "lucide-react-native";

import AppLink from "@/components/AppLink";

import SportsHeader from "@/components/sports/SportsHeader";
import SportsAd from "@/components/sports/SportsAd";

import CompetitionHeader from "@/components/sports/CompetitionHeader";
import LeagueTable from "@/components/sports/LeagueTable";
import UpcomingMatchCard from "@/components/sports/UpcomingMatchCard";
import ResultMatchCard from "@/components/sports/ResultMatchCard";
import LiveMatches from "@/components/sports/LiveMatches";

import { useCompetitionMatches } from "@/hooks/sports/useCompetitionMatches";
import { useCompetition } from "@/hooks/sports/useCompetition";
import { useStandings } from "@/hooks/sports/useStandings";
import { useLiveClock } from "@/hooks/sports/useLiveClock";

type Tab = "overview" | "matches" | "standings";

export default function CompetitionPage() {
  const [activeTab, setActiveTab] = useState<Tab>("overview");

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

  const now = useLiveClock();

  const {
    data: competitionMatchesData,
    loading: matchesLoading,
    error: matchesError,
    refetch: refetchMatches,
  } = useCompetitionMatches({
    competitionId,
  });

  const {
    standings,
    season: currentSeason,
    loading: standingsLoading,
    error: standingsError,
    refetch: refetchStandings,
  } = useStandings({
    competitionId,
  });

  // The backend already groups matches by status.
  const liveMatches = competitionMatchesData?.live ?? [];
  const upcomingMatches = competitionMatchesData?.upcoming ?? [];
  const results = competitionMatchesData?.results ?? [];

  const matchCounts = competitionMatchesData?.counts ?? {
    live: 0,
    upcoming: 0,
    finished: 0,
  };

  const loading =
    competitionLoading ||
    matchesLoading ||
    standingsLoading;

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
        subtitle="Competition centre"
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="px-4 py-5 pb-28"
      >
        {/* Back button and refresh */}
        <View className="mb-5 flex-row items-center justify-between gap-3">
          <AppLink
            href="/sports/competitions"
            className="flex-row items-center gap-2"
          >
            <ArrowLeft size={16} color="#6B7280" />

            <Text className="text-xs font-bold text-gray-500 dark:text-gray-400">
              All competitions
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
          season={currentSeason}
          showBackButton={false}
        />

        {/* Advertisement */}
        <View className="my-6">
          <SportsAd />
        </View>

        {/* Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="border-b border-gray-200 dark:border-gray-800"
          contentContainerClassName="flex-row"
        >
          <TabButton
            label="Overview"
            active={activeTab === "overview"}
            onPress={() => setActiveTab("overview")}
          />

          <TabButton
            label="Matches"
            active={activeTab === "matches"}
            onPress={() => setActiveTab("matches")}
          />

          {/*
          Standings tab intentionally remains hidden,
          matching the original page.
          */}
        </ScrollView>

        {/* Tab content */}
        <View className="mt-6">
          {activeTab === "overview" && (
            <Overview
              competition={competition}
              liveMatches={liveMatches}
              upcomingMatches={upcomingMatches}
              results={results}
              standings={standings}
              currentSeason={currentSeason}
              now={now}
              matchCounts={matchCounts}
              matchesLoading={matchesLoading}
              matchesError={matchesError}
              onMatches={() => setActiveTab("matches")}
              onStandings={() => setActiveTab("standings")}
            />
          )}

          {activeTab === "matches" && (
            <MatchesTab
              liveMatches={liveMatches}
              upcomingMatches={upcomingMatches}
              results={results}
              now={now}
              loading={matchesLoading}
              error={matchesError}
            />
          )}

          {activeTab === "standings" && (
            <StandingsTab
              standings={standings}
              loading={standingsLoading}
              error={standingsError}
            />
          )}
        </View>
      </ScrollView>
    </View>
  );
}

/* =========================================
   OVERVIEW
========================================= */

function Overview({
  competition,
  liveMatches,
  upcomingMatches,
  results,
  standings,
  currentSeason,
  matchCounts,
  matchesLoading,
  matchesError,
  now,
  onMatches,
  onStandings,
}: {
  competition: any;
  standings: any[];
  currentSeason: string | null;
  now?: number;
  liveMatches: any[];
  upcomingMatches: any[];
  results: any[];
  matchCounts: {
    live: number;
    upcoming: number;
    finished: number;
  };
  matchesLoading: boolean;
  matchesError: string | null;
  onMatches: () => void;
  onStandings: () => void;
}) {
  const country =
    competition.country?.name ?? competition.country;

  return (
    <View className="gap-6">
      {/* Competition information */}
      <View className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        <View className="mb-5 flex-row items-center gap-3">
          <View className="h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 p-2 dark:bg-indigo-950/30">
            {competition.logo_url ? (
              <Image
                source={{ uri: competition.logo_url }}
                resizeMode="contain"
                className="h-full w-full"
              />
            ) : (
              <Trophy size={20} color="#4F46E5" />
            )}
          </View>

          <View className="min-w-0 flex-1">
            <Text className="text-base font-extrabold text-gray-900 dark:text-white">
              {competition.name}
            </Text>

            {country ? (
              <Text className="text-xs text-gray-500 dark:text-gray-400">
                {country}
              </Text>
            ) : null}
          </View>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            gap: 12,
            paddingRight: 4,
          }}
        >
          <View className="w-32">
            <StatBox label="Live" value={matchCounts.live} />
          </View>
        
          <View className="w-32">
            <StatBox label="Upcoming" value={matchCounts.upcoming} />
          </View>
        
          <View className="w-32">
            <StatBox label="Finished" value={matchCounts.finished} />
          </View>
        
          <View className="w-32">
            <StatBox
              label="Season"
              value={currentSeason ?? "Unavailable"}
            />
          </View>
        </ScrollView>
      </View>

      {matchesError && (
        <ErrorInline text={matchesError} />
      )}

      {/* Quick links */}
      <View className="gap-3">
        <Pressable
          onPress={onMatches}
          className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900"
        >
          <View className="flex-row items-center justify-between">
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/30">
              <CalendarDays size={20} color="#4F46E5" />
            </View>

            <Text className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
              View
            </Text>
          </View>

          <Text className="mt-4 text-sm font-extrabold text-gray-900 dark:text-white">
            Fixtures & Results
          </Text>

          <Text className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">
            Follow live matches, upcoming fixtures and completed matches.
          </Text>
        </Pressable>

        {/*
        The League Table quick link remains disabled,
        matching the original page.
        */}
      </View>

      {/* Live matches */}
      {liveMatches.length > 0 && (
        <View>
          <SectionTitle
            title="Live Matches"
            count={liveMatches.length}
          />

          <LiveMatches
            now={now}
            matches={liveMatches}
          />
        </View>
      )}

      {/* Upcoming matches */}
      <View>
        <SectionTitle
          title="Upcoming Matches"
          count={upcomingMatches.length}
        />

        {matchesLoading ? (
          <EmptyInline text="Loading upcoming matches..." />
        ) : upcomingMatches.length === 0 ? (
          <EmptyInline text="No upcoming matches available." />
        ) : (
          <View className="gap-3">
            {upcomingMatches.slice(0, 4).map((match) => (
              <UpcomingMatchCard
                key={match.id}
                match={match}
              />
            ))}
          </View>
        )}
      </View>

      {/* Recent results */}
      {results.length > 0 && (
        <View>
          <SectionTitle
            title="Recent Results"
            count={results.length}
          />

          <View className="gap-3">
            {results.slice(0, 4).map((match) => (
              <ResultMatchCard
                key={match.id}
                match={match}
              />
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

/* =========================================
   MATCHES TAB
========================================= */

function MatchesTab({
  liveMatches,
  upcomingMatches,
  results,
  loading,
  now,
  error,
}: {
  liveMatches: any[];
  upcomingMatches: any[];
  results: any[];
  now?: number;
  loading: boolean;
  error: string | null;
}) {
  return (
    <View className="gap-8">
      {error && (
        <ErrorInline text={error} />
      )}

      {/* Live matches */}
      <View>
        <SectionTitle
          title="Live Matches"
          count={liveMatches.length}
        />

        {loading ? (
          <EmptyInline text="Loading live matches..." />
        ) : liveMatches.length === 0 ? (
          <EmptyInline text="There are no live matches in this competition." />
        ) : (
          <LiveMatches
            now={now}
            matches={liveMatches}
          />
        )}
      </View>

      {/* Upcoming matches */}
      <View>
        <SectionTitle
          title="Upcoming Matches"
          count={upcomingMatches.length}
        />

        {loading ? (
          <EmptyInline text="Loading upcoming matches..." />
        ) : upcomingMatches.length === 0 ? (
          <EmptyInline text="No upcoming matches available." />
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
      </View>

      {/* Finished matches */}
      <View>
        <SectionTitle
          title="Results"
          count={results.length}
        />

        {loading ? (
          <EmptyInline text="Loading results..." />
        ) : results.length === 0 ? (
          <EmptyInline text="No results available." />
        ) : (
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
    </View>
  );
}

/* =========================================
   STANDINGS TAB
========================================= */

function StandingsTab({
  standings,
  loading,
  error,
}: {
  standings: any[];
  loading: boolean;
  error: string | null;
}) {
  return (
    <View>
      <View className="mb-4">
        <Text className="text-base font-extrabold text-gray-900 dark:text-white">
          League Table
        </Text>

        <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          Current competition standings.
        </Text>
      </View>

      {error && (
        <View className="mb-4">
          <ErrorInline text={error} />
        </View>
      )}

      <LeagueTable
        standings={standings}
        loading={loading}
      />
    </View>
  );
}

/* =========================================
   TAB BUTTON
========================================= */

function TabButton({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className="relative px-5 py-3"
    >
      <Text
        className={`text-xs font-bold ${
          active
            ? "text-indigo-600 dark:text-indigo-400"
            : "text-gray-500 dark:text-gray-400"
        }`}
      >
        {label}
      </Text>

      {active && (
        <View className="absolute bottom-0 right-2 left-2 h-0.5 rounded-full bg-indigo-600 dark:bg-indigo-400" />
      )}
    </Pressable>
  );
}

/* =========================================
   SECTION TITLE
========================================= */

function SectionTitle({
  title,
  count,
}: {
  title: string;
  count: number;
}) {
  return (
    <View className="mb-3 flex-row items-center justify-between">
      <Text className="text-sm font-extrabold text-gray-900 dark:text-white">
        {title}
      </Text>

      <Text className="text-[11px] font-semibold text-gray-400 dark:text-gray-500">
        {count} {count === 1 ? "match" : "matches"}
      </Text>
    </View>
  );
}

/* =========================================
   STAT BOX
========================================= */

function StatBox({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <View className="rounded-xl bg-gray-50 p-4 dark:bg-gray-800">
      <Text className="text-[10px] font-bold uppercase tracking-wide text-gray-400 dark:text-gray-500">
        {label}
      </Text>

      <Text className="mt-1 text-lg font-extrabold text-gray-900 dark:text-white">
        {value}
      </Text>
    </View>
  );
}

/* =========================================
   EMPTY INLINE
========================================= */

function EmptyInline({
  text,
}: {
  text: string;
}) {
  return (
    <View className="rounded-2xl border border-gray-200 bg-white px-5 py-10 dark:border-gray-800 dark:bg-gray-900">
      <Text className="text-center text-sm text-gray-500 dark:text-gray-400">
        {text}
      </Text>
    </View>
  );
}

/* =========================================
   ERROR INLINE
========================================= */

function ErrorInline({
  text,
}: {
  text: string;
}) {
  return (
    <View className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 dark:border-red-900/50 dark:bg-red-950/20">
      <Text className="text-xs text-red-600 dark:text-red-400">
        {text}
      </Text>
    </View>
  );
}

/* =========================================
   LOADING PAGE
========================================= */

function LoadingPage() {
  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Competition"
        subtitle="Loading competition..."
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="px-4 py-8 pb-28"
      >
        <View className="rounded-3xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
          <View className="flex-row items-center gap-4">
            <View className="h-16 w-16 rounded-2xl bg-gray-200 dark:bg-gray-800" />

            <View className="flex-1 gap-3">
              <View className="h-4 w-48 rounded bg-gray-200 dark:bg-gray-800" />
              <View className="h-3 w-28 rounded bg-gray-100 dark:bg-gray-800" />
            </View>
          </View>

          <View className="mt-8 h-10 rounded-xl bg-gray-100 dark:bg-gray-800" />
        </View>
      </ScrollView>
    </View>
  );
}

/* =========================================
   ERROR PAGE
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
        subtitle="Competition centre"
      />

      <ScrollView
        contentContainerClassName="flex-grow justify-center px-4 py-16 pb-28"
      >
        <View className="items-center rounded-2xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
          <RefreshCw size={32} color="#9CA3AF" />

          <Text className="mt-4 text-center text-lg font-extrabold text-gray-900 dark:text-white">
            Unable to load competition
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
      </ScrollView>
    </View>
  );
}

/* =========================================
   NOT FOUND PAGE
========================================= */

function NotFoundPage() {
  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Competition"
        subtitle="Competition centre"
      />

      <ScrollView
        contentContainerClassName="flex-grow justify-center px-4 py-16 pb-28"
      >
        <View className="items-center rounded-2xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
          <Trophy size={40} color="#9CA3AF" />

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