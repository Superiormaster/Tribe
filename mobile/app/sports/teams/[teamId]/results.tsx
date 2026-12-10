import AppLink from "@/components/AppLink";
import { useMemo } from "react";
import {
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
} from "lucide-react-native";

import SportsHeader from "@/components/sports/SportsHeader";
import SportsAd from "@/components/sports/SportsAd";

import TeamHeader from "@/components/sports/TeamHeader";
import ResultMatchCard from "@/components/sports/ResultMatchCard";

import { useTeam } from "@/hooks/sports/useTeam";
import { useTeamMatches } from "@/hooks/sports/useTeamMatches";

export default function TeamResultsPage() {
  const { teamId: routeTeamId } = useLocalSearchParams<{
    teamId: string;
  }>();

  const teamId = String(routeTeamId ?? "");

  const {
    team,
    data: teamData,
    loading,
    error,
    refetch,
  } = useTeam({
    teamId,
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
  });

  const results = useMemo(
    () => matches.filter((match) => match.is_finished),
    [matches],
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

  const handleRefresh = () => {
    void Promise.all([
      Promise.resolve(refetch?.()),
      Promise.resolve(refetchMatches?.()),
    ]);
  };

  if (loading) {
    return <LoadingState />;
  }

  if (error) {
    return (
      <MessageState
        title="Unable to load results"
        message="We couldn't retrieve this team's results."
        onRetry={() => refetch?.()}
      />
    );
  }

  if (!team) {
    return (
      <MessageState
        title="Team not found"
        message="We couldn't find the requested team."
      />
    );
  }

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title={`${team.name ?? "Team"} Results`}
        subtitle="All completed matches and final scores"
      />

      <ScrollView
        className="flex-1"
        contentContainerClassName="px-4 py-5 pb-28"
        showsVerticalScrollIndicator={false}
      >
        {/* Navigation and refresh */}
        <View className="mb-5 flex-row items-center justify-between">
          <AppLink
            href={`/sports/teams/${teamId}/matches`}
            className="flex-row items-center gap-2"
          >
            <ArrowLeft size={16} color="#6B7280" />

            <Text className="text-xs font-bold text-gray-500 dark:text-gray-400">
              Back to matches
            </Text>
          </AppLink>

          <Pressable
            onPress={handleRefresh}
            disabled={loading || matchesLoading}
            className="h-10 flex-row items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-3 dark:border-gray-800 dark:bg-gray-900"
          >
            <RefreshCw
              size={14}
              color="#6B7280"
              className={
                loading || matchesLoading
                  ? "animate-spin"
                  : ""
              }
            />

            <Text className="text-xs font-bold text-gray-500 dark:text-gray-400">
              Refresh
            </Text>
          </Pressable>
        </View>

        {/* Team information */}
        <TeamHeader
          team={team}
          teamId={teamId}
          country={teamCountry}
        />

        <View className="my-6">
          <SportsAd />
        </View>

        {/* Results heading */}
        <View className="mb-5 flex-row items-center gap-3">
          <View className="h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/30">
            <CalendarDays size={20} color="#4F46E5" />
          </View>

          <View className="flex-1">
            <Text className="text-xl font-extrabold text-gray-900 dark:text-white">
              Match results
            </Text>

            <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {results.length} completed{" "}
              {results.length === 1 ? "match" : "matches"}
            </Text>
          </View>
        </View>

        {/* Match results */}
        {results.length === 0 ? (
          <View className="rounded-2xl border border-gray-200 bg-white px-5 py-14 dark:border-gray-800 dark:bg-gray-900">
            <View className="items-center">
              <CalendarDays size={28} color="#9CA3AF" />

              <Text className="mt-3 text-center text-sm font-semibold text-gray-500 dark:text-gray-400">
                No completed matches found.
              </Text>
            </View>
          </View>
        ) : (
          <View className="gap-3">
            {results.map((match: any) => (
              <ResultMatchCard
                key={match.id ?? match.provider_id}
                match={match}
              />
            ))}
          </View>
        )}

        <View className="mt-8">
          <SportsAd />
        </View>
      </ScrollView>
    </View>
  );
}

function MessageState({
  title,
  message,
  onRetry,
}: {
  title: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Team results"
        subtitle="Completed matches"
      />

      <ScrollView
        className="flex-1"
        contentContainerClassName="flex-grow justify-center px-4 py-16 pb-28"
      >
        <View className="rounded-2xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
          <Text className="text-center text-lg font-extrabold text-gray-900 dark:text-white">
            {title}
          </Text>

          <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
            {message}
          </Text>

          {onRetry ? (
            <Pressable
              onPress={onRetry}
              className="mt-5 flex-row items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3"
            >
              <RefreshCw size={14} color="#FFFFFF" />

              <Text className="text-xs font-bold text-white">
                Try again
              </Text>
            </Pressable>
          ) : null}

          <AppLink
            href="/sports"
            className="mt-5 items-center rounded-xl bg-indigo-600 px-4 py-3"
          >
            <Text className="text-xs font-bold text-white">
              Back to sports
            </Text>
          </AppLink>
        </View>
      </ScrollView>
    </View>
  );
}

function LoadingState() {
  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Team results"
        subtitle="Loading completed matches..."
      />

      <ScrollView
        className="flex-1"
        contentContainerClassName="px-4 py-8 pb-28"
      >
        <View className="gap-4">
          <View className="h-32 rounded-3xl bg-gray-200 dark:bg-gray-800" />

          {Array.from({ length: 6 }).map((_, index) => (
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