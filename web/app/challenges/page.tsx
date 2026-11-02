"use client";

import { useMemo, useState } from "react";
import AppLink from '@/components/AppLink';

import {
  useChallenges,
} from "@/hooks/challenges";

import ChallengeCard from "@/components/challenges/ChallengeCard";
import ChallengeFilters from "@/components/challenges/ChallengeFilters";
import ChallengeAd from "@/components/challenges/ChallengeAd";
import { useNavigation } from "@/utils/useNavigation";
import SeasonCard from "@/components/challenges/seasons/SeasonCard";
import { useChallengeSeasons } from "@/hooks/challenges/useChallengeSeasons";

import type {
  ChallengeDifficulty,
  ChallengeType,
} from "@/utils/types/challenges";

export default function ChallengesPage() {
  const [status, setStatus] = useState<
    "all" | "upcoming" | "live"
  >("all");

  const [type, setType] = useState<
    ChallengeType | "all"
  >("all");
  const { push } = useNavigation();

  const {
    seasons,
    loading: seasonsLoading,
  } = useChallengeSeasons();
  
  const featuredSeasons = useMemo(
    () => seasons.slice(0, 2),
    [seasons],
  );

  const [difficulty, setDifficulty] = useState<
    ChallengeDifficulty | "all"
  >("all");

  const {
    challenges,
    loading,
    error,
    refetch,
  } = useChallenges({
    status: status === "all" ? undefined : status,
    type: type === "all" ? undefined : type,
    difficulty:
      difficulty === "all" ? undefined : difficulty,
  });

  const filteredChallenges = useMemo(() => {
    return challenges;
  }, [challenges]);

  return (
    <main className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
              Tribe Challenges
            </p>

            <h1 className="mt-1 text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
              Test your knowledge
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-600 dark:text-gray-400">
              Compete in trivia, football predictions, and other
              challenges to earn points, reputation, and TRBC rewards.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <AppLink
              href="/challenges/leaderboard"
              className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:border-indigo-300 hover:text-indigo-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300 dark:hover:border-indigo-600 dark:hover:text-indigo-400"
            >
              Leaderboard
            </AppLink>

            <AppLink
              href="/challenges/stats"
              className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600"
            >
              My stats
            </AppLink>
          </div>
        </div>

        {/* Filters */}
        <div className="mt-8">
          <ChallengeFilters
            status={status}
            type={type}
            difficulty={difficulty}
            onStatusChange={setStatus}
            onTypeChange={setType}
            onDifficultyChange={setDifficulty}
          />
        </div>

        {/* Quick categories */}
        <div className="mt-6 flex gap-2 overflow-x-auto pb-1">
          <AppLink
            href="/challenges/football"
            className="shrink-0 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:border-indigo-300 hover:text-indigo-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300 dark:hover:border-indigo-600 dark:hover:text-indigo-400"
          >
            ⚽ Football
          </AppLink>

          <AppLink
            href="/challenges/trivia"
            className="shrink-0 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:border-indigo-300 hover:text-indigo-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300 dark:hover:border-indigo-600 dark:hover:text-indigo-400"
          >
            🧠 Trivia
          </AppLink>

          <AppLink
            href="/challenges/head-to-head"
            className="shrink-0 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:border-indigo-300 hover:text-indigo-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300 dark:hover:border-indigo-600 dark:hover:text-indigo-400"
          >
            ⚔️ Head to Head
          </AppLink>

          <AppLink
            href="/challenges/seasons"
            className="shrink-0 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:border-indigo-300 hover:text-indigo-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300 dark:hover:border-indigo-600 dark:hover:text-indigo-400"
          >
            🏆 Seasons
          </AppLink>
        </div>

        {/* Featured Head-to-Head Seasons — maximum 2 */}
        {!seasonsLoading && featuredSeasons.length > 0 && (
          <section className="mt-10">
            <div className="mb-4 flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-500 dark:text-indigo-400">
                  Head-to-Head
                </p>
        
                <h2 className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
                  Featured Seasons
                </h2>
        
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Join a season and compete for the final TRBC reward pool.
                </p>
              </div>
        
              <AppLink
                href="/challenges/seasons"
                className="shrink-0 text-sm font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
              >
                View all
              </AppLink>
            </div>
        
            <div className="grid gap-4 md:grid-cols-2">
              {featuredSeasons.map((season) => (
                <SeasonCard
                  key={season.id}
                  season={season}
                  onClick={() =>
                    push(`/challenges/seasons/${season.id}`)
                  }
                />
              ))}
            </div>
          </section>
        )}

        <div className="my-8">
          <ChallengeAd minHeight={100} />
        </div>
  
        {/* Challenges */}
        <section className="mt-8">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                Available challenges
              </h2>

              {!loading && (
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  {filteredChallenges.length}{" "}
                  {filteredChallenges.length === 1
                    ? "challenge"
                    : "challenges"}
                </p>
              )}
            </div>

            {error && (
              <button
                type="button"
                onClick={() => void refetch()}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/30"
              >
                Retry
              </button>
            )}
          </div>

          {loading ? (
            <div className="grid gap-4 md:grid-cols-2">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="h-64 animate-pulse rounded-2xl bg-gray-200 dark:bg-gray-900"
                />
              ))}
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center dark:border-red-900/50 dark:bg-red-950/20">
              <p className="font-medium text-red-700 dark:text-red-400">
                {error}
              </p>
            </div>
          ) : filteredChallenges.length === 0 ? (
            <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center dark:border-gray-800 dark:bg-gray-900">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                No challenges match your filters.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredChallenges.map((challenge) => (
                <ChallengeCard
                  key={challenge.id}
                  challenge={challenge}
                />
              ))}
            </div>
          )}
        </section>

        <div className="mt-8">
          <ChallengeAd minHeight={100} />
        </div>
      </div>
    </main>
  );
}