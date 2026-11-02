"use client";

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
} from "lucide-react";

import SportsHeader from "@/components/sports/SportsHeader";
import SportsSidebar from "@/components/sports/SportsSidebar";
import SportsMobileNav from "@/components/sports/SportsMobileNav";
import SportsAd from "@/components/sports/SportsAd";

import CompetitionHeader from "@/components/sports/CompetitionHeader";

import { useCompetition } from "@/hooks/sports/useCompetition";
import { useCompetitionTeams } from "@/hooks/sports/useCompetitionTeams";

import type { CompetitionTeam } from "@/hooks/sports/useCompetitionTeams";

interface CompetitionTeamsPageProps {
  params: {
    competitionId: string;
  };
}

export default function CompetitionTeamsPage({
  params,
}: CompetitionTeamsPageProps) {
  const competitionId = params.competitionId;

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
    return (
      <CompetitionTeamsError
        onRetry={handleRefresh}
      />
    );
  }

  if (!competition) {
    return <CompetitionTeamsNotFound />;
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title={competition.name ?? "Competition"}
        subtitle="Competition teams"
      />

      <SportsMobileNav />

      <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
        <div className="flex gap-8">
          <SportsSidebar />

          <section className="min-w-0 flex-1">
            {/* Back navigation and refresh */}
            <div className="mb-5 flex items-center justify-between gap-3">
              <AppLink
                href={`/sports/competitions/${competitionId}`}
                className="inline-flex items-center gap-2 text-xs font-bold text-gray-500 transition hover:text-indigo-600 dark:text-gray-400 dark:hover:text-indigo-400"
              >
                <ArrowLeft className="h-4 w-4" />

                <span>
                  Competition
                </span>
              </AppLink>

              <button
                type="button"
                onClick={handleRefresh}
                disabled={loading}
                className="flex h-9 items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 text-xs font-bold text-gray-500 transition hover:border-indigo-600 hover:text-indigo-600 disabled:opacity-60 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400 dark:hover:border-indigo-500 dark:hover:text-indigo-400"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${
                    loading ? "animate-spin" : ""
                  }`}
                />

                Refresh
              </button>
            </div>

            {/* Competition information and navigation */}
            <CompetitionHeader
              competition={competition}
              season={seasonNumber}
              showBackButton={false}
            />

            {/* Advertisement */}
            <div className="my-6">
              <SportsAd />
            </div>

            {/* Teams heading */}
            <section className="mb-6 rounded-3xl border border-gray-200 bg-white p-5 sm:p-6 dark:border-gray-800 dark:bg-gray-900">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-950/30">
                    <Users
                      size={21}
                      className="text-indigo-600 dark:text-indigo-400"
                    />
                  </div>

                  <h1 className="text-xl font-black text-gray-900 dark:text-white">
                    Competition Teams
                  </h1>

                  <p className="mt-1 max-w-xl text-sm text-gray-500 dark:text-gray-400">
                    Explore the teams competing in this
                    competition, and open a team profile
                    to view its matches and details.
                  </p>
                </div>

                <div className="sm:text-right">
                  <p className="text-2xl font-black text-gray-900 dark:text-white">
                    {teamsData?.count ?? teams.length}
                  </p>

                  <p className="text-xs font-semibold text-gray-400">
                    Teams in competition
                  </p>
                </div>
              </div>
            </section>

            {/* Teams advertisement */}
            <div className="mb-6">
              <SportsAd />
            </div>

            {/* Error */}
            {!teamsLoading && teamsError && (
              <TeamsError
                error={teamsError}
                onRetry={handleRefresh}
              />
            )}

            {/* Loading */}
            {teamsLoading && (
              <TeamsLoading />
            )}

            {/* Empty state */}
            {!teamsLoading &&
              !teamsError &&
              teams.length === 0 && (
                <TeamsEmpty />
              )}

            {/* Teams grid */}
            {!teamsLoading &&
              !teamsError &&
              teams.length > 0 && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {teams.map((team) => (
                    <CompetitionTeamCard
                      key={team.id}
                      team={team}
                    />
                  ))}
                </div>
              )}

            {/* Bottom advertisement */}
            <div className="mt-8">
              <SportsAd />
            </div>
          </section>
        </div>
      </main>
    </div>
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
      className="group rounded-2xl border border-gray-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-sm dark:border-gray-800 dark:bg-gray-900 dark:hover:border-indigo-900"
    >
      <div className="flex items-center gap-4">
        {/* Team logo */}
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gray-50 dark:bg-gray-800">
          {logo ? (
            <img
              src={logo}
              alt={name}
              className="h-10 w-10 object-contain"
            />
          ) : (
            <Shield
              size={25}
              className="text-gray-400"
            />
          )}
        </div>

        {/* Team information */}
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-black text-gray-900 dark:text-white">
            {name}
          </h2>

          {team.short_name &&
            team.short_name !== name && (
              <p className="mt-1 truncate text-xs font-semibold text-gray-500 dark:text-gray-400">
                {team.short_name}
              </p>
            )}
        </div>

        <ChevronRight
          size={17}
          className="shrink-0 text-gray-300 transition group-hover:translate-x-0.5 group-hover:text-indigo-500"
        />
      </div>

      {/* Card footer */}
      <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-4 dark:border-gray-800">
        <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wide text-gray-400">
          <Trophy size={12} />
          Competition team
        </span>

        <span className="text-[10px] font-black text-indigo-600 dark:text-indigo-400">
          View team
        </span>
      </div>
    </AppLink>
  );
}

/* =========================================
   LOADING
========================================= */

function TeamsLoading() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 9 }).map((_, index) => (
        <div
          key={index}
          className="h-36 animate-pulse rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
        />
      ))}
    </div>
  );
}

/* =========================================
   ERROR
========================================= */

function TeamsError({
  error,
  onRetry,
}: {
  error: string;
  onRetry: () => void;
}) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-gray-200 bg-white px-6 py-14 text-center dark:border-gray-800 dark:bg-gray-900">
      <AlertCircle
        size={36}
        className="text-gray-400"
      />

      <h2 className="mt-4 text-lg font-black text-gray-900 dark:text-white">
        Unable to load competition teams
      </h2>

      <p className="mt-2 max-w-md text-sm text-gray-500 dark:text-gray-400">
        {error}
      </p>

      <button
        type="button"
        onClick={onRetry}
        className="mt-5 flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-indigo-700"
      >
        <RefreshCw size={14} />
        Try again
      </button>
    </div>
  );
}

/* =========================================
   EMPTY STATE
========================================= */

function TeamsEmpty() {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-gray-200 bg-white px-6 py-14 text-center dark:border-gray-800 dark:bg-gray-900">
      <Users
        size={36}
        className="text-gray-300 dark:text-gray-600"
      />

      <h2 className="mt-4 text-lg font-black text-gray-900 dark:text-white">
        No teams available
      </h2>

      <p className="mt-2 max-w-md text-sm text-gray-500 dark:text-gray-400">
        There are no teams available for this competition
        and season yet.
      </p>
    </div>
  );
}

/* =========================================
   PAGE LOADING
========================================= */

function CompetitionTeamsLoading() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Competition"
        subtitle="Loading competition teams..."
      />

      <SportsMobileNav />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex gap-8">
          <SportsSidebar />

          <section className="min-w-0 flex-1">
            <div className="animate-pulse rounded-3xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
              <div className="flex items-center gap-4">
                <div className="h-16 w-16 rounded-2xl bg-gray-200 dark:bg-gray-800" />

                <div className="space-y-3">
                  <div className="h-4 w-48 rounded bg-gray-200 dark:bg-gray-800" />
                  <div className="h-3 w-28 rounded bg-gray-100 dark:bg-gray-800" />
                </div>
              </div>

              <div className="mt-8 h-10 rounded-xl bg-gray-100 dark:bg-gray-800" />
            </div>
          </section>
        </div>
      </main>
    </div>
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
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Competition"
        subtitle="Competition teams"
      />

      <SportsMobileNav />

      <main className="mx-auto max-w-2xl px-4 py-16">
        <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center dark:border-gray-800 dark:bg-gray-900">
          <AlertCircle className="mx-auto h-8 w-8 text-gray-400" />

          <h1 className="mt-4 text-lg font-extrabold text-gray-900 dark:text-white">
            Unable to load competition
          </h1>

          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            Something went wrong while loading this competition.
          </p>

          <button
            type="button"
            onClick={onRetry}
            className="mt-5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700"
          >
            Try again
          </button>
        </div>
      </main>
    </div>
  );
}

/* =========================================
   NOT FOUND
========================================= */

function CompetitionTeamsNotFound() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Competition"
        subtitle="Competition teams"
      />

      <SportsMobileNav />

      <main className="mx-auto max-w-2xl px-4 py-16">
        <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center dark:border-gray-800 dark:bg-gray-900">
          <Trophy className="mx-auto h-10 w-10 text-gray-400" />

          <h1 className="mt-4 text-lg font-extrabold text-gray-900 dark:text-white">
            Competition not found
          </h1>

          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            The competition you're looking for could not be found.
          </p>

          <AppLink
            href="/sports/competitions"
            className="mt-5 inline-flex rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700"
          >
            Browse competitions
          </AppLink>
        </div>
      </main>
    </div>
  );
}