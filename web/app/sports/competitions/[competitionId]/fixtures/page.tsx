"use client";

import { useCallback } from "react";
import {
  ArrowLeft,
  CalendarDays,
  RefreshCw,
} from "lucide-react";

import AppLink from "@/components/AppLink";

import SportsHeader from "@/components/sports/SportsHeader";
import SportsSidebar from "@/components/sports/SportsSidebar";
import SportsMobileNav from "@/components/sports/SportsMobileNav";
import SportsAd from "@/components/sports/SportsAd";

import CompetitionHeader from "@/components/sports/CompetitionHeader";
import UpcomingMatchCard from "@/components/sports/UpcomingMatchCard";

import { useCompetition } from "@/hooks/sports/useCompetition";
import { useCompetitionMatches } from "@/hooks/sports/useCompetitionMatches";
import { useStandings } from "@/hooks/sports/useStandings";

interface FixturesPageProps {
  params: {
    competitionId: string;
  };
}

export default function FixturesPage({
  params,
}: FixturesPageProps) {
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
    data: competitionMatchesData,
    loading: matchesLoading,
    error: matchesError,
    refetch: refetchMatches,
  } = useCompetitionMatches({
    competitionId,
  });

  const {
    season: currentSeason,
    refetch: refetchStandings,
  } = useStandings({
    competitionId,
  });

  const upcomingMatches =
    competitionMatchesData?.upcoming ?? [];

  const loading =
    competitionLoading || matchesLoading;

  const handleRefresh = useCallback(() => {
    refetchCompetition?.();
    refetchMatches?.();
    refetchStandings?.();
  }, [
    refetchCompetition,
    refetchMatches,
    refetchStandings,
  ]);

  if (competitionLoading) {
    return <LoadingPage />;
  }

  if (competitionError) {
    return <ErrorPage onRetry={handleRefresh} />;
  }

  if (!competition) {
    return <NotFoundPage />;
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title={competition.name ?? "Competition"}
        subtitle="Upcoming fixtures"
      />

      <SportsMobileNav />

      <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
        <div className="flex gap-8">
          <SportsSidebar />

          <section className="min-w-0 flex-1">
            {/* Back and refresh */}
            <div className="mb-5 flex items-center justify-between">
              <AppLink
                href={`/sports/competitions/${competitionId}`}
                className="inline-flex items-center gap-2 text-xs font-bold text-gray-500 transition hover:text-indigo-600 dark:text-gray-400 dark:hover:text-indigo-400"
              >
                <ArrowLeft className="h-4 w-4" />
                Competition overview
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

            {/* Competition header */}
            <CompetitionHeader
              competition={competition}
              season={
                currentSeason
                  ? Number(currentSeason)
                  : undefined
              }
              showBackButton={false}
            />

            {/* Advertisement */}
            <div className="my-6">
              <SportsAd />
            </div>

            {/* Fixtures heading */}
            <section className="mb-6 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/30 dark:text-indigo-400">
                  <CalendarDays className="h-5 w-5" />
                </div>

                <div>
                  <h1 className="text-lg font-extrabold text-gray-900 dark:text-white">
                    Upcoming Fixtures
                  </h1>

                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {competition.name}
                    {currentSeason
                      ? ` · ${currentSeason} Season`
                      : ""}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-4 dark:border-gray-800">
                <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                  Scheduled matches
                </span>

                <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-extrabold text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400">
                  {upcomingMatches.length}
                </span>
              </div>
            </section>

            {/* Error */}
            {matchesError && (
              <ErrorInline text={matchesError} />
            )}

            {/* Fixtures */}
            <section>
              {matchesLoading ? (
                <LoadingFixtures />
              ) : upcomingMatches.length === 0 ? (
                <EmptyFixtures />
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {upcomingMatches.map((match) => (
                    <UpcomingMatchCard
                      key={match.id}
                      match={match}
                    />
                  ))}
                </div>
              )}
            </section>
          </section>
        </div>
      </main>
    </div>
  );
}

/* =========================================
LOADING
========================================= */

function LoadingPage() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Competition"
        subtitle="Loading fixtures..."
      />

      <SportsMobileNav />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex gap-8">
          <SportsSidebar />

          <section className="min-w-0 flex-1">
            <div className="animate-pulse rounded-3xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
              <div className="h-5 w-48 rounded bg-gray-200 dark:bg-gray-800" />

              <div className="mt-5 h-24 rounded-xl bg-gray-100 dark:bg-gray-800" />

              <div className="mt-6 grid gap-4 md:grid-cols-2">
                <div className="h-36 rounded-xl bg-gray-100 dark:bg-gray-800" />
                <div className="h-36 rounded-xl bg-gray-100 dark:bg-gray-800" />
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

/* =========================================
ERROR
========================================= */

function ErrorPage({
  onRetry,
}: {
  onRetry: () => void;
}) {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Competition"
        subtitle="Upcoming fixtures"
      />

      <SportsMobileNav />

      <main className="mx-auto max-w-2xl px-4 py-16">
        <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center dark:border-gray-800 dark:bg-gray-900">
          <RefreshCw className="mx-auto h-8 w-8 text-gray-400" />

          <h1 className="mt-4 text-lg font-extrabold text-gray-900 dark:text-white">
            Unable to load fixtures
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

function NotFoundPage() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <SportsHeader
        title="Competition"
        subtitle="Upcoming fixtures"
      />

      <SportsMobileNav />

      <main className="mx-auto max-w-2xl px-4 py-16">
        <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center dark:border-gray-800 dark:bg-gray-900">
          <CalendarDays className="mx-auto h-10 w-10 text-gray-400" />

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

/* =========================================
FIXTURES LOADING
========================================= */

function LoadingFixtures() {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {[1, 2, 3, 4].map((item) => (
        <div
          key={item}
          className="h-36 animate-pulse rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
        />
      ))}
    </div>
  );
}

/* =========================================
EMPTY FIXTURES
========================================= */

function EmptyFixtures() {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white px-5 py-12 text-center dark:border-gray-800 dark:bg-gray-900">
      <CalendarDays className="mx-auto h-9 w-9 text-gray-400" />

      <h2 className="mt-4 text-sm font-extrabold text-gray-900 dark:text-white">
        No upcoming fixtures
      </h2>

      <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
        There are no upcoming matches available for this competition.
      </p>
    </div>
  );
}

/* =========================================
INLINE ERROR
========================================= */

function ErrorInline({
  text,
}: {
  text: string;
}) {
  return (
    <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 dark:border-red-900/50 dark:bg-red-950/20">
      <p className="text-xs text-red-600 dark:text-red-400">
        {text}
      </p>
    </div>
  );
}