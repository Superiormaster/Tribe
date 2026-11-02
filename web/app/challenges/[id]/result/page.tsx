"use client";

import AppLink from '@/components/AppLink';
import { useParams, useSearchParams } from "next/navigation";

import {
  useChallenge,
  useChallengeResult,
} from "@/hooks/challenges";

import {
  ChallengeAd,
  ChallengeHeader,
} from "@/components/challenges";

import {
  ChallengeResultCard,
  ScoreSummary,
  RankCard,
  RewardCard,
} from "@/components/challenges/results";

export default function ChallengeResultPage() {
  const params = useParams();
  const searchParams = useSearchParams();

  const challengeId = Number(params.id);
  const resultId = Number(searchParams.get("result"));

  const validChallengeId = Number.isFinite(challengeId)
    ? challengeId
    : null;

  const validResultId = Number.isFinite(resultId)
    ? resultId
    : null;

  const {
    challenge,
    loading: challengeLoading,
  } = useChallenge(validChallengeId);

  const {
    result,
    loading: resultLoading,
    error,
    refetch,
  } = useChallengeResult({
    resultId: validResultId,
  });

  const loading =
    challengeLoading || resultLoading;

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 dark:bg-gray-950">
        <div className="mx-auto max-w-3xl px-4 py-8">
          <div className="h-40 animate-pulse rounded-2xl bg-gray-200 dark:bg-gray-900" />

          <div className="mt-5 h-64 animate-pulse rounded-2xl bg-gray-200 dark:bg-gray-900" />
        </div>
      </main>
    );
  }

  if (error || !result) {
    return (
      <main className="min-h-screen bg-gray-50 dark:bg-gray-950">
        <div className="mx-auto max-w-3xl px-4 py-16 text-center">
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">
            Result unavailable
          </h1>

          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            {error ?? "This challenge result could not be loaded."}
          </p>

          <div className="mt-6 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => void refetch()}
              className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white"
            >
              Try again
            </button>

            <AppLink
              href="/challenges"
              className="rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-semibold text-gray-700 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300"
            >
              Challenges
            </AppLink>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
        {challenge && (
          <>
            <AppLink
              href={`/challenges/${challenge.id}`}
              className="text-sm font-medium text-gray-500 hover:text-indigo-600 dark:text-gray-400 dark:hover:text-indigo-400"
            >
              ← Back to challenge
            </AppLink>

            <div className="mt-5">
              <ChallengeHeader challenge={challenge} />
            </div>
          </>
        )}

        <div className="mt-5">
          <ChallengeResultCard result={result} />
        </div>

        <div className="mt-5">
          <ScoreSummary
            score={result.score}
            rank={result.rank}
            reputationPoints={result.reputation_points}
          />
        </div>

        <div className="mt-5">
          <RankCard
            rank={result.rank}
          />
        </div>

        <div className="mt-6">
          <ChallengeAd />
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <AppLink
            href="/challenges"
            className="flex-1 rounded-xl bg-indigo-600 px-4 py-3 text-center text-sm font-semibold text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600"
          >
            Find another challenge
          </AppLink>

          <AppLink
            href="/challenges/stats"
            className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-3 text-center text-sm font-semibold text-gray-700 hover:border-indigo-300 hover:text-indigo-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300 dark:hover:border-indigo-600 dark:hover:text-indigo-400"
          >
            View my stats
          </AppLink>
        </div>
      </div>
    </main>
  );
}