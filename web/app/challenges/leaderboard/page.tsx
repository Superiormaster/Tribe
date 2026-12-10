"use client";

import { useState } from "react";

import AppLink from "@/components/AppLink";
import ChallengeAd from "@/components/challenges/ChallengeAd";

import { useLeaderboard } from "@/hooks/challenges/useLeaderboard";

import SeasonSelector from "@/components/challenges/leaderboard/SeasonSelector";
import Leaderboard from "@/components/challenges/leaderboard/Leaderboard";
import UserRankCard from "@/components/challenges/leaderboard/UserRankCard";

function getSeasonStatusStyle(status: string) {
  switch (status) {
    case "live":
      return "bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-400";

    case "open":
      return "bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400";

    case "completed":
      return "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300";

    default:
      return "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400";
  }
}

function LoadingState({ message }: { message: string }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center dark:border-gray-800 dark:bg-gray-900">
      <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-gray-200 border-t-indigo-600 dark:border-gray-700 dark:border-t-indigo-400" />

      <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
        {message}
      </p>
    </div>
  );
}

export default function ChallengeLeaderboardPage() {
  const [seasonId, setSeasonId] = useState<number | null>(
    null
  );

  const {
    seasons,
    leaderboard,
    selectedSeason,
    seasonsLoading,
    leaderboardLoading,
    error,
    refetch,
  } = useLeaderboard({
    seasonId,
  });

  const selected = seasonId !== null;

  return (
    <main className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">

        {/* Page navigation */}
        <div className="mb-6">
          <AppLink
            href="/challenges"
            className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-indigo-600 dark:text-gray-400 dark:hover:text-indigo-400"
          >
            <span aria-hidden="true">←</span>
            Challenges
          </AppLink>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="mb-2 flex items-center gap-3">
                <span className="text-3xl" aria-hidden="true">
                  🏆
                </span>

                <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-3xl">
                  Season Leaderboard
                </h1>
              </div>

              <p className="max-w-2xl text-sm leading-6 text-gray-600 dark:text-gray-400 sm:text-base">
                Explore Tribe championship seasons and see
                how players compete for the top positions.
              </p>
            </div>

            <AppLink
              href="/challenges/stats"
              className="inline-flex w-fit items-center justify-center rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm transition hover:border-indigo-300 hover:text-indigo-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200 dark:hover:border-indigo-700 dark:hover:text-indigo-400"
            >
              My Stats
            </AppLink>
          </div>
        </div>

        {/* Advertisement */}
        <div className="mb-6">
          <ChallengeAd />
        </div>

        {/* Error state */}
        {error && (
          <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-950/30">
            <h2 className="font-semibold text-red-700 dark:text-red-400">
              Unable to load leaderboard
            </h2>

            <p className="mt-1 text-sm text-red-600 dark:text-red-500">
              {error}
            </p>

            <button
              type="button"
              onClick={() => void refetch()}
              className="mt-4 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Season selection screen */}
        {!selected && !error && (
          <section>
            <div className="mb-5">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                Choose a Season
              </h2>

              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Select a season to view its leaderboard and
                player rankings.
              </p>
            </div>

            {seasonsLoading ? (
              <LoadingState message="Loading available seasons..." />
            ) : (
              <SeasonSelector
                seasons={seasons}
                onSelect={setSeasonId}
              />
            )}
          </section>
        )}

        {/* Selected season leaderboard */}
        {selected && !error && (
          <section>
            {/* Back button */}
            <button
              type="button"
              onClick={() => setSeasonId(null)}
              className="mb-5 inline-flex items-center gap-2 rounded-lg text-sm font-semibold text-indigo-600 transition hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300"
            >
              <span aria-hidden="true">←</span>
              All Seasons
            </button>

            {/* Season heading */}
            {selectedSeason && (
              <div className="mb-6 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                      Championship Season
                    </p>

                    <h2 className="text-xl font-bold text-gray-900 dark:text-white sm:text-2xl">
                      {selectedSeason.name}
                    </h2>

                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      Season #{selectedSeason.id}
                    </p>
                  </div>

                  <span
                    className={`w-fit rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${getSeasonStatusStyle(
                      selectedSeason.status
                    )}`}
                  >
                    {selectedSeason.status}
                  </span>
                </div>
              </div>
            )}

            {/* Loading leaderboard */}
            {leaderboardLoading && (
              <LoadingState message="Loading season rankings..." />
            )}

            {/* Loaded leaderboard */}
            {!leaderboardLoading && leaderboard && (
              <>
                {/* Current user's ranking */}
                {leaderboard.current_user && (
                  <div className="mb-6">
                    <UserRankCard
                      rank={leaderboard.current_user}
                    />
                  </div>
                )}

                {/* Leaderboard entries */}
                <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
                  <div className="border-b border-gray-200 px-5 py-4 dark:border-gray-800">
                    <h2 className="font-semibold text-gray-900 dark:text-white">
                      Season Rankings
                    </h2>

                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      Players are ranked according to their
                      season performance.
                    </p>
                  </div>

                  <Leaderboard data={leaderboard} />
                </div>
              </>
            )}
          </section>
        )}
      </div>
    </main>
  );
}