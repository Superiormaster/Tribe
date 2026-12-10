import AppLink from "@/components/AppLink";

import React, { useMemo, useState } from "react";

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

import SportsHeader from "@/components/sports/SportsHeader";
import SportsAd from "@/components/sports/SportsAd";

import TeamHeader from "@/components/sports/TeamHeader";
import UpcomingMatchCard from "@/components/sports/UpcomingMatchCard";
import ResultMatchCard from "@/components/sports/ResultMatchCard";
import LiveMatchCard from "@/components/sports/LiveMatchCard";

import { useLiveClock } from "@/hooks/sports/useLiveClock";
import { useTeam } from "@/hooks/sports/useTeam";
import { useTeamMatches } from "@/hooks/sports/useTeamMatches";

type MatchTab = "all" | "upcoming" | "results";

export default function TeamMatchesPage() {
  const routeParams = useLocalSearchParams<{
    teamId: string | string[];
  }>();

  const teamId = Array.isArray(routeParams.teamId)
    ? routeParams.teamId[0] ?? ""
    : routeParams.teamId ?? "";

  const [activeTab, setActiveTab] =
    useState<MatchTab>("all");

  const {
    team,
    loading: teamLoading,
    error: teamError,
    refetch: refetchTeam,
  } = useTeam({
    teamId: teamId,
  });

  const {
    matches = [],
    count,
    loading: matchesLoading,
    error: matchesError,
    refetch: refetchMatches,
  } = useTeamMatches({
    teamId,
    page: 1,
    pageSize: 20,
    enabled: Boolean(teamId),
  });

  const now = useLiveClock();

  const loading = teamLoading || matchesLoading;
  const error = teamError || matchesError;

  const liveMatches = useMemo(
    () => matches.filter((match) => match.is_live),
    [matches]
  );

  const results = useMemo(
    () => matches.filter((match) => match.is_finished),
    [matches]
  );

  const upcomingMatches = useMemo(
    () =>
      matches.filter(
        (match) =>
          !match.is_live &&
          !match.is_finished
      ),
    [matches]
  );

  const matchCountry = useMemo(() => {
    for (const match of matches) {
      const country =
        match.competition?.country ??
        match.competition_country ??
        match.competition?.country_data;

      if (country?.name || country?.flag_url) {
        return country;
      }
    }

    return null;
  }, [matches]);

  const teamCountry = useMemo(() => {
    const country = team?.country;

    return {
      name: country?.name ?? matchCountry?.name ?? null,
      flag_url:
        country?.flag_url ??
        matchCountry?.flag_url ??
        null,
    };
  }, [team, matchCountry]);

  const allMatches = useMemo(
    () => [
      ...liveMatches,
      ...upcomingMatches,
      ...results,
    ],
    [liveMatches, upcomingMatches, results]
  );

  const displayedMatches = useMemo(() => {
    switch (activeTab) {
      case "upcoming":
        return upcomingMatches;

      case "results":
        return results;

      default:
        return allMatches;
    }
  }, [
    activeTab,
    allMatches,
    upcomingMatches,
    results,
  ]);

  const handleRefresh = async () => {
    await Promise.all([
      refetchTeam?.(),
      refetchMatches?.(),
    ]);
  };

  if (loading) {
    return <LoadingState />;
  }

  if (error) {
    return (
      <ErrorState onRetry={handleRefresh} />
    );
  }

  if (!team) {
    return <NotFoundState />;
  }

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <ScrollView
        className="flex-1"
        contentContainerClassName="pb-28"
        showsVerticalScrollIndicator={false}
      >
        <SportsHeader
          title={`${team.name ?? "Team"} Matches`}
          subtitle="Fixtures, results and live matches"
        />

        <View className="px-4 py-5">
          {/* Navigation */}
          <View className="mb-5 flex-row items-center justify-between">
            <AppLink
              href={`/sports/teams/${teamId}`}
              className="flex-row items-center gap-2"
            >
              <ArrowLeft size={16} color="#6b7280" />

              <Text className="text-xs font-bold text-gray-500 dark:text-gray-400">
                Back to team
              </Text>
            </AppLink>

            <Pressable
              onPress={handleRefresh}
              disabled={loading}
              className={[
                "h-9 flex-row items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 dark:border-gray-800 dark:bg-gray-900",
                loading ? "opacity-60" : "",
              ].join(" ")}
            >
              {loading ? (
                <ActivityIndicator
                  size="small"
                  color="#6b7280"
                />
              ) : (
                <RefreshCw
                  size={14}
                  color="#6b7280"
                />
              )}

              <Text className="text-xs font-bold text-gray-500 dark:text-gray-400">
                Refresh
              </Text>
            </Pressable>
          </View>

          {/* Team header */}
          <TeamHeader
            team={team}
            showBackButton={false}
            teamId={teamId}
            country={teamCountry}
          />

          {/* Advertisement */}
          <View className="my-6">
            <SportsAd />
          </View>

          {/* Page heading */}
          <View className="mb-5 flex-row items-center gap-3">
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/30">
              <CalendarDays
                size={20}
                color="#4f46e5"
              />
            </View>

            <View className="flex-1">
              <Text className="text-xl font-extrabold text-gray-900 dark:text-white">
                Matches
              </Text>

              <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {count ?? allMatches.length}{" "}
                {(count ?? allMatches.length) === 1
                  ? "match"
                  : "matches"}
              </Text>
            </View>
          </View>

          {/* Match summary */}
          <MatchSummary
            live={liveMatches.length}
            upcoming={upcomingMatches.length}
            results={results.length}
          />

          {/* Tabs */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mb-6 mt-6 border-b border-gray-200 dark:border-gray-800"
            contentContainerClassName="min-w-full"
          >
            <View className="flex-row">
              <TabButton
                label="All"
                count={allMatches.length}
                active={activeTab === "all"}
                onPress={() => setActiveTab("all")}
              />

              <TabButton
                label="Upcoming"
                count={upcomingMatches.length}
                active={activeTab === "upcoming"}
                onPress={() => setActiveTab("upcoming")}
              />

              <TabButton
                label="Results"
                count={results.length}
                active={activeTab === "results"}
                onPress={() => setActiveTab("results")}
              />
            </View>
          </ScrollView>

          {/* Matches */}
          {displayedMatches.length === 0 ? (
            <EmptyState tab={activeTab} />
          ) : (
            <View className="gap-3">
              {displayedMatches.map((match: any) => (
                <TeamMatchItem
                  key={match.id ?? match.provider_id}
                  match={match}
                  now={now}
                />
              ))}
            </View>
          )}

          <View className="mt-8">
            <SportsAd />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function TeamMatchItem({
  match,
  now,
}: {
  match: any;
  now?: number;
}) {
  if (isLiveMatch(match)) {
    return (
      <LiveMatchCard
        match={match}
        now={now}
      />
    );
  }

  if (isFinishedMatch(match)) {
    return (
      <ResultMatchCard match={match} />
    );
  }

  return (
    <UpcomingMatchCard match={match} />
  );
}

function MatchSummary({
  live,
  upcoming,
  results,
}: {
  live: number;
  upcoming: number;
  results: number;
}) {
  return (
    <View className="flex-row gap-2">
      <View className="flex-1">
        <SummaryCard
          label="Live"
          value={live}
          live
        />
      </View>

      <View className="flex-1">
        <SummaryCard
          label="Upcoming"
          value={upcoming}
        />
      </View>

      <View className="flex-1">
        <SummaryCard
          label="Results"
          value={results}
        />
      </View>
    </View>
  );
}

function SummaryCard({
  label,
  value,
  live = false,
}: {
  label: string;
  value: number;
  live?: boolean;
}) {
  return (
    <View className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
      <View className="flex-row items-center gap-2">
        {live && (
          <View className="h-2 w-2 rounded-full bg-red-500" />
        )}

        <Text className="text-[10px] font-bold uppercase tracking-wide text-gray-400 dark:text-gray-500">
          {label}
        </Text>
      </View>

      <Text className="mt-1 text-xl font-black text-gray-900 dark:text-white">
        {value}
      </Text>
    </View>
  );
}

function TabButton({
  label,
  count,
  active,
  onPress,
}: {
  label: string;
  count: number;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className="relative flex-row items-center gap-2 px-5 py-3"
    >
      <Text
        className={[
          "text-xs font-bold",
          active
            ? "text-indigo-600 dark:text-indigo-400"
            : "text-gray-500 dark:text-gray-400",
        ].join(" ")}
      >
        {label}
      </Text>

      <View
        className={[
          "rounded-full px-1.5 py-0.5",
          active
            ? "bg-indigo-50 dark:bg-indigo-950/40"
            : "bg-gray-100 dark:bg-gray-800",
        ].join(" ")}
      >
        <Text
          className={[
            "text-[9px] font-bold",
            active
              ? "text-indigo-600 dark:text-indigo-400"
              : "text-gray-400 dark:text-gray-500",
          ].join(" ")}
        >
          {count}
        </Text>
      </View>

      {active && (
        <View className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-indigo-600 dark:bg-indigo-400" />
      )}
    </Pressable>
  );
}

function EmptyState({
  tab,
}: {
  tab: MatchTab;
}) {
  const message =
    tab === "upcoming"
      ? "No upcoming matches found."
      : tab === "results"
        ? "No completed matches found."
        : "No matches found for this team.";

  return (
    <View className="rounded-2xl border border-gray-200 bg-white px-5 py-14 dark:border-gray-800 dark:bg-gray-900">
      <View className="items-center">
        <View className="h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 dark:bg-gray-800">
          <CalendarDays
            size={24}
            color="#9ca3af"
          />
        </View>

        <Text className="mt-4 text-center text-base font-extrabold text-gray-900 dark:text-white">
          No matches
        </Text>

        <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
          {message}
        </Text>
      </View>
    </View>
  );
}

function LoadingState() {
  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-4 pb-28 pt-8"
        showsVerticalScrollIndicator={false}
      >
        <SportsHeader
          title="Matches"
          subtitle="Loading fixtures..."
        />

        <View className="mt-5 gap-5">
          <View className="h-28 rounded-3xl bg-gray-200 dark:bg-gray-800" />

          <View className="flex-row gap-2">
            {Array.from({ length: 3 }).map((_, index) => (
              <View
                key={index}
                className="h-20 flex-1 rounded-2xl bg-gray-200 dark:bg-gray-800"
              />
            ))}
          </View>

          {Array.from({ length: 5 }).map((_, index) => (
            <View
              key={index}
              className="h-28 rounded-2xl bg-gray-200 dark:bg-gray-800"
            />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

function ErrorState({
  onRetry,
}: {
  onRetry: () => void;
}) {
  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-4 pb-28 pt-16"
        showsVerticalScrollIndicator={false}
      >
        <SportsHeader
          title="Matches"
          subtitle="Team fixtures and results"
        />

        <View className="rounded-2xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
          <View className="items-center">
            <CalendarDays
              size={36}
              color="#9ca3af"
            />

            <Text className="mt-4 text-center text-lg font-extrabold text-gray-900 dark:text-white">
              Unable to load matches
            </Text>

            <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
              We couldn't retrieve this team's matches right now.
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
      </ScrollView>
    </View>
  );
}

function NotFoundState() {
  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-4 pb-28 pt-16"
        showsVerticalScrollIndicator={false}
      >
        <SportsHeader
          title="Matches"
          subtitle="Team fixtures"
        />

        <View className="rounded-2xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
          <View className="items-center">
            <CalendarDays
              size={40}
              color="#9ca3af"
            />

            <Text className="mt-4 text-center text-lg font-extrabold text-gray-900 dark:text-white">
              Team not found
            </Text>

            <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
              We couldn't find this team.
            </Text>

            <AppLink
              href="/sports"
              className="mt-5 rounded-xl bg-indigo-600 px-4 py-2.5"
            >
              <Text className="text-xs font-bold text-white">
                Back to sports
              </Text>
            </AppLink>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function getStatus(match: any) {
  const raw =
    match.status?.short ??
    match.status?.type ??
    match.status?.name ??
    match.status;

  return String(raw ?? "")
    .toLowerCase()
    .replace(/[-\s]+/g, "_");
}

function isLiveMatch(match: any) {
  if (match.is_live === true) {
    return true;
  }

  const status = getStatus(match);

  return [
    "live",
    "in_play",
    "inplay",
    "1h",
    "2h",
    "ht",
    "et",
    "aet",
    "pen",
    "extra_time",
    "first_half",
    "second_half",
  ].includes(status);
}

function isFinishedMatch(match: any) {
  if (match.is_finished === true) {
    return true;
  }

  const status = getStatus(match);

  return [
    "finished",
    "full_time",
    "fulltime",
    "ft",
    "completed",
    "after_extra_time",
    "after_penalties",
  ].includes(status);
}