"use client";

import {
  Fragment,
  useState,
} from "react";

import {
  ArrowLeft,
  CalendarDays,
  History,
  Loader2,
  Trophy,
} from "lucide-react";

import { useNavigation } from "@/utils/useNavigation";
import ChallengeAd from "@/components/challenges/ChallengeAd";

import SeasonCard from "@/components/challenges/seasons/SeasonCard";

import {
  useChallengeSeasonHistory,
} from "@/hooks/challenges/useChallengeSeasonHistory";

export default function SeasonHistoryPage() {
  const { push, back } = useNavigation();

  const {
    seasons,
    loading,
    error,
    refetch,
  } = useChallengeSeasonHistory();

  const [retrying, setRetrying] = useState(false);

  const handleRetry = async () => {
    setRetrying(true);

    try {
      await refetch();
    } finally {
      setRetrying(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-white">
      <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">

        {/* Navigation */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={back}
            aria-label="Go back"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white/60 dark:hover:bg-gray-700 dark:hover:text-white"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-600 dark:border-indigo-500/20 dark:bg-indigo-500/10 dark:text-indigo-400">
            <History className="h-4 w-4" />
            Season history
          </div>
        </div>

        {/* Hero */}
        <section className="relative mt-6 overflow-hidden rounded-3xl border border-gray-200 bg-white px-5 py-8 dark:border-gray-800 dark:bg-gray-900 sm:px-8 sm:py-10">
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-indigo-600/[0.06] blur-3xl dark:bg-indigo-600/10" />

          <div className="relative max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-indigo-600 dark:text-indigo-400">
              <Trophy className="h-4 w-4" />
              Your competitions
            </div>

            <h1 className="mt-4 text-3xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-5xl">
              Season History
            </h1>

            <p className="mt-4 text-sm leading-6 text-gray-500 dark:text-white/45 sm:text-base">
              Revisit your completed competitions, review
              your season results and see the competitions
              you have participated in.
            </p>
          </div>
        </section>

        {/* History list */}
        <section className="mt-8">

          {/* Section heading */}
          <div className="mb-5 flex items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-400 dark:text-white/30">
                Your records
              </p>

              <h2 className="mt-1 text-xl font-semibold text-gray-900 dark:text-white">
                Past competitions
              </h2>
            </div>

            {!loading && !error && seasons.length > 0 && (
              <span className="text-xs text-gray-400 dark:text-white/30">
                {seasons.length}{" "}
                {seasons.length === 1 ? "season" : "seasons"}
              </span>
            )}
          </div>

          {/* Loading */}
          {loading && (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-64 animate-pulse rounded-3xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-800"
                />
              ))}
            </div>
          )}

          {/* Error */}
          {!loading && error && (
            <div className="rounded-3xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-500/15 dark:bg-red-500/[0.05]">
              <p className="text-sm text-red-600 dark:text-red-300">
                {error}
              </p>

              <button
                type="button"
                onClick={handleRetry}
                disabled={retrying}
                className="mt-4 inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-600 transition hover:bg-gray-100 hover:text-gray-900 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-white/70 dark:hover:bg-gray-700 dark:hover:text-white"
              >
                {retrying && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}

                Try again
              </button>
            </div>
          )}

          {/* Empty state */}
          {!loading && !error && seasons.length === 0 && (
            <div className="rounded-3xl border border-gray-200 bg-white px-6 py-14 text-center dark:border-gray-800 dark:bg-gray-900">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-gray-200 bg-gray-50 text-gray-400 dark:border-gray-700 dark:bg-gray-800 dark:text-white/30">
                <History className="h-6 w-6" />
              </div>

              <h3 className="mt-5 text-lg font-semibold text-gray-900 dark:text-white">
                No season history yet
              </h3>

              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-gray-500 dark:text-white/40">
                Completed and cancelled seasons you have
                participated in will appear here.
              </p>

              <button
                type="button"
                onClick={() => push("/challenges/seasons")}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
              >
                <CalendarDays className="h-4 w-4" />
                Explore seasons
              </button>
            </div>
          )}

          {/* Season cards with ads after every 3 seasons */}
          {!loading && !error && seasons.length > 0 && (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {seasons.map((season, index) => (
                <Fragment key={season.id}>
                  <SeasonCard
                    season={season}
                    onClick={() =>
                      push(`/challenges/seasons/${season.id}`)
                    }
                  />
          
                  {(index + 1) % 3 === 0 && (
                    <div className="col-span-full w-full">
                      <ChallengeAd />
                    </div>
                  )}
                </Fragment>
              ))}
            </div>
          )}
        </section>

        {/* Footer */}
        <div className="mt-10 flex items-center justify-center gap-2 text-xs text-gray-400 dark:text-white/20">
          <History className="h-3.5 w-3.5" />
          Your season history is available to you.
        </div>
      </div>
    </main>
  );
}