"use client";

import AppLink from "@/components/AppLink";
import { useMemo } from "react";
import { ArrowLeft, CalendarDays, RefreshCw } from "lucide-react";

import SportsHeader from "@/components/sports/SportsHeader";
import SportsSidebar from "@/components/sports/SportsSidebar";
import SportsMobileNav from "@/components/sports/SportsMobileNav";
import SportsAd from "@/components/sports/SportsAd";

import TeamHeader from "@/components/sports/TeamHeader";
import ResultMatchCard from "@/components/sports/ResultMatchCard";

import { useTeam } from "@/hooks/sports/useTeam";
import { useTeamMatches } from "@/hooks/sports/useTeamMatches";

interface TeamResultsPageProps {
  params: {
    teamId: string;
  };
}

export default function TeamResultsPage({
  params,
}: TeamResultsPageProps) {
  const {
    team,
    data: teamData,
    loading,
    error,
    refetch,
  } = useTeam({
    teamId: params.teamId,
  });
  
  const {
    matches,
    count,
    loading: matchesLoading,
    error: matchesError,
    refetch: refetchMatches,
  } = useTeamMatches({
    teamId: params.teamId,
    page: 1,
    pageSize: 20,
  });

  const results = useMemo(
    () => matches.filter((match) => match.is_finished),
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

  if (loading) {
    return <LoadingState />;
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
        <SportsHeader
          title="Team results"
          subtitle="Completed matches"
        />

        <main className="mx-auto max-w-2xl px-4 py-16">
          <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center dark:border-gray-800 dark:bg-gray-900">
            <h1 className="text-lg font-extrabold text-gray-900 dark:text-white">
              Unable to load results
            </h1>

            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              We couldn't retrieve this team's results.
            </p>

            <button
              type="button"
              onClick={() => refetch?.()}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Try again
            </button>
          </div>
        </main>
      </div>
    );
  }

  if (!team) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
        <SportsHeader
          title="Team results"
          subtitle="Completed matches"
        />

        <main className="mx-auto max-w-2xl px-4 py-16">
          <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center dark:border-gray-800 dark:bg-gray-900">
            <h1 className="text-lg font-extrabold text-gray-900 dark:text-white">
              Team not found
            </h1>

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

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title={`${team.name ?? "Team"} Results`}
        subtitle="All completed matches and final scores"
      />

      <SportsMobileNav />

      <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
        <div className="flex gap-8">
          <SportsSidebar />

          <section className="min-w-0 flex-1">
            <div className="mb-5 flex items-center justify-between">
              <AppLink
                href={`/sports/teams/${params.teamId}/matches`}
                className="inline-flex items-center gap-2 text-xs font-bold text-gray-500 transition hover:text-indigo-600 dark:text-gray-400 dark:hover:text-indigo-400"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to matches
              </AppLink>

              <button
                type="button"
                onClick={() => refetch?.()}
                className="inline-flex h-9 items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 text-xs font-bold text-gray-500 transition hover:border-indigo-600 hover:text-indigo-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400"
              >
                <RefreshCw className="h-3.5 w-3.5" />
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

            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/30 dark:text-indigo-400">
                <CalendarDays className="h-5 w-5" />
              </div>

              <div>
                <h1 className="text-xl font-extrabold text-gray-900 dark:text-white">
                  Match results
                </h1>

                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {results.length} completed{" "}
                  {results.length === 1 ? "match" : "matches"}
                </p>
              </div>
            </div>

            {results.length === 0 ? (
              <div className="rounded-2xl border border-gray-200 bg-white px-5 py-14 text-center dark:border-gray-800 dark:bg-gray-900">
                <CalendarDays className="mx-auto h-7 w-7 text-gray-300 dark:text-gray-700" />

                <p className="mt-3 text-sm font-semibold text-gray-500 dark:text-gray-400">
                  No completed matches found.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {results.map((match: any) => (
                  <ResultMatchCard
                    key={match.id ?? match.provider_id}
                    match={match}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

function getMatchDate(match: any) {
  return (
    match.kickoff_at ??
    match.kickoffAt ??
    match.start_time ??
    match.startTime ??
    match.date ??
    match.match_date ??
    match.kickoff ??
    match.kickoff_time ??
    null
  );
}

function getTimestamp(match: any) {
  const value = getMatchDate(match);

  if (!value) return 0;

  const timestamp = new Date(value).getTime();

  return Number.isNaN(timestamp) ? 0 : timestamp;
}

function sortByDateDescending(a: any, b: any) {
  return getTimestamp(b) - getTimestamp(a);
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

function isFinishedMatch(match: any) {
  if (match.is_finished === true) {
    return true;
  }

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

function LoadingState() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Team results"
        subtitle="Loading completed matches..."
      />

      <SportsMobileNav />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex gap-8">
          <SportsSidebar />

          <section className="min-w-0 flex-1 animate-pulse space-y-4">
            <div className="h-32 rounded-3xl bg-gray-200 dark:bg-gray-800" />

            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="h-28 rounded-2xl bg-gray-200 dark:bg-gray-800"
              />
            ))}
          </section>
        </div>
      </main>
    </div>
  );
}