"use client";

import AppLink from "@/components/AppLink";
import CompetitionHeader from "@/components/sports/CompetitionHeader";
import LeagueTable from "@/components/sports/LeagueTable";
import { useCompetition } from "@/hooks/sports/useCompetition";
import { useCompetitionStandings } from "@/hooks/sports/useCompetitionStandings";
import {
  AlertCircle,
  ArrowLeft,
  RefreshCw,
  Trophy,
} from "lucide-react";

interface CompetitionStandingsPageProps {
  params: {
    competitionId: string;
  };
}

export default function CompetitionStandingsPage({
  params,
}: CompetitionStandingsPageProps) {
  const { competitionId } = params;

  const {
    competition,
    loading: competitionLoading,
    error: competitionError,
  } = useCompetition({
    competitionId,
  });

  const {
    data,
    loading: standingsLoading,
    error: standingsError,
    refetch,
  } = useCompetitionStandings({
    competitionId,
  });

  const standings = data?.results ?? [];
  const season = data?.season;

  const loading = competitionLoading || standingsLoading;
  const error = competitionError || standingsError;

  return (
    <main className="min-h-screen bg-gray-50 pb-10 dark:bg-gray-950">
      <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Back navigation */}
        <div className="mb-5">
          <AppLink
            href={`/sports/competitions/${competitionId}`}
            className="inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-indigo-600 dark:text-gray-400 dark:hover:text-indigo-400"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to competition
          </AppLink>
        </div>

        {/* Competition header */}
        {competition && (
          <div className="mb-6">
            <CompetitionHeader
              competition={competition}
              showBackButton={false}
            />
          </div>
        )}

        {/* Page heading */}
        <div className="mb-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-950/40">
              <Trophy className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            </div>

            <div>
              <h1 className="text-xl font-extrabold text-gray-900 dark:text-white sm:text-2xl">
                {competition
                  ? `${competition.name} Standings`
                  : "Competition Standings"}
              </h1>

              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                {season
                  ? `League table for the ${season} season`
                  : "Current team positions and performance"}
              </p>
            </div>
          </div>
        </div>

        {/* Error state */}
        {error && !loading && (
          <div className="mb-5 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/20 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400" />

              <div>
                <p className="font-semibold text-red-700 dark:text-red-400">
                  Unable to load standings
                </p>

                <p className="mt-1 text-sm text-red-600 dark:text-red-300">
                  {error}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={refetch}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700"
            >
              <RefreshCw className="h-4 w-4" />
              Try again
            </button>
          </div>
        )}

        {/* Standings table */}
        <LeagueTable
          standings={standings}
          title="League Table"
          limit={0}
          loading={loading}
          showViewAll={false}
        />

        {/* Refresh button */}
        {!loading && !error && standings.length > 0 && (
          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={refetch}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-600 transition hover:border-indigo-200 hover:text-indigo-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300 dark:hover:text-indigo-400"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh standings
            </button>
          </div>
        )}
      </div>
    </main>
  );
}