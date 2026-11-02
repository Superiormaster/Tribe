"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Clock3,
  Coins,
  Loader2,
  Swords,
  Trophy,
  Users,
} from "lucide-react";

import { useNavigation } from "@/utils/useNavigation";

import {
  getHeadToHeadChallenge,
  joinHeadToHead,
} from "@/lib/challenges";

import type {
  HeadToHeadGameType,
} from "@/utils/types/challenges";


interface HeadToHeadChallenge {
  id: number;
  title: string;
  slug?: string;
  description?: string;
  challenge_type: string;
  game_type?: HeadToHeadGameType | null;
  difficulty?: string | null;
  status?: string | null;
  entry_fee?: string | number | null;
  prize_pool?: string | number | null;
  max_participants?: number | null;
  min_participants?: number | null;
  starts_at?: string | null;
  ends_at?: string | null;
  duration_seconds?: number | null;
  prize_rules?: unknown;
  participant_count?: number;
}


const GAME_NAMES: Record<HeadToHeadGameType, string> = {
  signal: "Signal",
  memory: "Memory",
  shift: "Shift",
};


const GAME_DESCRIPTIONS: Record<HeadToHeadGameType, string> = {
  signal:
    "Compete head-to-head in Signal and prove who can react and make the right decisions first.",
  memory:
    "Challenge another player in Memory and test your ability to remember and respond accurately.",
  shift:
    "Face another player in Shift and compete through fast strategic decisions.",
};


function formatDate(value?: string | null) {
  if (!value) {
    return "Not specified";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not specified";
  }

  return date.toLocaleString();
}


function formatDuration(seconds?: number | null) {
  if (!seconds || seconds <= 0) {
    return "Varies by game";
  }

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  if (minutes > 0 && remainingSeconds > 0) {
    return `${minutes}m ${remainingSeconds}s`;
  }

  if (minutes > 0) {
    return `${minutes}m`;
  }

  return `${remainingSeconds}s`;
}


function formatAmount(value?: string | number | null) {
  if (value === null || value === undefined) {
    return "0";
  }

  return Number(value).toLocaleString();
}


export default function HeadToHeadChallengePage() {
  const params = useParams();
  const { back, push } = useNavigation();

  const challengeId = useMemo(() => {
    const value = params?.id;

    if (Array.isArray(value)) {
      return value[0];
    }

    return value;
  }, [params]);


  const [challenge, setChallenge] =
    useState<HeadToHeadChallenge | null>(null);

  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState("");


  useEffect(() => {
    if (!challengeId) {
      return;
    }

    const numericChallengeId = Number(challengeId);

    if (
      Number.isNaN(numericChallengeId) ||
      numericChallengeId <= 0
    ) {
      setError("Invalid head-to-head challenge.");
      setLoading(false);
      return;
    }

    let cancelled = false;

    async function loadChallenge() {
      try {
        setLoading(true);
        setError("");

        const data = await getHeadToHeadChallenge(
          numericChallengeId
        );

        if (!cancelled) {
          setChallenge(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load this challenge."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadChallenge();

    return () => {
      cancelled = true;
    };
  }, [challengeId]);


  async function handleJoin() {
    if (!challenge || !challenge.game_type) {
      return;
    }

    try {
      setJoining(true);
      setError("");

      const match = await joinHeadToHead(
        challenge.id
      );

      push(
        `/challenges/head-to-head/match/${match.id}?game=${challenge.game_type}`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to join the head-to-head."
      );
    } finally {
      setJoining(false);
    }
  }


  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 px-4 py-8 text-gray-900 dark:bg-gray-900 dark:text-white">
        <div className="mx-auto max-w-3xl">

          <button
            type="button"
            onClick={() => back()}
            className="mb-6 flex items-center gap-2 text-sm text-gray-500 transition hover:text-gray-900 dark:text-white/60 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>

          <div className="flex min-h-[300px] items-center justify-center rounded-3xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-white/60">
              <Loader2 className="h-5 w-5 animate-spin text-indigo-600 dark:text-indigo-300" />
              Loading challenge...
            </div>
          </div>

        </div>
      </main>
    );
  }


  if (error || !challenge) {
    return (
      <main className="min-h-screen bg-gray-50 px-4 py-8 text-gray-900 dark:bg-gray-900 dark:text-white">
        <div className="mx-auto max-w-3xl">

          <button
            type="button"
            onClick={() => back()}
            className="mb-6 flex items-center gap-2 text-sm text-gray-500 transition hover:text-gray-900 dark:text-white/60 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>

          <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
            <h1 className="text-xl font-semibold text-gray-900 dark:text-white">
              Challenge unavailable
            </h1>

            <p className="mt-2 text-sm text-gray-500 dark:text-white/60">
              {error ||
                "This head-to-head challenge could not be found."}
            </p>
          </div>

        </div>
      </main>
    );
  }


  const gameType = challenge.game_type;

  const gameName = gameType
    ? GAME_NAMES[gameType]
    : "Head to Head";


  const unavailable =
    !gameType ||
    challenge.status === "completed" ||
    challenge.status === "cancelled" ||
    challenge.status === "expired";


  return (
    <main className="min-h-screen bg-gray-50 px-4 py-6 pb-12 text-gray-900 dark:bg-gray-900 dark:text-white">
      <div className="mx-auto max-w-3xl">

        {/* Back */}
        <button
          type="button"
          onClick={() => back()}
          className="mb-6 flex items-center gap-2 text-sm text-gray-500 transition hover:text-gray-900 dark:text-white/60 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>


        <section className="rounded-3xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900 sm:p-8">

          {/* Header */}
          <div className="flex items-start justify-between gap-4">
            <div>

              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-medium text-gray-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white/60">
                <Swords className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-300" />
                Head to Head
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
                {challenge.title}
              </h1>

              <p className="mt-2 text-sm text-gray-400 dark:text-white/40">
                Challenge ID #{challenge.id}
              </p>

            </div>

            {challenge.status && (
              <span className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-medium capitalize text-gray-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white/60">
                {challenge.status.toLowerCase()}
              </span>
            )}
          </div>


          {/* Game */}
          <div className="mt-8 rounded-2xl border border-gray-200 bg-gray-50 p-5 dark:border-gray-700 dark:bg-gray-800">

            <p className="text-xs font-medium uppercase tracking-wider text-gray-400 dark:text-white/50">
              Game
            </p>

            <h2 className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
              {gameName}
            </h2>

            {gameType && (
              <p className="mt-2 text-sm leading-6 text-gray-500 dark:text-white/60">
                {GAME_DESCRIPTIONS[gameType]}
              </p>
            )}

          </div>


          {/* Description */}
          {challenge.description && (
            <div className="mt-6">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
                About this challenge
              </h2>

              <p className="mt-2 text-sm leading-6 text-gray-500 dark:text-white/60">
                {challenge.description}
              </p>
            </div>
          )}


          {/* Information */}
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">

            <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
              <Coins className="h-5 w-5 text-indigo-600 dark:text-indigo-300" />

              <p className="mt-3 text-xs text-gray-400 dark:text-white/50">
                Base Entry
              </p>

              <p className="mt-1 font-semibold text-gray-900 dark:text-white">
                {formatAmount(challenge.entry_fee)} TRBC
              </p>
            </div>


            <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
              <Trophy className="h-5 w-5 text-indigo-600 dark:text-indigo-300" />

              <p className="mt-3 text-xs text-gray-400 dark:text-white/50">
                Prize Pool
              </p>

              <p className="mt-1 font-semibold text-gray-900 dark:text-white">
                {formatAmount(challenge.prize_pool)} TRBC
              </p>
            </div>


            <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
              <Clock3 className="h-5 w-5 text-indigo-600 dark:text-indigo-300" />

              <p className="mt-3 text-xs text-gray-400 dark:text-white/50">
                Duration
              </p>

              <p className="mt-1 font-semibold text-gray-900 dark:text-white">
                {formatDuration(
                  challenge.duration_seconds
                )}
              </p>
            </div>


            <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
              <Users className="h-5 w-5 text-indigo-600 dark:text-indigo-300" />

              <p className="mt-3 text-xs text-gray-400 dark:text-white/50">
                Players
              </p>

              <p className="mt-1 font-semibold text-gray-900 dark:text-white">
                2 players
              </p>
            </div>

          </div>


          {/* Difficulty */}
          {challenge.difficulty && (
            <div className="mt-6 flex items-center justify-between rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 dark:border-gray-700 dark:bg-gray-800">

              <span className="text-sm text-gray-500 dark:text-white/60">
                Difficulty
              </span>

              <span className="text-sm font-semibold capitalize text-gray-900 dark:text-white">
                {challenge.difficulty}
              </span>

            </div>
          )}


          {/* Schedule */}
          <div className="mt-6 space-y-3 rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">

            <div className="flex items-center justify-between gap-4">
              <span className="text-sm text-gray-500 dark:text-white/60">
                Starts
              </span>

              <span className="text-right text-sm font-medium text-gray-900 dark:text-white">
                {formatDate(challenge.starts_at)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-4">
              <span className="text-sm text-gray-500 dark:text-white/60">
                Ends
              </span>

              <span className="text-right text-sm font-medium text-gray-900 dark:text-white">
                {formatDate(challenge.ends_at)}
              </span>
            </div>

          </div>


          {/* Join */}
          <div className="mt-8">

            <button
              type="button"
              onClick={handleJoin}
              disabled={unavailable || joining}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-4 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >

              {joining ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Joining...
                </>
              ) : (
                <>
                  <Swords className="h-5 w-5" />

                  {unavailable
                    ? "Challenge unavailable"
                    : "Join Head to Head"}
                </>
              )}

            </button>


            {!unavailable && !error && (
              <p className="mt-3 text-center text-xs leading-5 text-gray-400 dark:text-white/50">
                Join the current waiting match for this challenge.
              </p>
            )}


            {error && (
              <p className="mt-3 text-center text-xs leading-5 text-red-600 dark:text-red-400">
                {error}
              </p>
            )}

          </div>

        </section>
      </div>
    </main>
  );
}