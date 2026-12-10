import AppLink from "@/components/AppLink";
import { useMemo } from "react";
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
  BarChart3,
  CalendarDays,
  Shield,
  Target,
  Trophy,
  TrendingUp,
  RefreshCw,
} from "lucide-react-native";

import SportsHeader from "@/components/sports/SportsHeader";
import SportsAd from "@/components/sports/SportsAd";
import TeamHeader from "@/components/sports/TeamHeader";

import { useTeam } from "@/hooks/sports/useTeam";
import { useTeamMatches } from "@/hooks/sports/useTeamMatches";
import { useTeamStatistics } from "@/hooks/sports/useTeamStatistics";

export default function TeamStatsPage() {
  const { teamId: routeTeamId } = useLocalSearchParams<{
    teamId: string;
  }>();

  const teamId = String(routeTeamId ?? "");

  const {
    team,
    loading: teamLoading,
    error: teamError,
    refetch: refetchTeam,
  } = useTeam({
    teamId,
  });

  const {
    statistics: stats,
    recentMatches = [],
    loading: statisticsLoading,
    error: statisticsError,
    refetch: refetchStatistics,
  } = useTeamStatistics({
    teamId,
  });

  const { matches = [] } = useTeamMatches({
    teamId,
  });

  const standing = team?.team_standing ?? null;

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

  /*
   * The API returns recent matches newest-first.
   * Reverse the list so the form is displayed oldest-to-newest.
   */
  const chronologicalRecentMatches = useMemo(
    () => [...recentMatches].reverse(),
    [recentMatches],
  );

  const form = useMemo(() => {
    return chronologicalRecentMatches.map((match: any) => {
      const home = match.home_team ?? match.homeTeam ?? {};
      const away = match.away_team ?? match.awayTeam ?? {};

      const currentId = String(
        team?.id ?? team?.provider_id ?? teamId ?? "",
      );

      const homeId = String(
        home.id ??
          home.provider_id ??
          match.home_team_id ??
          "",
      );

      const awayId = String(
        away.id ??
          away.provider_id ??
          match.away_team_id ??
          "",
      );

      const isHome = homeId === currentId;

      const homeScore = Number(
        match.home_score ??
          match.homeScore ??
          match.score?.home ??
          0,
      );

      const awayScore = Number(
        match.away_score ??
          match.awayScore ??
          match.score?.away ??
          0,
      );

      if (homeScore === awayScore) {
        return "D";
      }

      const teamWon = isHome
        ? homeScore > awayScore
        : awayScore > homeScore;

      return teamWon ? "W" : "L";
    });
  }, [chronologicalRecentMatches, team, teamId]);

  const handleRefresh = () => {
    void Promise.all([
      Promise.resolve(refetchTeam?.()),
      Promise.resolve(refetchStatistics?.()),
    ]);
  };

  if (teamLoading) {
    return <LoadingState />;
  }

  if (teamError) {
    return (
      <MessageState
        title="Unable to load team"
        message="We couldn't retrieve this team's information."
        onRetry={() => refetchTeam?.()}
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

  const played = getNumber(
    stats,
    ["played", "matches_played", "matchesPlayed"],
    standing?.played,
  );

  const wins = getNumber(
    stats,
    ["wins", "won"],
    standing?.wins,
  );

  const draws = getNumber(
    stats,
    ["draws", "draw"],
    standing?.draws,
  );

  const losses = getNumber(
    stats,
    ["losses", "lost"],
    standing?.losses,
  );

  const goalsFor = getNumber(
    stats,
    ["goals_for", "goals_scored", "goalsFor"],
    standing?.goals_for,
  );

  const goalsAgainst = getNumber(
    stats,
    ["goals_against", "goals_conceded", "goalsAgainst"],
    standing?.goals_against,
  );

  const goalDifference = getNumber(
    stats,
    ["goal_difference", "goalDifference"],
    standing?.goal_difference,
  );

  const points = getNumber(
    stats,
    ["points"],
    standing?.points,
  );

  const cleanSheets = getNumber(stats, [
    "clean_sheets",
    "cleanSheets",
  ]);

  const failedToScore = getNumber(stats, [
    "failed_to_score",
    "failedToScore",
  ]);

  const winRate =
    played !== null && played > 0 && wins !== null
      ? Math.round((wins / played) * 100)
      : null;

  const hasStats = [
    played,
    wins,
    draws,
    losses,
    goalsFor,
    goalsAgainst,
    points,
  ].some((value) => value !== null);

  const averagePossession = getDecimalStat(
    stats?.average_possession,
    1,
  );

  const expectedGoals = getDecimalStat(
    stats?.expected_goals,
    2,
  );

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title={`${team.name ?? "Team"} Statistics`}
        subtitle="Performance, results and season statistics"
      />

      <ScrollView
        className="flex-1"
        contentContainerClassName="px-4 py-5 pb-28"
        showsVerticalScrollIndicator={false}
      >
        <View className="mb-5 flex-row items-center justify-between">
          <AppLink
            href={`/sports/teams/${teamId}`}
            className="flex-row items-center gap-2"
          >
            <ArrowLeft size={16} color="#6B7280" />
            <Text className="text-xs font-bold text-gray-500 dark:text-gray-400">
              Back to team
            </Text>
          </AppLink>

          <Pressable
            onPress={handleRefresh}
            disabled={teamLoading || statisticsLoading}
            className="h-10 flex-row items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-3 dark:border-gray-800 dark:bg-gray-900"
          >
            <RefreshCw
              size={14}
              color="#6B7280"
              className={
                teamLoading || statisticsLoading
                  ? "animate-spin"
                  : ""
              }
            />

            <Text className="text-xs font-bold text-gray-500 dark:text-gray-400">
              Refresh
            </Text>
          </Pressable>
        </View>

        <TeamHeader
          team={team}
          teamId={teamId}
          country={teamCountry}
        />

        <View className="my-6">
          <SportsAd />
        </View>

        {/* Page heading */}
        <View className="mb-6 flex-row items-center gap-3">
          <View className="h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/30">
            <BarChart3 size={21} color="#4F46E5" />
          </View>

          <View className="flex-1">
            <Text className="text-xl font-extrabold text-gray-900 dark:text-white">
              Team statistics
            </Text>

            <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Season performance and team records
            </Text>
          </View>
        </View>

        {statisticsError ? (
          <View className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/30">
            <Text className="text-sm text-red-700 dark:text-red-300">
              Statistics could not be loaded. You can try refreshing
              the page.
            </Text>
          </View>
        ) : null}

        {statisticsLoading && !stats ? (
          <StatisticsLoadingState />
        ) : !hasStats ? (
          <View className="rounded-2xl border border-gray-200 bg-white px-5 py-12 dark:border-gray-800 dark:bg-gray-900">
            <View className="items-center">
              <BarChart3 size={36} color="#9CA3AF" />

              <Text className="mt-4 text-base font-extrabold text-gray-900 dark:text-white">
                Statistics unavailable
              </Text>

              <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
                Team statistics will appear here when the statistics
                data is available.
              </Text>
            </View>
          </View>
        ) : (
          <>
            {/* Main statistics */}
            <View className="flex-row flex-wrap gap-3">
              <StatCard
                label="Matches played"
                value={played}
                icon={CalendarDays}
              />

              <StatCard
                label="Wins"
                value={wins}
                icon={Trophy}
                accent="green"
              />

              <StatCard
                label="Draws"
                value={draws}
                icon={BarChart3}
              />

              <StatCard
                label="Losses"
                value={losses}
                icon={TrendingUp}
                accent="red"
              />
            </View>

            {/* Goals */}
            <View className="mt-6">
              <SectionTitle title="Goals and defence" />

              <View className="flex-row flex-wrap gap-3">
                <StatCard
                  label="Goals scored"
                  value={goalsFor}
                  icon={Target}
                  accent="green"
                />

                <StatCard
                  label="Goals conceded"
                  value={goalsAgainst}
                  icon={Shield}
                  accent="red"
                />

                <StatCard
                  label="Goal difference"
                  value={goalDifference}
                  icon={TrendingUp}
                />

                <StatCard
                  label="Clean sheets"
                  value={cleanSheets}
                  icon={Shield}
                />
              </View>
            </View>

            {/* Competition standing */}
            <View className="mt-6">
              <SectionTitle title="Competition performance" />

              <View className="gap-3">
                <View className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
                  <Text className="text-xs font-bold text-gray-400">
                    LEAGUE POSITION
                  </Text>

                  <Text className="mt-2 text-3xl font-black text-gray-900 dark:text-white">
                    {standing?.rank ? `#${standing.rank}` : "—"}
                  </Text>

                  <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Current competition position
                  </Text>
                </View>

                <View className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
                  <Text className="text-xs font-bold text-gray-400">
                    TOTAL POINTS
                  </Text>

                  <Text className="mt-2 text-3xl font-black text-gray-900 dark:text-white">
                    {points ?? "—"}
                  </Text>

                  <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Points accumulated
                  </Text>
                </View>
              </View>
            </View>

            {/* Win rate */}
            <View className="mt-6">
              <SectionTitle title="Performance overview" />

              <View className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
                <View className="flex-row items-center justify-between">
                  <View>
                    <Text className="text-xs font-bold text-gray-400">
                      WIN RATE
                    </Text>

                    <Text className="mt-1 text-2xl font-black text-gray-900 dark:text-white">
                      {winRate !== null ? `${winRate}%` : "—"}
                    </Text>
                  </View>

                  <Trophy size={28} color="#6366F1" />
                </View>

                <View className="mt-4 h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                  <View
                    className="h-full rounded-full bg-indigo-600"
                    style={{
                      width: `${winRate ?? 0}%`,
                    }}
                  />
                </View>

                <View className="mt-3 flex-row justify-between">
                  <Text className="text-[10px] font-semibold text-gray-400">
                    0%
                  </Text>

                  <Text className="text-[10px] font-semibold text-gray-400">
                    100%
                  </Text>
                </View>
              </View>
            </View>

            {/* Additional statistics */}
            <View className="mt-6">
              <SectionTitle title="Additional records" />

              <View className="flex-row flex-wrap gap-3">
                <StatCard
                  label="Failed to score"
                  value={failedToScore}
                  icon={Target}
                />

                <StatCard
                  label="Average possession"
                  value={averagePossession}
                  icon={BarChart3}
                />

                <StatCard
                  label="Expected goals"
                  value={expectedGoals}
                  icon={Target}
                />
              </View>
            </View>
          </>
        )}

        {/* Recent form */}
        <View className="mt-6">
          <SectionTitle title="Recent form" />

          <View className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
            {form.length > 0 ? (
              <View className="flex-row flex-wrap gap-2">
                {form.map((result, index) => (
                  <View
                    key={`${result}-${index}`}
                    className={`h-10 w-10 items-center justify-center rounded-xl ${
                      result === "W"
                        ? "bg-green-600"
                        : result === "D"
                          ? "bg-gray-500"
                          : "bg-red-600"
                    }`}
                  >
                    <Text className="text-sm font-black text-white">
                      {result}
                    </Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text className="text-sm text-gray-500 dark:text-gray-400">
                Recent form is not available.
              </Text>
            )}
          </View>
        </View>

        <View className="mt-8">
          <SportsAd />
        </View>
      </ScrollView>
    </View>
  );
}

function getNumber(
  source: any,
  keys: string[],
  fallback?: any,
): number | null {
  for (const key of keys) {
    if (
      source?.[key] !== undefined &&
      source?.[key] !== null
    ) {
      const value = Number(source[key]);

      return Number.isFinite(value) ? value : null;
    }
  }

  if (fallback !== undefined && fallback !== null) {
    const value = Number(fallback);

    return Number.isFinite(value) ? value : null;
  }

  return null;
}

function getDecimalStat(
  value: unknown,
  decimalPlaces: number,
): number | null {
  if (value === undefined || value === null) {
    return null;
  }

  const numericValue = Number(value);

  if (!Number.isFinite(numericValue)) {
    return null;
  }

  return Number(numericValue.toFixed(decimalPlaces));
}

function StatCard({
  label,
  value,
  icon: Icon,
  accent = "default",
}: {
  label: string;
  value: number | null;
  icon: any;
  accent?: "default" | "green" | "red";
}) {
  const iconColor =
    accent === "green"
      ? "#16A34A"
      : accent === "red"
        ? "#DC2626"
        : "#4F46E5";

  const iconBackground =
    accent === "green"
      ? "bg-green-50 dark:bg-green-950/30"
      : accent === "red"
        ? "bg-red-50 dark:bg-red-950/30"
        : "bg-indigo-50 dark:bg-indigo-950/30";

  return (
    <View className="w-[48%] flex-grow rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
      <View className="flex-row items-center justify-between gap-2">
        <Text
          numberOfLines={2}
          className="flex-1 text-[10px] font-bold uppercase tracking-wide text-gray-400"
        >
          {label}
        </Text>

        <View
          className={`h-8 w-8 items-center justify-center rounded-lg ${iconBackground}`}
        >
          <Icon size={16} color={iconColor} />
        </View>
      </View>

      <Text className="mt-3 text-2xl font-black text-gray-900 dark:text-white">
        {value ?? "—"}
      </Text>
    </View>
  );
}

function SectionTitle({
  title,
}: {
  title: string;
}) {
  return (
    <Text className="mb-4 text-base font-extrabold text-gray-900 dark:text-white">
      {title}
    </Text>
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
        title="Team statistics"
        subtitle="Team performance"
      />

      <ScrollView
        className="flex-1"
        contentContainerClassName="flex-grow justify-center px-4 py-16 pb-28"
      >
        <View className="rounded-2xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
          <View className="items-center">
            <BarChart3 size={36} color="#9CA3AF" />

            <Text className="mt-4 text-center text-lg font-extrabold text-gray-900 dark:text-white">
              {title}
            </Text>

            <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
              {message}
            </Text>

            {onRetry ? (
              <Pressable
                onPress={onRetry}
                className="mt-5 flex-row items-center gap-2 rounded-xl bg-indigo-600 px-4 py-3"
              >
                <RefreshCw size={14} color="#FFFFFF" />

                <Text className="text-xs font-bold text-white">
                  Try again
                </Text>
              </Pressable>
            ) : null}

            <AppLink
              href="/sports"
              className="mt-5 rounded-xl bg-indigo-600 px-4 py-3"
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

function LoadingState() {
  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Team statistics"
        subtitle="Loading statistics..."
      />

      <ScrollView
        className="flex-1"
        contentContainerClassName="px-4 py-8 pb-28"
      >
        <View className="gap-5">
          <View className="h-32 rounded-3xl bg-gray-200 dark:bg-gray-800" />

          <View className="flex-row flex-wrap gap-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <View
                key={index}
                className="h-28 w-[48%] flex-grow rounded-2xl bg-gray-200 dark:bg-gray-800"
              />
            ))}
          </View>

          <View className="h-48 rounded-2xl bg-gray-200 dark:bg-gray-800" />
        </View>
      </ScrollView>
    </View>
  );
}

function StatisticsLoadingState() {
  return (
    <View className="gap-5">
      <View className="flex-row flex-wrap gap-3">
        {Array.from({ length: 4 }).map((_, index) => (
          <View
            key={index}
            className="h-28 w-[48%] flex-grow rounded-2xl bg-gray-200 dark:bg-gray-800"
          />
        ))}
      </View>

      <View className="h-48 rounded-2xl bg-gray-200 dark:bg-gray-800" />
    </View>
  );
}