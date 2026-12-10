"use client";

import AppLink from "@/components/AppLink";
import { useMemo } from "react";
import {
ArrowLeft,
BarChart3,
CalendarDays,
Shield,
Target,
Trophy,
TrendingUp,
RefreshCw,
} from "lucide-react";

import SportsHeader from "@/components/sports/SportsHeader";
import SportsSidebar from "@/components/sports/SportsSidebar";
import SportsMobileNav from "@/components/sports/SportsMobileNav";
import SportsAd from "@/components/sports/SportsAd";
import TeamHeader from "@/components/sports/TeamHeader";

import { useTeam } from "@/hooks/sports/useTeam";
import { useTeamMatches } from "@/hooks/sports/useTeamMatches";
import { useTeamStatistics } from "@/hooks/sports/useTeamStatistics";

interface TeamStatsPageProps {
params: {
teamId: string;
};
}

export default function TeamStatsPage({
params,
}: TeamStatsPageProps) {
const {
team,
loading: teamLoading,
error: teamError,
refetch: refetchTeam,
} = useTeam({
teamId: params.teamId,
});

const {
statistics: stats,
recentMatches,
loading: statisticsLoading,
error: statisticsError,
refetch: refetchStatistics,
} = useTeamStatistics({
teamId: params.teamId,
});

const {
  matches,
} = useTeamMatches({
  teamId: params.teamId,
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
  const chronologicalRecentMatches = [...recentMatches].reverse();

const form = chronologicalRecentMatches.map((match: any) => {
const home = match.home_team ?? match.homeTeam ?? {};
const away = match.away_team ?? match.awayTeam ?? {};

const currentId = String(
  team?.id ?? team?.provider_id ?? params.teamId ?? "",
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

const handleRefresh = () => {
refetchTeam?.();
refetchStatistics?.();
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

return (
<div className="min-h-screen bg-gray-50 dark:bg-gray-950">
<SportsHeader
title={`${team.name ?? "Team"} Statistics`}
subtitle="Performance, results and season statistics"
/>

  <SportsMobileNav />

  <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
    <div className="flex gap-8">
      <SportsSidebar />

      <section className="min-w-0 flex-1">
        <div className="mb-5 flex items-center justify-between">
          <AppLink
            href={`/sports/teams/${params.teamId}`}
            className="inline-flex items-center gap-2 text-xs font-bold text-gray-500 hover:text-indigo-600 dark:text-gray-400 dark:hover:text-indigo-400"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to team
          </AppLink>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={teamLoading || statisticsLoading}
            className="inline-flex h-9 items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 text-xs font-bold text-gray-500 hover:border-indigo-600 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${
                teamLoading || statisticsLoading
                  ? "animate-spin"
                  : ""
              }`}
            />
            Refresh
          </button>
        </div>

        <TeamHeader
          team={team}
          teamId={params.teamId}
          country={teamCountry}
        />

        <div className="my-6">
          <SportsAd />
        </div>

        <div className="mb-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/30 dark:text-indigo-400">
              <BarChart3 className="h-5 w-5" />
            </div>

            <div>
              <h1 className="text-xl font-extrabold text-gray-900 dark:text-white">
                Team statistics
              </h1>

              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Season performance and team records
              </p>
            </div>
          </div>
        </div>

        {statisticsError && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
            Statistics could not be loaded. You can try refreshing
            the page.
          </div>
        )}

        {statisticsLoading && !stats ? (
          <StatisticsLoadingState />
        ) : !hasStats ? (
          <div className="rounded-2xl border border-gray-200 bg-white px-5 py-12 text-center dark:border-gray-800 dark:bg-gray-900">
            <BarChart3 className="mx-auto h-9 w-9 text-gray-300 dark:text-gray-700" />

            <h2 className="mt-4 text-base font-extrabold text-gray-900 dark:text-white">
              Statistics unavailable
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm text-gray-500 dark:text-gray-400">
              Team statistics will appear here when the statistics
              data is available.
            </p>
          </div>
        ) : (
          <>
            {/* Main statistics */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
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
            </div>

            {/* Goals */}
            <section className="mt-6">
              <SectionTitle title="Goals and defence" />

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
              </div>
            </section>

            {/* Competition standing */}
            <section className="mt-6">
              <SectionTitle title="Competition performance" />

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
                  <p className="text-xs font-bold text-gray-400">
                    LEAGUE POSITION
                  </p>

                  <p className="mt-2 text-3xl font-black text-gray-900 dark:text-white">
                    {standing?.rank
                      ? `#${standing.rank}`
                      : "—"}
                  </p>

                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Current competition position
                  </p>
                </div>

                <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
                  <p className="text-xs font-bold text-gray-400">
                    TOTAL POINTS
                  </p>

                  <p className="mt-2 text-3xl font-black text-gray-900 dark:text-white">
                    {points ?? "—"}
                  </p>

                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Points accumulated
                  </p>
                </div>
              </div>
            </section>

            {/* Win rate */}
            <section className="mt-6">
              <SectionTitle title="Performance overview" />

              <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-gray-400">
                      WIN RATE
                    </p>

                    <p className="mt-1 text-2xl font-black text-gray-900 dark:text-white">
                      {winRate !== null ? `${winRate}%` : "—"}
                    </p>
                  </div>

                  <Trophy className="h-7 w-7 text-indigo-500" />
                </div>

                <div className="mt-4 h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                  <div
                    className="h-full rounded-full bg-indigo-600"
                    style={{
                      width: `${winRate ?? 0}%`,
                    }}
                  />
                </div>

                <div className="mt-3 flex justify-between text-[10px] font-semibold text-gray-400">
                  <span>0%</span>
                  <span>100%</span>
                </div>
              </div>
            </section>

            {/* Additional statistics */}
            <section className="mt-6">
              <SectionTitle title="Additional records" />

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <StatCard
                  label="Failed to score"
                  value={failedToScore}
                  icon={Target}
                />

                <StatCard
                  label="Average possession"
                  value={
                    stats?.average_possession !== undefined &&
                    stats?.average_possession !== null
                      ? Number(
                          stats.average_possession.toFixed(1),
                        )
                      : null
                  }
                  icon={BarChart3}
                />

                <StatCard
                  label="Expected goals"
                  value={
                    stats?.expected_goals !== undefined &&
                    stats?.expected_goals !== null
                      ? Number(stats.expected_goals.toFixed(2))
                      : null
                  }
                  icon={Target}
                />
              </div>
            </section>
          </>
        )}

        {/* Recent form */}
        <section className="mt-6">
          <SectionTitle title="Recent form" />

          <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
            {form.length > 0 ? (
              <>
                <div className="flex flex-wrap gap-2">
                  {form.map((result, index) => (
                    <span
                      key={`${result}-${index}`}
                      className={`flex h-10 w-10 items-center justify-center rounded-xl text-sm font-black text-white ${
                        result === "W"
                          ? "bg-green-600"
                          : result === "D"
                            ? "bg-gray-500"
                            : "bg-red-600"
                      }`}
                    >
                      {result}
                    </span>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Recent form is not available.
              </p>
            )}
          </div>
        </section>

        <div className="mt-8">
          <SportsAd />
        </div>
      </section>
    </div>
  </main>
</div>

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
? "text-green-600 bg-green-50 dark:bg-green-950/30 dark:text-green-400"
: accent === "red"
? "text-red-600 bg-red-50 dark:bg-red-950/30 dark:text-red-400"
: "text-indigo-600 bg-indigo-50 dark:bg-indigo-950/30 dark:text-indigo-400";

return (
<div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
<div className="flex items-center justify-between">
<span className="text-[10px] font-bold uppercase tracking-wide text-gray-400">
{label}
</span>

    <div
      className={`flex h-8 w-8 items-center justify-center rounded-lg ${iconColor}`}
    >
      <Icon className="h-4 w-4" />
    </div>
  </div>

  <p className="mt-3 text-2xl font-black text-gray-900 dark:text-white">
    {value ?? "—"}
  </p>
</div>

);
}

function SectionTitle({
title,
}: {
title: string;
}) {
return (
<h2 className="mb-4 text-base font-extrabold text-gray-900 dark:text-white">
{title}
</h2>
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
<div className="min-h-screen bg-gray-50 dark:bg-gray-950">
<SportsHeader
title="Team statistics"
subtitle="Team performance"
/>

  <SportsMobileNav />

  <main className="mx-auto max-w-2xl px-4 py-16">
    <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center dark:border-gray-800 dark:bg-gray-900">
      <BarChart3 className="mx-auto h-9 w-9 text-gray-400" />

      <h1 className="mt-4 text-lg font-extrabold text-gray-900 dark:text-white">
        {title}
      </h1>

      <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
        {message}
      </p>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Try again
        </button>
      )}

      <AppLink
        href="/sports"
        className="mt-5 inline-flex rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white"
      >
        Back to sports
      </AppLink>
    </div>
  </main>
</div>

);
}

function LoadingState() {
return (
<div className="min-h-screen bg-gray-50 dark:bg-gray-950">
<SportsHeader
title="Team statistics"
subtitle="Loading statistics..."
/>

  <SportsMobileNav />

  <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
    <div className="flex gap-8">
      <SportsSidebar />

      <section className="min-w-0 flex-1 animate-pulse space-y-5">
        <div className="h-32 rounded-3xl bg-gray-200 dark:bg-gray-800" />

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-28 rounded-2xl bg-gray-200 dark:bg-gray-800"
            />
          ))}
        </div>

        <div className="h-48 rounded-2xl bg-gray-200 dark:bg-gray-800" />
      </section>
    </div>
  </main>
</div>

);
}

function StatisticsLoadingState() {
return (
<div className="animate-pulse space-y-5">
<div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
{Array.from({ length: 4 }).map((_, index) => (
<div
key={index}
className="h-28 rounded-2xl bg-gray-200 dark:bg-gray-800"
/>
))}
</div>

  <div className="h-48 rounded-2xl bg-gray-200 dark:bg-gray-800" />
</div>

);
}