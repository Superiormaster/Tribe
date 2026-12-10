"use client";

import { useChallengeStats } from "@/hooks/challenges/useChallengeStats";
import ChallengeStatsCard from "@/components/challenges/stats/ChallengeStatsCard";
import WinRateCard from "@/components/challenges/stats/WinRateCard";
import PredictionAccuracy from "@/components/challenges/stats/PredictionAccuracy";
import StreakCard from "@/components/challenges/stats/StreakCard";
import GameStatsSection from "@/components/challenges/stats/GameStatsSection";
import ReputationCard from "@/components/challenges/stats/ReputationCard";

export default function ChallengeStatsPage() {
  const {
    stats,
    gameStats,
    reputationPoints,
    loading,
    error,
    refetch,
  } = useChallengeStats();

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 px-4 py-8 dark:bg-gray-900">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8 h-8 w-48 animate-pulse rounded-lg bg-gray-200 dark:bg-gray-800" />
          <div className="mb-8 h-4 w-80 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-32 animate-pulse rounded-2xl bg-white shadow-sm dark:bg-gray-900"
              />
            ))}
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div className="h-56 animate-pulse rounded-2xl bg-white dark:bg-gray-900" />
            <div className="h-56 animate-pulse rounded-2xl bg-white dark:bg-gray-900" />
          </div>
        </div>
      </main>
    );
  }

  if (error || !stats) {
    return (
      <main className="min-h-screen bg-gray-50 px-4 py-8 dark:bg-gray-900">
        <div className="mx-auto max-w-2xl">
          <div className="rounded-2xl border border-red-200 bg-white p-6 text-center shadow-sm dark:border-red-900/50 dark:bg-gray-900">
            <div className="mb-3 text-3xl">⚠️</div>

            <h1 className="text-lg font-semibold text-gray-900 dark:text-white">
              Unable to load your challenge stats
            </h1>

            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              {error || "Your statistics could not be loaded right now."}
            </p>

            <button
              type="button"
              onClick={() => void refetch()}
              className="mt-5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700"
            >
              Try again
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 dark:bg-gray-900">
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <header className="mb-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-3xl">
                Challenge Stats
              </h1>

              <p className="mt-2 max-w-2xl text-sm text-gray-500 dark:text-gray-400 sm:text-base">
                Track your challenge performance, wins, points, streaks and
                prediction accuracy.
              </p>
            </div>

            <button
              type="button"
              onClick={() => void refetch()}
              className="w-fit rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
            >
              Refresh
            </button>
          </div>
        </header>

        {/* Main statistics */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <ChallengeStatsCard stats={stats} />
          <WinRateCard stats={stats} />
          <PredictionAccuracy stats={stats} />
          <StreakCard stats={stats} />
        </section>
  
        {/* Game-specific statistics */}
        <section className="mt-8">
          <div className="mb-5">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              Statistics by game
            </h2>
        
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              See how you perform in each challenge category.
            </p>
          </div>
        
          <div className="grid gap-6 lg:grid-cols-3">
            <GameStatsSection
              title="Football"
              stats={gameStats.football}
            />
        
            <GameStatsSection
              title="Quiz"
              stats={gameStats.quiz}
            />
        
            <GameStatsSection
              title="Head-to-Head"
              stats={gameStats.head_to_head}
            />
          </div>
        </section>

        {/* Detailed sections */}
        <section className="mt-6 grid gap-6 lg:grid-cols-2">
        
          <ReputationCard
            reputationPoints={reputationPoints}
            totalChallenges={stats.total_challenges}
            wins={stats.total_wins}
          />
        
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Challenge Overview
            </h2>
        
            <div className="mt-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  Challenges completed
                </span>
                <span className="font-semibold text-gray-900 dark:text-white">
                  {stats.completed_challenges}
                </span>
              </div>
        
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  Wins
                </span>
                <span className="font-semibold text-gray-900 dark:text-white">
                  {stats.total_wins}
                </span>
              </div>
        
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  Losses
                </span>
                <span className="font-semibold text-gray-900 dark:text-white">
                  {stats.total_losses}
                </span>
              </div>
        
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  Draws
                </span>
                <span className="font-semibold text-gray-900 dark:text-white">
                  {stats.total_draws}
                </span>
              </div>
        
              <div className="border-t border-gray-100 pt-4 dark:border-gray-800">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-500 dark:text-gray-400">
                    Total game points
                  </span>
        
                  <span className="font-bold text-indigo-600 dark:text-indigo-400">
                    {Number(stats.total_points).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* TRBC and activity */}
        <section className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              TRBC Activity
            </h2>

            <div className="mt-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  TRBC won
                </span>
                <span className="font-semibold text-gray-900 dark:text-white">
                  {stats.total_trbc_won} TRBC
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  TRBC spent
                </span>
                <span className="font-semibold text-gray-900 dark:text-white">
                  {stats.total_trbc_spent} TRBC
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Recent Activity
            </h2>

            <div className="mt-5">
              {stats.last_challenge ? (
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Last challenge
                  </p>

                  <p className="mt-1 font-medium text-gray-900 dark:text-white">
                    {new Date(stats.last_challenge).toLocaleString()}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  You have not completed a challenge yet.
                </p>
              )}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}