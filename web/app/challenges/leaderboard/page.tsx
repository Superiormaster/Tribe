"use client";

import AppLink from '@/components/AppLink';
import { useState } from "react";
import { useLeaderboard } from "@/hooks/challenges/useLeaderboard";
import type { LeaderboardPeriod } from "@/types/challenges";

import Leaderboard from "@/components/challenges/leaderboard/Leaderboard";
import LeaderboardTabs from "@/components/challenges/leaderboard/LeaderboardTabs";
import UserRankCard from "@/components/challenges/leaderboard/UserRankCard";
import ChallengeAd from "@/components/challenges/ChallengeAd";

export default function ChallengeLeaderboardPage() {
  const [period, setPeriod] = useState<LeaderboardPeriod>("all_time");

  const {
    leaderboard,
    loading,
    error,
    refetch,
  } = useLeaderboard({
    period,
  });

  return (
    <main className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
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
                  Challenge Leaderboard
                </h1>
              </div>

              <p className="max-w-2xl text-sm leading-6 text-gray-600 dark:text-gray-400 sm:text-base">
                See how Tribe members are performing across challenges.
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

        <div className="mb-6 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <LeaderboardTabs
            period={period}
            onChange={setPeriod}
          />
        </div>

        <div className="mb-6">
          <ChallengeAd />
        </div>

        {error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-950/30">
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
        ) : (
          <>
            {leaderboard?.current_user && (
              <div className="mb-6">
                <UserRankCard
                  rank={leaderboard.current_user.rank}
                  points={leaderboard.current_user.points}
                  wins={leaderboard.current_user.wins}
                  challengesCompleted={
                    leaderboard.current_user.challenges_completed
                  }
                  trbcWon={leaderboard.current_user.trbc_won}
                  streak={leaderboard.current_user.streak}
                />
              </div>
            )}

            <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
              <div className="border-b border-gray-200 px-5 py-4 dark:border-gray-800">
                <h2 className="font-semibold text-gray-900 dark:text-white">
                  {period === "all_time"
                    ? "All-Time"
                    : period === "season"
                      ? "Season"
                      : period === "weekly"
                        ? "Weekly"
                        : "Monthly"}{" "}
                  Rankings
                </h2>

                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Rankings are based on challenge performance.
                </p>
              </div>

              <Leaderboard
                data={
                  leaderboard ?? {
                    period,
                    entries: [],
                    current_user: null,
                  }
                }
                currentUserId={null}
              />
            </div>
          </>
        )}
      </div>
    </main>
  );
}