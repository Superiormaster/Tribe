import AppLink from "@/components/AppLink";
import { useCallback } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ChevronRight,
  RefreshCw,
  Shield,
  Trophy,
  Users,
} from "lucide-react-native";
import { useLocalSearchParams } from "expo-router";

import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import SportsHeader from "@/components/sports/SportsHeader";
import SportsAd from "@/components/sports/SportsAd";

import CompetitionHeader from "@/components/sports/CompetitionHeader";

import { useCompetition } from "@/hooks/sports/useCompetition";
import { useCompetitionTeams } from "@/hooks/sports/useCompetitionTeams";

import type { CompetitionTeam } from "@/hooks/sports/useCompetitionTeams";

export default function CompetitionTeamsPage() {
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
    data: teamsData,
    loading: teamsLoading,
    error: teamsError,
    refetch: refetchTeams,
  } = useCompetitionTeams({
    competitionId,
  });

  const teams = teamsData?.results ?? [];
  const seasonNumber = teamsData?.season;

  const loading = competitionLoading || teamsLoading;

  const handleRefresh = useCallback(() => {
    refetchCompetition?.();
    refetchTeams?.();
  }, [refetchCompetition, refetchTeams]);

  if (competitionLoading) {
    return <CompetitionTeamsLoading />;
  }

  if (competitionError) {
    return <CompetitionTeamsError onRetry={handleRefresh} />;
  }

  if (!competition) {
    return <CompetitionTeamsNotFound />;
  }

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title={competition.name ?? "Competition"}
        subtitle="Competition teams"
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="px-4 pt-5 pb-28"
      >
        {/* Back navigation and refresh */}
        <View className="mb-5 flex-row items-center justify-between gap-3">
          <AppLink
            href={`/sports/competitions/${competitionId}`}
            className="flex-row items-center gap-2"
          >
            <ArrowLeft size={16} color="#6B7280" />
            <Text className="text-xs font-bold text-gray-500 dark:text-gray-400">
              Competition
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

        {/* Competition information */}
        <CompetitionHeader
          competition={competition}
          season={seasonNumber}
          showBackButton={false}
        />

        {/* Advertisement */}
        <View className="my-6">
          <SportsAd />
        </View>

        {/* Teams heading */}
        <View className="mb-6 rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <View className="gap-5">
            <View>
              <View className="mb-3 h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-950/30">
                <Users size={21} color="#4F46E5" />
              </View>

              <Text className="text-xl font-black text-gray-900 dark:text-white">
                Competition Teams
              </Text>

              <Text className="mt-1 text-sm leading-5 text-gray-500 dark:text-gray-400">
                Explore the teams competing in this competition, and open a
                team profile to view its matches and details.
              </Text>
            </View>

            <View>
              <Text className="text-2xl font-black text-gray-900 dark:text-white">
                {teamsData?.count ?? teams.length}
              </Text>

              <Text className="text-xs font-semibold text-gray-400">
                Teams in competition
              </Text>
            </View>
          </View>
        </View>

        {/* Teams advertisement */}
        <View className="mb-6">
          <SportsAd />
        </View>

        {/* Teams error */}
        {!teamsLoading && teamsError && (
          <TeamsError
            error={teamsError}
            onRetry={handleRefresh}
          />
        )}

        {/* Teams loading */}
        {teamsLoading && <TeamsLoading />}

        {/* Empty state */}
        {!teamsLoading && !teamsError && teams.length === 0 && (
          <TeamsEmpty />
        )}

        {/* Teams grid */}
        {!teamsLoading && !teamsError && teams.length > 0 && (
          <View className="gap-4">
            {teams.map((team) => (
              <CompetitionTeamCard
                key={team.id}
                team={team}
              />
            ))}
          </View>
        )}

        {/* Bottom advertisement */}
        <View className="mt-8">
          <SportsAd />
        </View>
      </ScrollView>
    </View>
  );
}

/* =========================================
   TEAM CARD
========================================= */

function CompetitionTeamCard({
  team,
}: {
  team: CompetitionTeam;
}) {
  const logo = team.logo_url;

  const name =
    team.name ??
    team.short_name ??
    "Team";

  return (
    <AppLink
      href={`/sports/teams/${team.provider_id}`}
      className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900"
    >
      <View className="flex-row items-center gap-4">
        {/* Team logo */}
        <View className="h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gray-50 dark:bg-gray-800">
          {logo ? (
            <Image
              source={{ uri: logo }}
              accessibilityLabel={name}
              resizeMode="contain"
              className="h-10 w-10"
            />
          ) : (
            <Shield size={25} color="#9CA3AF" />
          )}
        </View>

        {/* Team information */}
        <View className="min-w-0 flex-1">
          <Text
            numberOfLines={1}
            className="text-sm font-black text-gray-900 dark:text-white"
          >
            {name}
          </Text>

          {team.short_name && team.short_name !== name && (
            <Text
              numberOfLines={1}
              className="mt-1 text-xs font-semibold text-gray-500 dark:text-gray-400"
            >
              {team.short_name}
            </Text>
          )}
        </View>

        <ChevronRight size={17} color="#9CA3AF" />
      </View>

      {/* Card footer */}
      <View className="mt-5 flex-row items-center justify-between border-t border-gray-100 pt-4 dark:border-gray-800">
        <View className="flex-row items-center gap-1.5">
          <Trophy size={12} color="#9CA3AF" />

          <Text className="text-[10px] font-black uppercase tracking-wide text-gray-400">
            Competition team
          </Text>
        </View>

        <Text className="text-[10px] font-black text-indigo-600 dark:text-indigo-400">
          View team
        </Text>
      </View>
    </AppLink>
  );
}

/* =========================================
   TEAMS LOADING
========================================= */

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

/* =========================================
   TEAMS ERROR
========================================= */

function TeamsError({
  error,
  onRetry,
}: {
  error: string;
  onRetry: () => void;
}) {
  return (
    <View className="items-center rounded-2xl border border-gray-200 bg-white px-6 py-14 dark:border-gray-800 dark:bg-gray-900">
      <AlertCircle size={36} color="#9CA3AF" />

      <Text className="mt-4 text-center text-lg font-black text-gray-900 dark:text-white">
        Unable to load competition teams
      </Text>

      <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
        {error}
      </Text>

      <Pressable
        onPress={onRetry}
        className="mt-5 flex-row items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5"
      >
        <RefreshCw size={14} color="#FFFFFF" />

        <Text className="text-xs font-bold text-white">
          Try again
        </Text>
      </Pressable>
    </View>
  );
}

/* =========================================
   TEAMS EMPTY
========================================= */

function TeamsEmpty() {
  return (
    <View className="items-center rounded-2xl border border-gray-200 bg-white px-6 py-14 dark:border-gray-800 dark:bg-gray-900">
      <Users size={36} color="#9CA3AF" />

      <Text className="mt-4 text-center text-lg font-black text-gray-900 dark:text-white">
        No teams available
      </Text>

      <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
        There are no teams available for this competition and season yet.
      </Text>
    </View>
  );
}

/* =========================================
   PAGE LOADING
========================================= */

function CompetitionTeamsLoading() {
  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Competition"
        subtitle="Loading competition teams..."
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
   PAGE ERROR
========================================= */

function CompetitionTeamsError({
  onRetry,
}: {
  onRetry: () => void;
}) {
  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Competition"
        subtitle="Competition teams"
      />

      <ScrollView
        contentContainerClassName="flex-grow justify-center px-4 py-16 pb-28"
      >
        <View className="rounded-2xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
          <View className="items-center">
            <AlertCircle size={32} color="#9CA3AF" />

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
        </View>
      </ScrollView>
    </View>
  );
}

/* =========================================
   NOT FOUND
========================================= */

function CompetitionTeamsNotFound() {
  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Competition"
        subtitle="Competition teams"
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