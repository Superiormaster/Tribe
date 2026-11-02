"use client";

import {
  ArrowLeft,
  ChevronRight,
  Loader2,
  Plus,
  Swords,
  Trophy,
} from "lucide-react";

import ChallengeAd from "@/components/challenges/ChallengeAd";
import { useNavigation } from "@/utils/useNavigation";

import SeasonCard from "@/components/challenges/seasons/SeasonCard";
import { useChallengeSeasons } from "@/hooks/challenges/useChallengeSeasons";

export default function SeasonsPage() {
  const { push, back } = useNavigation();

  const {
    seasons,
    loading,
    error,
    refetch,
  } = useChallengeSeasons();

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-white">
      <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
        {/* Top navigation */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={back}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white/60 dark:hover:bg-gray-700 dark:hover:text-white"
            aria-label="Go back"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => push("/challenges/seasons/create")}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
          >
            <Plus className="h-4 w-4" />
            Create Season
          </button>
        </div>

        {/* Hero */}
        <section className="relative mt-6 overflow-hidden rounded-3xl border border-gray-200 bg-white px-5 py-8 sm:px-8 sm:py-10 dark:border-gray-800 dark:bg-gray-900">
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-indigo-600/[0.06] blur-3xl dark:bg-indigo-600/10" />
          <div className="pointer-events-none absolute -bottom-32 left-10 h-64 w-64 rounded-full bg-purple-600/[0.04] blur-3xl dark:bg-purple-600/[0.07]" />

          <div className="relative max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-indigo-600 dark:text-indigo-400">
              <Trophy className="h-4 w-4" />
              Head-to-Head Seasons
            </div>

            <h1 className="mt-4 text-3xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-5xl">
              Compete. Climb. Earn TRBC.
            </h1>

            <p className="mt-4 text-sm leading-6 text-gray-500 dark:text-white/45 sm:text-base">
              Join a season, play your scheduled head-to-head fixtures,
              climb the leaderboard and compete for the final reward pool.
            </p>

            <button
              type="button"
              onClick={() => push("/challenges/head-to-head")}
              className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-indigo-600 transition hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300"
            >
              <Swords className="h-4 w-4" />
              Play an instant duel instead
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </section>

        <div className="my-6">
          <ChallengeAd />
        </div>

        {/* Seasons */}
        <section className="mt-8">
          <div className="mb-5 flex items-end justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-400 dark:text-white/30">
                Available seasons
              </p>

              <h2 className="mt-1 text-xl font-semibold text-gray-900 dark:text-white">
                Choose your competition
              </h2>
            </div>

            {!loading && seasons.length > 0 && (
              <span className="text-xs text-gray-400 dark:text-white/30">
                {seasons.length}{" "}
                {seasons.length === 1 ? "season" : "seasons"}
              </span>
            )}
          </div>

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

          {!loading && error && (
            <div className="rounded-3xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-500/15 dark:bg-red-500/[0.05]">
              <p className="text-sm text-red-600 dark:text-red-300">
                {error}
              </p>

              <button
                type="button"
                onClick={() => refetch()}
                className="mt-4 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-600 transition hover:bg-gray-100 hover:text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white/70 dark:hover:bg-gray-700 dark:hover:text-white"
              >
                Try again
              </button>
            </div>
          )}

          {!loading && !error && seasons.length === 0 && (
            <div className="rounded-3xl border border-gray-200 bg-white px-6 py-14 text-center dark:border-gray-800 dark:bg-gray-900">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-gray-200 bg-gray-50 text-gray-400 dark:border-gray-700 dark:bg-gray-800 dark:text-white/30">
                <Trophy className="h-6 w-6" />
              </div>

              <h3 className="mt-5 text-lg font-semibold text-gray-900 dark:text-white">
                No seasons available
              </h3>

              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-gray-500 dark:text-white/40">
                There are no public head-to-head seasons available right
                now. Check back later or create your own season.
              </p>

              <button
                type="button"
                onClick={() =>
                  push("/challenges/seasons/create")
                }
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
              >
                <Plus className="h-4 w-4" />
                Create a season
              </button>
            </div>
          )}

          {!loading && !error && seasons.length > 0 && (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {seasons.map((season) => (
                <SeasonCard
                  key={season.id}
                  season={season}
                  onClick={() =>
                    push(
                      `/challenges/seasons/${season.id}`
                    )
                  }
                />
              ))}
            </div>
          )}
        </section>

        <div className="my-6">
          <ChallengeAd />
        </div>

        {/* Footer hint */}
        <div className="mt-8 flex items-center justify-center gap-2 text-xs text-gray-400 dark:text-white/20">
          <Loader2 className="h-3.5 w-3.5" />
          Season fixtures and results are controlled by the server.
        </div>
      </div>
    </main>
  );
}