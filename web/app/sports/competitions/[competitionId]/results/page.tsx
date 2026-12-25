"use client";

import { useCallback } from "react";
import { ArrowLeft, RefreshCw, Trophy } from "lucide-react";

import AppLink from "@/components/AppLink";
import SportsHeader from "@/components/sports/SportsHeader";
import SportsSidebar from "@/components/sports/SportsSidebar";
import SportsMobileNav from "@/components/sports/SportsMobileNav";
import SportsAd from "@/components/sports/SportsAd";

import CompetitionHeader from "@/components/sports/CompetitionHeader";
import ResultMatchCard from "@/components/sports/ResultMatchCard";

import { useCompetition } from "@/hooks/sports/useCompetition";
import { useCompetitionMatches } from "@/hooks/sports/useCompetitionMatches";
import { useStandings } from "@/hooks/sports/useStandings";

interface CompetitionResultsPageProps {
  params: {
    competitionId: string;
  };
}

export default function CompetitionResultsPage({
  params,
}: CompetitionResultsPageProps) {
  const competitionId = params.competitionId;

  const {
    competition,
    loading: competitionLoading,
    error: competitionError,
    refetch: refetchCompetition,
  } = useCompetition({ competitionId });

  const {
    data: competitionMatchesData,
    loading: matchesLoading,
    error: matchesError,
    refetch: refetchMatches,
  } = useCompetitionMatches({ competitionId });

  const {
    season: currentSeason,
    refetch: refetchStandings,
  } = useStandings({ competitionId });

  const results = Array.isArray(competitionMatchesData?.results)
    ? competitionMatchesData.results
    : [];

  const loading = competitionLoading || matchesLoading;
  const error = competitionError || matchesError;

  const handleRefresh = useCallback(async () => {
    await Promise.all([
      refetchCompetition(),
      refetchMatches(),
      refetchStandings(),
    ]);
  }, [
    refetchCompetition,
    refetchMatches,
    refetchStandings,
  ]);

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <SportsHeader />
      
      <SportsMobileNav />

      <div className="mx-auto flex w-full max-w-7xl gap-6 px-4 pb-24 pt-6 lg:px-6">
        <SportsSidebar />

        <main className="min-w-0 flex-1">
          <div className="mb-5 flex items-center justify-between">
            <AppLink
              href={`/sports/competitions/${competitionId}`}
              className="inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to competition
            </AppLink>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={loading}
              aria-label="Refresh results"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 transition hover:border-slate-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw
                className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
          </div>

          {competition && (
            <CompetitionHeader
              competition={competition}
              season={
                currentSeason ? Number(currentSeason) : undefined
              }
            />
          )}

          <SportsAd />

          <section className="mt-6">
            <div className="mb-5 flex items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Trophy className="h-5 w-5 text-blue-400" />
                  <h1 className="text-xl font-bold sm:text-2xl">
                    Results
                  </h1>
                </div>

                <p className="mt-1 text-sm text-slate-400">
                  Completed matches
                  {competition?.name ? ` in ${competition.name}` : ""}
                </p>
              </div>

              {!loading && (
                <span className="rounded-full bg-slate-800 px-3 py-1 text-sm text-slate-300">
                  {results.length}{" "}
                  {results.length === 1 ? "match" : "matches"}
                </span>
              )}
            </div>

            {loading && (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, index) => (
                  <div
                    key={index}
                    className="h-24 animate-pulse rounded-xl border border-slate-800 bg-slate-900"
                  />
                ))}
              </div>
            )}

            {!loading && error && (
              <div className="rounded-xl border border-red-900/50 bg-red-950/20 p-5">
                <p className="font-medium text-red-300">
                  Unable to load results
                </p>

                <p className="mt-1 text-sm text-slate-400">
                  {typeof error === "string"
                    ? error
                    : error instanceof Error
                      ? error.message
                      : "Something went wrong. Please try again."}
                </p>

                <button
                  type="button"
                  onClick={handleRefresh}
                  className="mt-4 rounded-lg bg-red-500/10 px-4 py-2 text-sm font-medium text-red-300 transition hover:bg-red-500/20"
                >
                  Try again
                </button>
              </div>
            )}

            {!loading && !error && results.length === 0 && (
              <div className="rounded-xl border border-slate-800 bg-slate-900/50 px-5 py-12 text-center">
                <Trophy className="mx-auto h-10 w-10 text-slate-600" />

                <h2 className="mt-4 font-semibold text-white">
                  No results available
                </h2>

                <p className="mt-2 text-sm text-slate-400">
                  Completed matches for this competition will appear here.
                </p>
              </div>
            )}

            {!loading && !error && results.length > 0 && (
              <div className="space-y-3">
                {results.map((match) => (
                  <ResultMatchCard
                    key={match.id}
                    match={match}
                  />
                ))}
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}