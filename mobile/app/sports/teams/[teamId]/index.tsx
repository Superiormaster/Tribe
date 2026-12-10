// TeamPage.tsx

import React, { useMemo } from "react";
import AppLink from "@/components/AppLink";

import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  ChevronRight,
  RefreshCw,
  Trophy,
  Users,
} from "lucide-react-native";

import {
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { useLocalSearchParams } from "expo-router";

import SportsHeader from "@/components/sports/SportsHeader";
import SportsAd from "@/components/sports/SportsAd";

import TeamHeader from "@/components/sports/TeamHeader";
import TeamForm from "@/components/sports/TeamForm";
import TeamMatches from "@/components/sports/TeamMatches";
import LeagueTable from "@/components/sports/LeagueTable";

import type {
  TeamForm as TeamFormEntry,
} from "@/utils/sports/types/sports";

import { useTeam } from "@/hooks/sports/useTeam";
import { useTeamMatches } from "@/hooks/sports/useTeamMatches";
import { useStandings } from "@/hooks/sports/useStandings";

export default function TeamPage() {
  const params = useLocalSearchParams<{
    teamId: string | string[];
  }>();

  const teamIdParam = Array.isArray(params.teamId)
    ? params.teamId[0]
    : params.teamId;

  const teamId = teamIdParam ?? "";

  const {
    team,
    data: teamData,
    loading: teamLoading,
    error: teamError,
    refetch: refetchTeam,
  } = useTeam({
    teamId,
  });

  const {
    matches = [],
    loading: matchesLoading,
    error: matchesError,
    refetch: refetchMatches,
  } = useTeamMatches({
    teamId,
    page: 1,
    pageSize: 20,
  });

  const competitionId = teamData?.competition?.id;

  const {
    standings,
    loading: standingsLoading,
    error: standingsError,
    refetch: refetchStandings,
  } = useStandings({
    competitionId: competitionId
      ? String(competitionId)
      : undefined,
    enabled: Boolean(competitionId),
  });

  const liveMatches = useMemo(
    () => matches.filter((match) => match.is_live),
    [matches]
  );

  const recentMatches = useMemo(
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

  const teamForm = useMemo<TeamFormEntry[]>(() => {
    if (!team) return [];

    const currentTeamIds = new Set(
      [team.id, team.provider_id]
        .filter(
          (id): id is number =>
            id !== undefined && id !== null
        )
        .map(String)
    );

    return recentMatches
      .map((match): TeamFormEntry | null => {
        const homeTeam = match.home_team ?? {};
        const awayTeam = match.away_team ?? {};

        const homeIds = [
          homeTeam.id,
          homeTeam.provider_id,
        ]
          .filter(
            (id): id is number =>
              id !== undefined && id !== null
          )
          .map(String);

        const awayIds = [
          awayTeam.id,
          awayTeam.provider_id,
        ]
          .filter(
            (id): id is number =>
              id !== undefined && id !== null
          )
          .map(String);

        const isHome = homeIds.some((id) =>
          currentTeamIds.has(id)
        );

        const isAway = awayIds.some((id) =>
          currentTeamIds.has(id)
        );

        if (!isHome && !isAway) {
          return null;
        }

        const opponent = isHome
          ? awayTeam
          : homeTeam;

        // A form entry requires a valid opponent name.
        if (
          typeof opponent.name !== "string" ||
          !opponent.name.trim()
        ) {
          return null;
        }

        const homeScore = match.home_score ?? 0;
        const awayScore = match.away_score ?? 0;

        let result: "W" | "D" | "L";

        if (homeScore === awayScore) {
          result = "D";
        } else if (
          (isHome && homeScore > awayScore) ||
          (isAway && awayScore > homeScore)
        ) {
          result = "W";
        } else {
          result = "L";
        }

        return {
          matchId: String(
            match.id ?? match.provider_id
          ),

          opponent: {
            id: opponent.id,
            provider_id: opponent.provider_id,
            name: opponent.name,
            logo_url: opponent.logo_url ?? null,
          },

          isHome,
          result,

          score: {
            home: homeScore,
            away: awayScore,
          },

          date: match.kickoff_at,
        };
      })
      .filter(
        (entry): entry is TeamFormEntry =>
          entry !== null
      )
      .sort(
        (a, b) =>
          new Date(a.date).getTime() -
          new Date(b.date).getTime()
      );
  }, [team, recentMatches]);

  const recentForm = teamForm.slice(-5);

  const loading =
    teamLoading ||
    matchesLoading ||
    standingsLoading;

  const error =
    teamError ||
    matchesError ||
    standingsError;

  const handleRefresh = () => {
    refetchTeam?.();
    refetchMatches?.();
    refetchStandings?.();
  };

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
        showsVerticalScrollIndicator={false}
        contentContainerClassName="pb-8"
      >
        <SportsHeader
          title={team.name ?? "Team"}
          subtitle="Team profile, fixtures, results and standings"
        />

        <View className="mx-auto w-full max-w-7xl px-4 py-5">
          {/* Top navigation */}
          <View className="mb-5 flex-row items-center justify-between">
            <AppLink
              href="/sports/teams"
              className="flex-row items-center gap-2"
            >
              <ArrowLeft
                size={16}
                color="#6b7280"
              />

              <Text className="text-xs font-bold text-gray-500 dark:text-gray-400">
                All teams
              </Text>
            </AppLink>

            <Pressable
              onPress={handleRefresh}
              disabled={loading}
              className="h-9 flex-row items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 dark:border-gray-800 dark:bg-gray-900"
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
            showBackButton={false}
            teamId={teamId}
            country={teamCountry}
          />

          {/* Quick navigation */}
          <TeamNavigation teamId={teamId} />

          {/* Ad */}
          <View className="my-6">
            <SportsAd />
          </View>

          {/* Live matches */}
          {liveMatches.length > 0 && (
            <View className="mb-8">
              <SectionHeading
                title="Live now"
                href={`/sports/teams/${teamId}/matches`}
                live
              />

              <View className="gap-3">
                {liveMatches.map((match: any) => (
                  <LiveMatchPreview
                    key={match.id}
                    match={match}
                  />
                ))}
              </View>
            </View>
          )}

          {/* Upcoming matches */}
          <View>
            <SectionHeading
              title="Upcoming matches"
              href={`/sports/teams/${teamId}/matches`}
            />

            {upcomingMatches.length > 0 ? (
              <TeamMatches
                matches={upcomingMatches}
              />
            ) : (
              <EmptyBox text="No upcoming matches." />
            )}
          </View>

          {/* Recent form */}
          <View className="mt-8">
            <SectionHeading
              title="Recent form"
              href={`/sports/teams/${teamId}/matches`}
            />

            <View className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
              <TeamForm
                form={recentForm}
                teamId={String(
                  team.provider_id ?? team.id
                )}
                compact
                limit={5}
              />
            </View>
          </View>

          {/* Recent results */}
          <View className="mt-8">
            <SectionHeading
              title="Recent results"
              href={`/sports/teams/${teamId}/matches`}
            />

            {recentMatches.length > 0 ? (
              <TeamMatches
                matches={recentMatches}
              />
            ) : (
              <EmptyBox text="No recent results." />
            )}
          </View>

          {/* League table */}
          <View className="mt-8">
            <SectionHeading
              title="League table"
              href={`/sports/teams/${teamId}/table`}
            />

            {competitionId ? (
              <LeagueTable
                standings={standings ?? []}
                loading={standingsLoading}
                showViewAll
                viewAllHref={`/sports/teams/${teamId}/table`}
              />
            ) : (
              <EmptyBox text="League standings are not available." />
            )}
          </View>

          {/* Team links */}
          <TeamResources teamId={teamId} />

          {/* Bottom ad */}
          <View className="mt-8">
            <SportsAd />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function TeamNavigation({
  teamId,
}: {
  teamId: string;
}) {
  const links = [
    {
      label: "Overview",
      href: `/sports/teams/${teamId}`,
      icon: Trophy,
    },
    {
      label: "Matches",
      href: `/sports/teams/${teamId}/matches`,
      icon: CalendarDays,
    },
  ];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      className="mt-5"
      contentContainerClassName="gap-2 pr-4"
    >
      {links.map((item) => {
        const Icon = item.icon;

        return (
          <AppLink
            key={item.label}
            href={item.href}
            className="flex-row items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 dark:border-gray-800 dark:bg-gray-900"
          >
            <Icon
              size={14}
              color="#6b7280"
            />

            <Text className="text-xs font-bold text-gray-500 dark:text-gray-400">
              {item.label}
            </Text>
          </AppLink>
        );
      })}
    </ScrollView>
  );
}

function SectionHeading({
  title,
  href,
  live = false,
}: {
  title: string;
  href: string;
  live?: boolean;
}) {
  return (
    <View className="mb-4 flex-row items-center justify-between">
      <View className="flex-row items-center gap-2">
        {live && (
          <View className="h-2 w-2 rounded-full bg-red-500" />
        )}

        <Text className="text-base font-extrabold text-gray-900 dark:text-white">
          {title}
        </Text>
      </View>

      <AppLink
        href={href}
        className="flex-row items-center gap-1"
      >
        <Text className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
          View all
        </Text>

        <ChevronRight
          size={14}
          color="#4f46e5"
        />
      </AppLink>
    </View>
  );
}

function LiveMatchPreview({
  match,
}: {
  match: any;
}) {
  const home =
    match.home_team ??
    match.homeTeam ??
    {};

  const away =
    match.away_team ??
    match.awayTeam ??
    {};

  const homeScore =
    match.home_score ??
    match.homeScore ??
    match.scores?.home ??
    0;

  const awayScore =
    match.away_score ??
    match.awayScore ??
    match.scores?.away ??
    0;

  return (
    <AppLink
      href={`/sports/matches/${match.id}`}
      className="rounded-2xl border border-red-200 bg-white p-4 dark:border-red-950/60 dark:bg-gray-900"
    >
      <View className="mb-3 flex-row items-center justify-between">
        <View className="flex-row items-center gap-2 rounded-full bg-red-50 px-2.5 py-1 dark:bg-red-950/30">
          <View className="h-1.5 w-1.5 rounded-full bg-red-500" />

          <Text className="text-[10px] font-black uppercase tracking-wide text-red-600 dark:text-red-400">
            Live
          </Text>
        </View>

        <Text className="text-[10px] font-semibold text-gray-400">
          {getMatchMinute(match)}
        </Text>
      </View>

      <View className="flex-row items-center gap-2">
        <TeamSide
          team={home}
          score={homeScore}
          align="right"
        />

        <Text className="text-xs font-bold text-gray-400">
          -
        </Text>

        <TeamSide
          team={away}
          score={awayScore}
          align="left"
        />
      </View>
    </AppLink>
  );
}

function TeamSide({
  team,
  score,
  align,
}: {
  team: any;
  score: number | string;
  align: "left" | "right";
}) {
  const logo =
    team?.logo_url ??
    team?.logo ??
    team?.image ??
    team?.crest;

  return (
    <View
      className={`flex-1 flex-row items-center gap-2 ${
        align === "right"
          ? "justify-end"
          : "justify-start"
      }`}
    >
      {align === "right" && (
        <Text
          numberOfLines={2}
          className="flex-1 text-right text-sm font-extrabold text-gray-900 dark:text-white"
        >
          {team.name ?? "Home"}
        </Text>
      )}

      {logo ? (
        <Image
          source={{ uri: logo }}
          className="h-9 w-9"
          resizeMode="contain"
        />
      ) : (
        <View className="h-9 w-9 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800">
          <Text className="text-xs font-bold text-gray-500 dark:text-gray-400">
            {(team.name ?? "?")
              .charAt(0)
              .toUpperCase()}
          </Text>
        </View>
      )}

      {align === "left" && (
        <Text
          numberOfLines={2}
          className="flex-1 text-left text-sm font-extrabold text-gray-900 dark:text-white"
        >
          {team.name ?? "Away"}
        </Text>
      )}

      <Text className="text-xl font-black text-gray-900 dark:text-white">
        {score}
      </Text>
    </View>
  );
}

function TeamResources({
  teamId,
}: {
  teamId: string;
}) {
  return (
    <View className="mt-8 gap-3">
      <ResourceLink
        href={`/sports/teams/${teamId}/matches`}
        icon={CalendarDays}
        title="All matches"
        description="Fixtures and results"
      />
    </View>
  );
}

function ResourceLink({
  href,
  icon: Icon,
  title,
  description,
}: {
  href: string;
  icon: any;
  title: string;
  description: string;
}) {
  return (
    <AppLink
      href={href}
      className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
    >
      <View className="flex-row items-center justify-between">
        <View className="h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/30">
          <Icon
            size={16}
            color="#4f46e5"
          />
        </View>

        <ArrowRight
          size={16}
          color="#d1d5db"
        />
      </View>

      <Text className="mt-4 text-sm font-extrabold text-gray-900 dark:text-white">
        {title}
      </Text>

      <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
        {description}
      </Text>
    </AppLink>
  );
}

function EmptyBox({
  text,
}: {
  text: string;
}) {
  return (
    <View className="items-center rounded-2xl border border-gray-200 bg-white px-5 py-10 dark:border-gray-800 dark:bg-gray-900">
      <CalendarDays
        size={28}
        color="#d1d5db"
      />

      <Text className="mt-3 text-center text-sm font-semibold text-gray-500 dark:text-gray-400">
        {text}
      </Text>
    </View>
  );
}

function LoadingState() {
  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerClassName="pb-8"
      >
        <SportsHeader
          title="Team"
          subtitle="Loading team..."
        />

        <View className="mx-auto w-full max-w-7xl gap-6 px-4 py-8">
          <View className="h-36 rounded-3xl bg-gray-200 dark:bg-gray-800" />

          <View className="flex-row gap-2">
            <View className="h-10 w-24 rounded-xl bg-gray-200 dark:bg-gray-800" />
            <View className="h-10 w-24 rounded-xl bg-gray-200 dark:bg-gray-800" />
          </View>

          <View className="h-80 rounded-2xl bg-gray-200 dark:bg-gray-800" />

          <View className="h-80 rounded-2xl bg-gray-200 dark:bg-gray-800" />

          <View className="h-64 rounded-2xl bg-gray-200 dark:bg-gray-800" />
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
        contentContainerClassName="pb-8"
      >
        <SportsHeader
          title="Team"
          subtitle="Team information"
        />

        <View className="mx-auto w-full max-w-2xl px-4 py-16">
          <View className="items-center rounded-2xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
            <Trophy
              size={36}
              color="#9ca3af"
            />

            <Text className="mt-4 text-center text-lg font-extrabold text-gray-900 dark:text-white">
              Unable to load team
            </Text>

            <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
              We couldn't retrieve this team's
              information right now.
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
        contentContainerClassName="pb-8"
      >
        <SportsHeader
          title="Team"
          subtitle="Team information"
        />

        <View className="mx-auto w-full max-w-2xl px-4 py-16">
          <View className="items-center rounded-2xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
            <Users
              size={40}
              color="#9ca3af"
            />

            <Text className="mt-4 text-center text-lg font-extrabold text-gray-900 dark:text-white">
              Team not found
            </Text>

            <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
              We couldn't find the requested team.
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

function matchBelongsToTeam(
  match: any,
  teamId: string | number
) {
  const homeId =
    match.home_team?.id ??
    match.homeTeam?.id ??
    match.home_team_id ??
    match.homeTeamId;

  const awayId =
    match.away_team?.id ??
    match.awayTeam?.id ??
    match.away_team_id ??
    match.awayTeamId;

  return (
    String(homeId) === String(teamId) ||
    String(awayId) === String(teamId)
  );
}

function getStatus(match: any) {
  const status =
    match.status?.short ??
    match.status?.type ??
    match.status?.name ??
    match.status;

  return String(status ?? "")
    .toLowerCase()
    .replace(/[-\s]+/g, "_");
}

function isLiveMatch(match: any) {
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
  ].includes(getStatus(match));
}

function isFinishedMatch(match: any) {
  return [
    "finished",
    "full_time",
    "fulltime",
    "ft",
    "completed",
    "after_extra_time",
    "after_penalties",
  ].includes(getStatus(match));
}

function isUpcomingMatch(match: any) {
  return (
    !isLiveMatch(match) &&
    !isFinishedMatch(match)
  );
}

function getMatchTimestamp(match: any) {
  const date =
    match.start_time ??
    match.startTime ??
    match.date ??
    match.match_date ??
    match.kickoff ??
    match.kickoff_time ??
    match.kickoff_at;

  if (!date) return 0;

  const timestamp = new Date(date).getTime();

  return Number.isNaN(timestamp)
    ? 0
    : timestamp;
}

function sortByDateAscending(
  a: any,
  b: any
) {
  return (
    getMatchTimestamp(a) -
    getMatchTimestamp(b)
  );
}

function sortByDateDescending(
  a: any,
  b: any
) {
  return (
    getMatchTimestamp(b) -
    getMatchTimestamp(a)
  );
}

function getMatchMinute(match: any) {
  return (
    match.minute ??
    match.elapsed ??
    match.status?.elapsed ??
    match.status?.minute ??
    "LIVE"
  );
}