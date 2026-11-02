import AppLink from "@/components/AppLink";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  RefreshCw,
  Trophy,
} from "lucide-react-native";
import {
  Pressable,
  ScrollView,
  Text,
  View,
  Image,
} from "react-native";

import SportsHeader from "@/components/sports/SportsHeader";
import SportsAd from "@/components/sports/SportsAd";

import CompetitionHeader from "@/components/sports/CompetitionHeader";
import LeagueTable from "@/components/sports/LeagueTable";
import UpcomingMatchCard from "@/components/sports/UpcomingMatchCard";
import ResultMatchCard from "@/components/sports/ResultMatchCard";

import { useCompetition } from "@/hooks/sports/useCompetition";
import { useMatches } from "@/hooks/sports/useMatches";
import { useStandings } from "@/hooks/sports/useStandings";

interface CompetitionPageProps {
  params: {
    competitionId: string;
  };
}

type Tab =
  | "overview"
  | "matches"
  | "standings";

export default function CompetitionPage({
  params,
}: CompetitionPageProps) {
  const [activeTab, setActiveTab] =
    useState<Tab>("overview");

  const {
    competition,
    loading: competitionLoading,
    error: competitionError,
    refetch: refetchCompetition,
  } = useCompetition({
    competitionId: params.competitionId,
  });

  const {
    matches,
    loading: matchesLoading,
    refetch: refetchMatches,
  } = useMatches({
    competitionId: params.competitionId,
  });

  const {
    standings,
    loading: standingsLoading,
    error: standingsError,
    refetch: refetchStandings,
  } = useStandings({
    competitionId: params.competitionId,
  });

  const competitionMatches = matches ?? [];

  const upcomingMatches = useMemo(() => {
    return competitionMatches.filter(
      isUpcomingMatch
    );
  }, [competitionMatches]);

  const results = useMemo(() => {
    return competitionMatches.filter(
      isFinishedMatch
    );
  }, [competitionMatches]);

  const loading =
    competitionLoading ||
    matchesLoading ||
    standingsLoading;

  const handleRefresh = () => {
    refetchCompetition?.();
    refetchMatches?.();
    refetchStandings?.();
  };

  if (competitionLoading) {
    return <LoadingPage />;
  }

  if (competitionError) {
    return (
      <ErrorPage
        onRetry={handleRefresh}
      />
    );
  }

  if (!competition) {
    return <NotFoundPage />;
  }

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title={
          competition.name ?? "Competition"
        }
        subtitle="Competition centre"
      />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingVertical: 20,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-1">

          <View className="mt-5 flex-1">
            {/* Back button */}
            <View className="mb-5 flex-row items-center justify-between">
              <AppLink
                href="/sports/competitions"
                className="flex-row items-center"
              >
                <ArrowLeft
                  size={16}
                  color="#6b7280"
                />

                <Text className="ml-2 text-xs font-bold text-gray-500 dark:text-gray-400">
                  All competitions
                </Text>
              </AppLink>

              <Pressable
                onPress={handleRefresh}
                disabled={loading}
                className={[
                  "h-9 flex-row items-center rounded-xl border border-gray-200 bg-white px-3 dark:border-gray-800 dark:bg-gray-900",
                  loading ? "opacity-60" : "",
                ].join(" ")}
              >
                <RefreshCw
                  size={14}
                  color={
                    loading
                      ? "#9ca3af"
                      : "#6b7280"
                  }
                />

                <Text className="ml-2 text-xs font-bold text-gray-500 dark:text-gray-400">
                  Refresh
                </Text>
              </Pressable>
            </View>

            {/* Competition header */}
            <CompetitionHeader
              competition={competition}
            />

            {/* Ad */}
            <View className="my-6">
              <SportsAd />
            </View>

            {/* Tabs */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="border-b border-gray-200 dark:border-gray-800"
            >
              <View className="flex-row">
                <TabButton
                  label="Overview"
                  active={
                    activeTab === "overview"
                  }
                  onClick={() =>
                    setActiveTab("overview")
                  }
                />

                <TabButton
                  label="Matches"
                  active={
                    activeTab === "matches"
                  }
                  onClick={() =>
                    setActiveTab("matches")
                  }
                />

                <TabButton
                  label="Standings"
                  active={
                    activeTab === "standings"
                  }
                  onClick={() =>
                    setActiveTab("standings")
                  }
                />
              </View>
            </ScrollView>

            {/* Content */}
            <View className="mt-6">
              {activeTab === "overview" && (
                <Overview
                  competition={competition}
                  upcomingMatches={
                    upcomingMatches
                  }
                  results={results}
                  onMatches={() =>
                    setActiveTab("matches")
                  }
                  onStandings={() =>
                    setActiveTab("standings")
                  }
                />
              )}

              {activeTab === "matches" && (
                <MatchesTab
                  upcomingMatches={
                    upcomingMatches
                  }
                  results={results}
                />
              )}

              {activeTab === "standings" && (
                <StandingsTab
                  standings={standings ?? []}
                  loading={standingsLoading}
                />
              )}
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function Overview({
  competition,
  upcomingMatches,
  results,
  onMatches,
  onStandings,
}: {
  competition: any;
  upcomingMatches: any[];
  results: any[];
  onMatches: () => void;
  onStandings: () => void;
}) {
  return (
    <View className="gap-6">
      {/* Competition information */}
      <View className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        <View className="mb-5 flex-row items-center">
          <View className="h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 p-2 dark:bg-indigo-950/30">
            {competition.logo ? (
              <Image
                source={{
                  uri: competition.logo,
                }}
                resizeMode="contain"
                className="h-full w-full"
              />
            ) : (
              <Trophy
                size={20}
                color="#4f46e5"
              />
            )}
          </View>

          <View className="ml-3 flex-1">
            <Text className="text-base font-extrabold text-gray-900 dark:text-white">
              {competition.name}
            </Text>

            {(competition.country?.name ||
              competition.country) && (
              <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {competition.country?.name ??
                  competition.country}
              </Text>
            )}
          </View>
        </View>

        <View className="gap-3">
          <StatBox
            label="Upcoming"
            value={upcomingMatches.length}
          />

          <StatBox
            label="Results"
            value={results.length}
          />

          <StatBox
            label="Season"
            value={
              competition.season?.name ??
              competition.season ??
              "Current"
            }
          />
        </View>
      </View>

      {/* Quick links */}
      <View className="gap-3">
        <Pressable
          onPress={onMatches}
          className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900"
        >
          <View className="flex-row items-center justify-between">
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/30">
              <CalendarDays
                size={20}
                color="#4f46e5"
              />
            </View>

            <Text className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
              View
            </Text>
          </View>

          <Text className="mt-4 text-sm font-extrabold text-gray-900 dark:text-white">
            Fixtures & Results
          </Text>

          <Text className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">
            Follow upcoming fixtures and
            completed matches.
          </Text>
        </Pressable>

        <Pressable
          onPress={onStandings}
          className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900"
        >
          <View className="flex-row items-center justify-between">
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/30">
              <Trophy
                size={20}
                color="#4f46e5"
              />
            </View>

            <Text className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
              View
            </Text>
          </View>

          <Text className="mt-4 text-sm font-extrabold text-gray-900 dark:text-white">
            League Table
          </Text>

          <Text className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">
            See teams, positions, points and
            season standings.
          </Text>
        </Pressable>
      </View>

      {/* Upcoming */}
      {upcomingMatches.length > 0 && (
        <View>
          <SectionTitle
            title="Upcoming Matches"
            count={upcomingMatches.length}
          />

          <View className="gap-3">
            {upcomingMatches
              .slice(0, 4)
              .map((match) => (
                <UpcomingMatchCard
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

function MatchesTab({
  upcomingMatches,
  results,
}: {
  upcomingMatches: any[];
  results: any[];
}) {
  return (
    <View className="gap-8">
      <View>
        <SectionTitle
          title="Upcoming Matches"
          count={upcomingMatches.length}
        />

        {upcomingMatches.length === 0 ? (
          <EmptyInline text="No upcoming matches available." />
        ) : (
          <View className="gap-3">
            {upcomingMatches.map(
              (match) => (
                <UpcomingMatchCard
                  key={match.id}
                  match={match}
                />
              )
            )}
          </View>
        )}
      </View>

      <View>
        <SectionTitle
          title="Recent Results"
          count={results.length}
        />

        {results.length === 0 ? (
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

function StandingsTab({
  standings,
  loading,
}: {
  standings: any[];
  loading: boolean;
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

      <LeagueTable
        standings={standings}
        loading={loading}
      />
    </View>
  );
}

function TabButton({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <Pressable
      onPress={onClick}
      className="relative px-5 py-3"
    >
      <Text
        className={
          active
            ? "text-xs font-bold text-indigo-600 dark:text-indigo-400"
            : "text-xs font-bold text-gray-500 dark:text-gray-400"
        }
      >
        {label}
      </Text>

      {active && (
        <View className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-indigo-600 dark:bg-indigo-400" />
      )}
    </Pressable>
  );
}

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
        {count}{" "}
        {count === 1
          ? "match"
          : "matches"}
      </Text>
    </View>
  );
}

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

function LoadingPage() {
  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Competition"
        subtitle="Loading competition..."
      />

      <SportsMobileNav />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingVertical: 32,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-1">
          <SportsSidebar />

          <View className="mt-5 flex-1">
            <View className="rounded-3xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
              <View className="flex-row items-center">
                <View className="h-16 w-16 rounded-2xl bg-gray-200 dark:bg-gray-800" />

                <View className="ml-4">
                  <View className="mb-3 h-4 w-48 rounded bg-gray-200 dark:bg-gray-800" />

                  <View className="h-3 w-28 rounded bg-gray-100 dark:bg-gray-800" />
                </View>
              </View>

              <View className="mt-8 h-10 rounded-xl bg-gray-100 dark:bg-gray-800" />
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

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

      <SportsMobileNav />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingVertical: 64,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="rounded-2xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
          <View className="items-center">
            <RefreshCw
              size={32}
              color="#9ca3af"
            />

            <Text className="mt-4 text-center text-lg font-extrabold text-gray-900 dark:text-white">
              Unable to load competition
            </Text>

            <Text className="mt-2 text-center text-sm leading-5 text-gray-500 dark:text-gray-400">
              Something went wrong while loading
              this competition.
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

function NotFoundPage() {
  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Competition"
        subtitle="Competition centre"
      />

      <SportsMobileNav />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingVertical: 64,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="rounded-2xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
          <View className="items-center">
            <Trophy
              size={40}
              color="#9ca3af"
            />

            <Text className="mt-4 text-center text-lg font-extrabold text-gray-900 dark:text-white">
              Competition not found
            </Text>

            <Text className="mt-2 text-center text-sm leading-5 text-gray-500 dark:text-gray-400">
              The competition you're looking for
              could not be found.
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
        </View>
      </ScrollView>
    </View>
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