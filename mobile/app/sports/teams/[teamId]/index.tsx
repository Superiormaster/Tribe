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

import { useTeam } from "@/hooks/sports/useTeam";
import { useMatches } from "@/hooks/sports/useMatches";
import { useStandings } from "@/hooks/sports/useStandings";

export default function TeamPage() {
  const params = useLocalSearchParams<{
    teamId: string;
  }>();

  const teamIdParam = Array.isArray(params.teamId)
    ? params.teamId[0]
    : params.teamId;

  const {
    team,
    loading: teamLoading,
    error: teamError,
    refetch: refetchTeam,
  } = useTeam({
    teamId: teamIdParam,
  });

  const {
    matches,
    loading: matchesLoading,
    error: matchesError,
    refetch: refetchMatches,
  } = useMatches();

  const competitionId = team?.competition?.id;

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

  const teamMatches = useMemo(() => {
    if (!team || !matches) return [];

    return matches.filter((match: any) =>
      matchBelongsToTeam(match, team.id)
    );
  }, [team, matches]);

  const recentMatches = useMemo(() => {
    return teamMatches
      .filter(isFinishedMatch)
      .sort(sortByDateDescending)
      .slice(0, 5);
  }, [teamMatches]);

  const teamForm = useMemo(() => {
    if (!team) return [];

    return recentMatches.map((match: any) => {
      const homeTeam =
        match.home_team ??
        match.homeTeam;

      const awayTeam =
        match.away_team ??
        match.awayTeam;

      const homeId = String(
        homeTeam?.id ?? ""
      );

      const currentTeamId = String(team.id);

      const isHome =
        homeId === currentTeamId;

      const opponent = isHome
        ? awayTeam
        : homeTeam;

      const homeScore =
        match.home_score ??
        match.homeScore ??
        match.score?.home ??
        match.scores?.home ??
        0;

      const awayScore =
        match.away_score ??
        match.awayScore ??
        match.score?.away ??
        match.scores?.away ??
        0;

      let result: "W" | "D" | "L";

      if (homeScore === awayScore) {
        result = "D";
      } else if (
        (isHome && homeScore > awayScore) ||
        (!isHome && awayScore > homeScore)
      ) {
        result = "W";
      } else {
        result = "L";
      }

      return {
        matchId: String(match.id),
        opponent,
        isHome,
        result,
        score: {
          home: Number(homeScore),
          away: Number(awayScore),
        },
        date:
          match.date ??
          match.start_time ??
          match.startTime ??
          match.match_date ??
          "",
      };
    });
  }, [team, recentMatches]);

  const upcomingMatches = useMemo(() => {
    return teamMatches
      .filter(isUpcomingMatch)
      .sort(sortByDateAscending)
      .slice(0, 5);
  }, [teamMatches]);

  const liveMatches = useMemo(() => {
    return teamMatches.filter(isLiveMatch);
  }, [teamMatches]);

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

  const teamStanding = standings?.find(
    (standing: any) => {
      const standingTeam =
        standing.team ??
        standing.teams ??
        standing;

      return (
        String(
          standingTeam?.id ??
            standingTeam?.team_id
        ) === String(team.id)
      );
    }
  );

  void teamStanding;

  return (
    <ScrollView
      className="flex-1 bg-gray-50 dark:bg-gray-950"
      showsVerticalScrollIndicator={false}
      contentContainerClassName="pb-8"
    >
      <SportsHeader
        title={team.name ?? "Team"}
        subtitle="Team profile, fixtures, results and standings"
      />

      <SportsMobileNav />

      <View className="mx-auto w-full max-w-7xl px-4 py-5">
        {/* Sidebar */}
        <View className="mb-6">
          <SportsSidebar />
        </View>

        {/* Main content */}
        <View className="min-w-0 flex-1">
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
          <TeamHeader team={team} />

          {/* Quick navigation */}
          <TeamNavigation
            teamId={teamIdParam}
          />

          {/* Ad */}
          <View className="my-6">
            <SportsAd />
          </View>

          {/* Live matches */}
          {liveMatches.length > 0 && (
            <View className="mb-8">
              <SectionHeading
                title="Live now"
                href={`/sports/teams/${teamIdParam}/matches`}
                live
              />

              <View className="gap-3">
                {liveMatches.map(
                  (match: any) => (
                    <LiveMatchPreview
                      key={match.id}
                      match={match}
                    />
                  )
                )}
              </View>
            </View>
          )}

          {/* Upcoming matches */}
          <View>
            <SectionHeading
              title="Upcoming matches"
              href={`/sports/teams/${teamIdParam}/matches`}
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
              href={`/sports/teams/${teamIdParam}/matches`}
            />

            <View className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
              <TeamForm
                matches={recentMatches}
                form={teamForm}
                teamId={String(team.id)}
              />
            </View>
          </View>

          {/* Results */}
          <View className="mt-8">
            <SectionHeading
              title="Recent results"
              href={`/sports/teams/${teamIdParam}/matches`}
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
              href={`/sports/teams/${teamIdParam}/table`}
            />

            {competitionId ? (
              <LeagueTable
                standings={standings ?? []}
                loading={standingsLoading}
                showViewAll
                viewAllHref={`/sports/teams/${teamIdParam}/table`}
              />
            ) : (
              <EmptyBox text="League standings are not available." />
            )}
          </View>

          {/* Team links */}
          <TeamResources
            teamId={teamIdParam}
          />

          {/* Bottom ad */}
          <View className="mt-8">
            <SportsAd />
          </View>
        </View>
      </View>
    </ScrollView>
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
    {
      label: "Table",
      href: `/sports/teams/${teamId}/table`,
      icon: Trophy,
    },
    {
      label: "Players",
      href: `/sports/teams/${teamId}/players`,
      icon: Users,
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

      <View className="flex-row items-center gap-4">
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
    team?.logo ??
    team?.image ??
    team?.crest;

  return (
    <View
      className={`flex-1 flex-row items-center gap-3 ${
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
            {(team.name ?? "?").charAt(0).toUpperCase()}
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

      <ResourceLink
        href={`/sports/teams/${teamId}/table`}
        icon={Trophy}
        title="League table"
        description="Current standings"
      />

      <ResourceLink
        href={`/sports/teams/${teamId}/players`}
        icon={Users}
        title="Squad"
        description="Players and team roster"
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
    <ScrollView
      className="flex-1 bg-gray-50 dark:bg-gray-950"
      showsVerticalScrollIndicator={false}
      contentContainerClassName="pb-8"
    >
      <SportsHeader
        title="Team"
        subtitle="Loading team..."
      />

      <SportsMobileNav />

      <View className="mx-auto w-full max-w-7xl px-4 py-8">
        <View className="mb-6">
          <SportsSidebar />
        </View>

        <View className="gap-6">
          <View className="h-36 rounded-3xl bg-gray-200 dark:bg-gray-800" />

          <View className="flex-row gap-2">
            <View className="h-10 w-24 rounded-xl bg-gray-200 dark:bg-gray-800" />
            <View className="h-10 w-24 rounded-xl bg-gray-200 dark:bg-gray-800" />
            <View className="h-10 w-24 rounded-xl bg-gray-200 dark:bg-gray-800" />
          </View>

          <View className="h-80 rounded-2xl bg-gray-200 dark:bg-gray-800" />

          <View className="h-80 rounded-2xl bg-gray-200 dark:bg-gray-800" />

          <View className="h-64 rounded-2xl bg-gray-200 dark:bg-gray-800" />
        </View>
      </View>
    </ScrollView>
  );
}

function ErrorState({
  onRetry,
}: {
  onRetry: () => void;
}) {
  return (
    <ScrollView
      className="flex-1 bg-gray-50 dark:bg-gray-950"
      contentContainerClassName="pb-8"
    >
      <SportsHeader
        title="Team"
        subtitle="Team information"
      />

      <SportsMobileNav />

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
  );
}

function NotFoundState() {
  return (
    <ScrollView
      className="flex-1 bg-gray-50 dark:bg-gray-950"
      contentContainerClassName="pb-8"
    >
      <SportsHeader
        title="Team"
        subtitle="Team information"
      />

      <SportsMobileNav />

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
  if (
    isLiveMatch(match) ||
    isFinishedMatch(match)
  ) {
    return false;
  }

  return true;
}

function getMatchTimestamp(match: any) {
  const date =
    match.start_time ??
    match.startTime ??
    match.date ??
    match.match_date ??
    match.kickoff ??
    match.kickoff_time;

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