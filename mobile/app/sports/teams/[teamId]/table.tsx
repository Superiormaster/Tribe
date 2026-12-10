// TeamTablePage.tsx

import React, { useMemo } from "react";
import AppLink from "@/components/AppLink";

import {
  ArrowLeft,
  RefreshCw,
  Trophy,
} from "lucide-react-native";

import {
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { useLocalSearchParams } from "expo-router";

import SportsHeader from "@/components/sports/SportsHeader";
import SportsAd from "@/components/sports/SportsAd";

import TeamHeader from "@/components/sports/TeamHeader";
import TeamLeagueTable from "@/components/sports/TeamLeagueTable";

import { useTeam } from "@/hooks/sports/useTeam";
import { useTeamMatches } from "@/hooks/sports/useTeamMatches";
import { useTeamStandings } from "@/hooks/sports/useTeamStandings";

export default function TeamTablePage() {
  const params = useLocalSearchParams<{
    teamId: string | string[];
  }>();

  const teamIdParam = Array.isArray(params.teamId)
    ? params.teamId[0]
    : params.teamId;

  const teamId = teamIdParam ?? "";

  const {
    team,
    loading: teamLoading,
    error: teamError,
    refetch: refetchTeam,
  } = useTeam({
    teamId,
  });

  const {
    standing: teamStanding,
    competitionName,
    season,
    loading: standingsLoading,
    error: standingsError,
    refetch: refetchStandings,
  } = useTeamStandings({
    teamId,
    enabled: Boolean(team),
  });

  const {
    matches = [],
  } = useTeamMatches({
    teamId,
  });

  const loading =
    teamLoading || standingsLoading;

  const error =
    teamError || standingsError;

  const handleRefresh = () => {
    void refetchTeam();
    void refetchStandings();
  };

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
      name:
        country?.name ??
        matchCountry?.name ??
        null,

      flag_url:
        country?.flag_url ??
        matchCountry?.flag_url ??
        null,
    };
  }, [team, matchCountry]);

  if (loading) {
    return <LoadingState />;
  }

  if (error) {
    return (
      <ErrorState
        onRetry={handleRefresh}
      />
    );
  }

  if (!team) {
    return <NotFoundState />;
  }

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <ScrollView
        className="flex-1"
        contentContainerClassName="pb-10"
        showsVerticalScrollIndicator={false}
      >
        <SportsHeader
          title={`${team.name ?? "Team"} Table`}
          subtitle="League position and standings"
        />

        <View className="mx-auto w-full max-w-7xl px-4 py-5">
          {/* Back + refresh */}
          <View className="mb-5 flex-row items-center justify-between">
            <AppLink
              href={`/sports/teams/${teamId}`}
              className="flex-row items-center gap-2"
            >
              <ArrowLeft
                size={16}
                color="#6b7280"
              />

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
              <RefreshCw
                size={14}
                color={
                  loading
                    ? "#9ca3af"
                    : "#6b7280"
                }
              />

              <Text className="text-xs font-bold text-gray-500 dark:text-gray-400">
                Refresh
              </Text>
            </Pressable>
          </View>

          {/* Team header */}
          <TeamHeader
            team={team}
            teamId={teamId}
            country={teamCountry}
          />

          {/* Advertisement */}
          <View className="my-6">
            <SportsAd />
          </View>

          {/* Page heading */}
          <View className="mb-5">
            <View className="flex-row items-center gap-2">
              <View className="h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/30">
                <Trophy
                  size={20}
                  color="#4f46e5"
                />
              </View>

              <View className="flex-1">
                <Text className="text-xl font-extrabold text-gray-900 dark:text-white">
                  League Table
                </Text>

                <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {competitionName ?? "Current standings"}
                  {season ? ` · Season ${season}` : ""}
                </Text>
              </View>
            </View>
          </View>

          {/* Team position summary */}
          {standingsLoading ? (
            <View className="mt-6 h-32 rounded-2xl bg-gray-200 dark:bg-gray-800" />
          ) : standingsError ? (
            <View className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/30">
              <Text className="text-sm text-red-700 dark:text-red-400">
                {String(standingsError)}
              </Text>

              <Pressable
                onPress={() => void refetchStandings()}
                className="mt-3 self-start rounded-lg bg-red-600 px-4 py-2"
              >
                <Text className="text-sm font-medium text-white">
                  Try again
                </Text>
              </Pressable>
            </View>
          ) : teamStanding ? (
            <View className="mt-6">
              <TeamPositionCard
                standing={teamStanding}
              />
            </View>
          ) : (
            <View className="mt-6 rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
              <Text className="text-center font-semibold text-gray-900 dark:text-white">
                Standing unavailable
              </Text>

              <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
                This team does not currently have a standing in an active competition.
              </Text>
            </View>
          )}

          {/* Team-specific league table */}
          <View className="mt-6">
            <TeamLeagueTable
              standing={teamStanding}
              loading={standingsLoading}
            />
          </View>

          {/* Bottom advertisement */}
          <View className="mt-8">
            <SportsAd />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function TeamPositionCard({
  standing,
}: {
  standing: any;
}) {
  const position =
    standing.position ??
    standing.rank ??
    standing.place ??
    "-";

  const played =
    standing.played ??
    standing.matches_played ??
    standing.games_played ??
    0;

  const points =
    standing.points ??
    standing.pts ??
    0;

  const wins =
    standing.wins ??
    standing.won ??
    0;

  const draws =
    standing.draws ??
    standing.draw ??
    0;

  const losses =
    standing.losses ??
    standing.lost ??
    0;

  const goalDifference =
    standing.goal_difference ??
    standing.goalDifference ??
    standing.gd ??
    0;

  return (
    <View className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4 dark:border-indigo-950/50 dark:bg-indigo-950/20">
      <View className="mb-4 flex-row items-center justify-between">
        <View>
          <Text className="text-[10px] font-bold uppercase tracking-wide text-indigo-600 dark:text-indigo-400">
            Current Position
          </Text>

          <View className="mt-1 flex-row items-baseline gap-2">
            <Text className="text-3xl font-black text-gray-900 dark:text-white">
              {position}
            </Text>

            <Text className="text-xs font-semibold text-gray-500 dark:text-gray-400">
              place
            </Text>
          </View>
        </View>

        <View className="h-12 w-12 items-center justify-center rounded-xl bg-white shadow-sm dark:bg-gray-900">
          <Trophy
            size={20}
            color="#4f46e5"
          />
        </View>
      </View>

      <View className="flex-row flex-wrap gap-2">
        <View className="w-[31%]">
          <MiniStat
            label="Played"
            value={played}
          />
        </View>

        <View className="w-[31%]">
          <MiniStat
            label="Points"
            value={points}
          />
        </View>

        <View className="w-[31%]">
          <MiniStat
            label="Wins"
            value={wins}
          />
        </View>

        <View className="w-[31%]">
          <MiniStat
            label="Draws"
            value={draws}
          />
        </View>

        <View className="w-[31%]">
          <MiniStat
            label="Losses"
            value={losses}
          />
        </View>

        <View className="w-[31%]">
          <MiniStat
            label="GD"
            value={formatGoalDifference(
              goalDifference
            )}
          />
        </View>
      </View>
    </View>
  );
}

function MiniStat({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <View className="rounded-xl bg-white/80 p-3 dark:bg-gray-900/70">
      <Text className="text-[9px] font-bold uppercase tracking-wide text-gray-400 dark:text-gray-500">
        {label}
      </Text>

      <Text className="mt-1 text-sm font-extrabold text-gray-900 dark:text-white">
        {value}
      </Text>
    </View>
  );
}

function formatGoalDifference(
  value: string | number
) {
  const number = Number(value);

  if (Number.isNaN(number)) {
    return value;
  }

  if (number > 0) {
    return `+${number}`;
  }

  return number;
}

function LoadingState() {
  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <ScrollView
        className="flex-1"
        contentContainerClassName="pb-10"
        showsVerticalScrollIndicator={false}
      >
        <SportsHeader
          title="League Table"
          subtitle="Loading standings..."
        />

        <View className="mx-auto w-full max-w-7xl gap-5 px-4 py-8">
          {/* Team header skeleton */}
          <View className="rounded-3xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
            <View className="flex-row items-center gap-4">
              <View className="h-16 w-16 rounded-2xl bg-gray-200 dark:bg-gray-800" />

              <View className="flex-1 gap-3">
                <View className="h-4 w-48 rounded bg-gray-200 dark:bg-gray-800" />

                <View className="h-3 w-28 rounded bg-gray-100 dark:bg-gray-800" />
              </View>
            </View>
          </View>

          {/* Position skeleton */}
          <View className="h-32 rounded-2xl bg-gray-200 dark:bg-gray-800" />

          {/* League table skeleton */}
          <View className="h-96 rounded-2xl bg-gray-200 dark:bg-gray-800" />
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
        contentContainerClassName="pb-10"
        showsVerticalScrollIndicator={false}
      >
        <SportsHeader
          title="League Table"
          subtitle="Standings"
        />

        <View className="px-4 py-16">
          <View className="rounded-2xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
            <View className="items-center">
              <Trophy
                size={36}
                color="#9ca3af"
              />

              <Text className="mt-4 text-center text-lg font-extrabold text-gray-900 dark:text-white">
                Unable to load standings
              </Text>

              <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
                We couldn't retrieve the league table right now.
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
        contentContainerClassName="pb-10"
        showsVerticalScrollIndicator={false}
      >
        <SportsHeader
          title="League Table"
          subtitle="Team standings"
        />

        <View className="px-4 py-16">
          <View className="rounded-2xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
            <View className="items-center">
              <Trophy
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
        </View>
      </ScrollView>
    </View>
  );
}