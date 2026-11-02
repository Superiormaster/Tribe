"use client";

import AppLink from '@/components/AppLink';
import { useParams } from "next/navigation";
import { useNavigation } from "@/utils/useNavigation"
import { useState } from "react";

import {
  useChallenge,
  useChallengeEntry,
} from "@/hooks/challenges";

import ChallengeHeader from "@/components/challenges/ChallengeHeader";
import ChallengeParticipants from "@/components/challenges/ChallengeParticipants";
import ChallengePrizePool from "@/components/challenges/ChallengePrizePool";
import ChallengeAd from "@/components/challenges/ChallengeAd";

export default function ChallengeEnterPage() {
  const params = useParams();
  const { replace, push } = useNavigation();

  const challengeId = Number(params.id);

  const {
    challenge,
    loading,
    error,
  } = useChallenge(
    Number.isFinite(challengeId) ? challengeId : null
  );

  const {
    enter,
    entering,
    error: entryError,
  } = useChallengeEntry();

  const [confirmed, setConfirmed] = useState(false);

  const handleEnter = async () => {
    if (!challenge || !confirmed || entering) {
      return;
    }

    const entry = await enter(challenge.id);

    if (entry) {
      push(
        `/challenges/${challenge.id}/play?entry=${entry.id}`
      );
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 dark:bg-gray-950">
        <div className="mx-auto max-w-3xl px-4 py-8">
          <div className="h-48 animate-pulse rounded-2xl bg-gray-200 dark:bg-gray-900" />
        </div>
      </main>
    );
  }

  if (error || !challenge) {
    return (
      <main className="min-h-screen bg-gray-50 dark:bg-gray-950">
        <div className="mx-auto max-w-3xl px-4 py-16 text-center">
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">
            Unable to enter challenge
          </h1>

          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            {error ?? "Challenge not found."}
          </p>

          <AppLink
            href="/challenges"
            className="mt-6 inline-block rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white"
          >
            Back to challenges
          </AppLink>
        </div>
      </main>
    );
  }

  const fee = Number(challenge.entry_fee);
  const hasEntryFee = Number.isFinite(fee) && fee > 0;

  const isAvailable =
    challenge.status === "upcoming" ||
    challenge.status === "live";

  return (
    <main className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
        <AppLink
          href={`/challenges/${challenge.id}`}
          className="text-sm font-medium text-gray-500 hover:text-indigo-600 dark:text-gray-400 dark:hover:text-indigo-400"
        >
          ← Back to challenge
        </AppLink>

        <div className="mt-5">
          <ChallengeHeader challenge={challenge} />
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <ChallengePrizePool
            amount={challenge.prize_pool}
            entryFee={challenge.entry_fee}
          />

          <ChallengeParticipants
            current={challenge.active_participants}
            maximum={challenge.max_participants}
          />
        </div>

        <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">
            Before you enter
          </h2>

          <div className="mt-4 space-y-3 text-sm leading-6 text-gray-600 dark:text-gray-400">
            <p>
              Make sure you are ready to complete the challenge
              before starting.
            </p>

            {hasEntryFee ? (
              <p>
                Entering this challenge will deduct{" "}
                <strong className="text-gray-900 dark:text-white">
                  {challenge.entry_fee} TRBC
                </strong>{" "}
                from your available TRBC balance.
              </p>
            ) : (
              <p>
                This challenge has no entry fee.
              </p>
            )}

            <p>
              Your final score and reward are determined after the
              challenge is settled.
            </p>

            <p>
              Voluntary withdrawal is only available before the
              challenge starts.
            </p>
          </div>

          <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-xl border border-gray-200 p-4 dark:border-gray-800">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(event) =>
                setConfirmed(event.target.checked)
              }
              className="mt-1 h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
            />

            <span className="text-sm leading-6 text-gray-700 dark:text-gray-300">
              I understand the entry fee, challenge rules, and
              settlement process.
            </span>
          </label>
        </div>

        <div className="mt-6">
          <ChallengeAd />
        </div>

        {entryError && (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/20 dark:text-red-400">
            {entryError}
          </div>
        )}

        <div className="mt-5">
          {!isAvailable ? (
            <div className="rounded-xl bg-gray-200 px-4 py-3 text-center text-sm font-semibold text-gray-500 dark:bg-gray-800 dark:text-gray-500">
              This challenge is not currently available for entry.
            </div>
          ) : (
            <button
              type="button"
              disabled={!confirmed || entering}
              onClick={() => void handleEnter()}
              className="w-full rounded-xl bg-indigo-600 px-4 py-3.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-indigo-500 dark:hover:bg-indigo-600"
            >
              {entering
                ? "Entering challenge..."
                : hasEntryFee
                  ? `Enter for ${challenge.entry_fee} TRBC`
                  : "Enter challenge"}
            </button>
          )}
        </div>
      </div>
    </main>
  );
}