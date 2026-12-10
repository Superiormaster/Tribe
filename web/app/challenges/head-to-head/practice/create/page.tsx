"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";

import { useNavigation } from "@/utils/useNavigation";

import {
  ArrowLeft,
  Brain,
  Clock3,
  Loader2,
  Radio,
  Shuffle,
  Bot,
} from "lucide-react";

import { usePracticeMatch } from "@/hooks/challenges/usePracticeMatch";

import type {
  HeadToHeadGameType,
} from "@/utils/types/challenges";

import type {
  PracticeDifficulty,
  PracticeDuration,
} from "@/lib/challenges/practice";

type GameConfig = {
  title: string;
  description: string;
  icon: typeof Radio;
};

const GAME_CONFIG: Record<HeadToHeadGameType, GameConfig> = {
  signal: {
    title: "Signal",
    description: "Reaction, timing and pattern recognition.",
    icon: Radio,
  },

  memory: {
    title: "Memory",
    description: "Recall patterns and improve your memory.",
    icon: Brain,
  },

  shift: {
    title: "Shift",
    description: "Read the board and plan your next move.",
    icon: Shuffle,
  },
};

function isGameType(
  value: string | null
): value is HeadToHeadGameType {
  return (
    value === "signal" ||
    value === "memory" ||
    value === "shift"
  );
}

export default function PracticeCreatePage() {
  const { push, replace } = useNavigation();
  const searchParams = useSearchParams();

  const rawGameType = searchParams.get("game_type");

  const gameType = isGameType(rawGameType)
    ? rawGameType
    : null;

  const game = gameType
    ? GAME_CONFIG[gameType]
    : null;

  const [difficulty, setDifficulty] =
    useState<PracticeDifficulty>("medium");

  const [durationSeconds, setDurationSeconds] =
    useState<PracticeDuration>(180);

  const {
    create,
    loading,
    error,
  } = usePracticeMatch({
    enabled: false,
  });

  const handleCreatePractice = async () => {
    if (!gameType || loading) {
      return;
    }

    const created = await create({
      game_type: gameType,
      difficulty,
      duration_seconds: durationSeconds,
    });

    if (!created) {
      return;
    }

    // Practice matches start automatically.
    // No waiting room or opponent matchmaking.
    replace(
      `/challenges/head-to-head/practice/match/${created.id}?game=${gameType}`
    );
  };

  const handleBack = () => {
    if (loading) {
      return;
    }

    push("/challenges/head-to-head");
  };

  if (!game || !gameType) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 px-6 text-gray-900 dark:bg-gray-900 dark:text-white">
        <div className="text-center">
          <p className="text-sm text-gray-500 dark:text-white/50">
            Invalid practice game.
          </p>

          <button
            type="button"
            onClick={() =>
              push("/challenges/head-to-head")
            }
            className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500"
          >
            Back to Head-to-Head
          </button>
        </div>
      </main>
    );
  }

  const Icon = game.icon;

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-white">
      <div className="mx-auto flex min-h-screen w-full max-w-2xl flex-col px-4 py-6 sm:px-6">

        {/* Top bar */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={handleBack}
            disabled={loading}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 transition hover:bg-gray-50 hover:text-gray-900 disabled:opacity-40 dark:border-gray-700 dark:bg-gray-800 dark:text-white/60 dark:hover:text-white"
            aria-label="Go back"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-400 dark:text-white/35">
            Practice Mode
          </span>

          <div className="w-10" />
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full overflow-hidden rounded-3xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900 sm:p-10">

            {/* Header */}
            <div className="text-center">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl border border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-indigo-500/20 dark:bg-indigo-500/10 dark:text-indigo-300">
                <Icon className="h-9 w-9" />
              </div>

              <p className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-indigo-600 dark:text-indigo-300">
                {game.title}
              </p>

              <h1 className="mt-2 text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
                Practice with Tribe Bot
              </h1>

              <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-gray-500 dark:text-white/45">
                {game.description}
              </p>
            </div>

            <div className="mt-8 space-y-5">

              {/* Bot information */}
              <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-5 dark:border-indigo-500/20 dark:bg-indigo-500/[0.07]">
                <div className="flex items-start gap-3">
                  <Bot className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-300" />

                  <div>
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
                      Play against Tribe Practice Bot
                    </p>

                    <p className="mt-1 text-xs leading-5 text-gray-600 dark:text-white/45">
                      Start immediately and improve your skills
                      against an automated opponent. No other
                      player needs to join.
                    </p>
                  </div>
                </div>
              </div>

              {/* Difficulty */}
              <div className="rounded-2xl border border-gray-200 bg-gray-50 p-5 dark:border-gray-700 dark:bg-gray-800">
                <div>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">
                    Game difficulty
                  </p>

                  <p className="mt-1 text-xs text-gray-400 dark:text-white/30">
                    Choose the bot's difficulty level.
                  </p>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2">
                  {[
                    {
                      value: "easy",
                      label: "Easy",
                      description: "Relaxed",
                    },
                    {
                      value: "medium",
                      label: "Medium",
                      description: "Balanced",
                    },
                    {
                      value: "hard",
                      label: "Hard",
                      description: "Advanced",
                    },
                  ].map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() =>
                        setDifficulty(
                          option.value as PracticeDifficulty
                        )
                      }
                      disabled={loading}
                      className={`rounded-xl border px-2 py-3 text-center transition ${
                        difficulty === option.value
                          ? "border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-indigo-500/40 dark:bg-indigo-500/15 dark:text-indigo-300"
                          : "border-gray-200 bg-white text-gray-500 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-white/45 dark:hover:bg-gray-800"
                      }`}
                    >
                      <span className="block text-sm font-semibold">
                        {option.label}
                      </span>

                      <span className="mt-1 block text-[10px]">
                        {option.description}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Duration */}
              <div className="rounded-2xl border border-gray-200 bg-gray-50 p-5 dark:border-gray-700 dark:bg-gray-800">
                <div className="flex items-center gap-3">
                  <Clock3 className="h-5 w-5 text-indigo-600 dark:text-indigo-300" />

                  <div>
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
                      Match duration
                    </p>

                    <p className="mt-1 text-xs text-gray-400 dark:text-white/30">
                      Choose how long your practice session lasts.
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  {[
                    {
                      value: 180,
                      label: "3 minutes",
                    },
                    {
                      value: 300,
                      label: "5 minutes",
                    },
                  ].map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() =>
                        setDurationSeconds(
                          option.value as PracticeDuration
                        )
                      }
                      disabled={loading}
                      className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                        durationSeconds === option.value
                          ? "border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-indigo-500/40 dark:bg-indigo-500/15 dark:text-indigo-300"
                          : "border-gray-200 bg-white text-gray-500 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-white/45 dark:hover:bg-gray-800"
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Practice rules */}
              <div className="rounded-2xl border border-gray-200 bg-gray-50 p-5 dark:border-gray-700 dark:bg-gray-800">
                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                  Practice mode
                </p>

                <ul className="mt-3 space-y-2 text-xs leading-5 text-gray-500 dark:text-white/40">
                  <li>• Your match starts immediately.</li>
                  <li>• No TRBC entry fee is required.</li>
                  <li>• No competitive rewards or rankings.</li>
                  <li>• You can focus on improving your skills.</li>
                </ul>
              </div>

              {/* Error */}
              {error && (
                <div className="rounded-2xl border border-red-200 bg-red-50 p-4 dark:border-red-500/20 dark:bg-red-500/[0.06]">
                  <p className="text-sm text-red-600 dark:text-red-300">
                    {error}
                  </p>
                </div>
              )}

              {/* Create */}
              <button
                type="button"
                onClick={handleCreatePractice}
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-950/30 transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Starting practice...
                  </>
                ) : (
                  <>
                    Start Practice
                    <Bot className="h-4 w-4" />
                  </>
                )}
              </button>

            </div>
          </div>
        </div>
      </div>
    </main>
  );
}