"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import { useNavigation } from "@/utils/useNavigation";

import ChallengeAd from "@/components/challenges/ChallengeAd";

import {
  ArrowRight,
  Brain,
  Gamepad2,
  Loader2,
  Radio,
  Shuffle,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";

import type {
  HeadToHeadGameType,
} from "@/utils/types/challenges";


type GameConfig = {
  title: string;
  description: string;
  icon: typeof Radio;
  accent: string;
};


const GAME_CONFIG: Record<
  HeadToHeadGameType,
  GameConfig
> = {
  signal: {
    title: "Signal",
    description:
      "Reaction, timing and pattern recognition.",
    icon: Radio,
    accent:
      "from-indigo-500/20 to-indigo-500/5",
  },

  memory: {
    title: "Memory",
    description:
      "Recall patterns and outplay your opponent.",
    icon: Brain,
    accent:
      "from-violet-500/20 to-violet-500/5",
  },

  shift: {
    title: "Shift",
    description:
      "Read the board. Plan your next move.",
    icon: Shuffle,
    accent:
      "from-purple-500/20 to-purple-500/5",
  },
};

const games = (
  Object.entries(GAME_CONFIG) as [
    HeadToHeadGameType,
    GameConfig,
  ][]
).map(([gameType, config]) => ({
  gameType,
  title: config.title,
  description: config.description,
  icon: config.icon,
  accent: config.accent,
}));

export default function HeadToHeadPage() {
  const { push } = useNavigation();

  const openCreatePage = (
    gameType: HeadToHeadGameType,
  ) => {
    push(
      `/challenges/head-to-head/create?game_type=${gameType}`
    );
  };

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-white">
      <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-8 sm:px-6 lg:px-8">

        {/* Header */}
        <section className="relative overflow-hidden rounded-3xl border border-gray-200 bg-white px-5 py-8 dark:border-gray-800 dark:bg-gray-900 sm:px-8 sm:py-10">

          <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-indigo-600/10 blur-3xl" />

          <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-purple-600/10 blur-3xl" />

          <div className="relative">

            <div className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-indigo-600 dark:text-indigo-300">
              <Gamepad2 className="h-4 w-4" />
              Tribe Duels
            </div>

            <h1 className="max-w-2xl text-3xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-5xl">
              Choose your battlefield.
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-6 text-gray-500 dark:text-white/50 sm:text-base">
              Challenge another player in a fast head-to-head match.
              Choose your game, create your room and wait for an opponent.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">

              <div className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white/60">
                <Users className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-300" />
                Public waiting rooms
              </div>

              <div className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white/60">
                <Trophy className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-300" />
                Head-to-head
              </div>

            </div>
          </div>
        </section>


        <div className="my-6">
          <ChallengeAd />
        </div>


        {/* Games */}
        <section className="mt-8">

          <div className="mb-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-400 dark:text-white/35">
              Choose a game
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {games.map((game) => {
              const Icon = game.icon;
          
              return (
                <button
                  key={game.gameType}
                  type="button"
                  onClick={() => openCreatePage(game.gameType)}
                  className="group relative overflow-hidden rounded-3xl border border-gray-200 bg-white p-5 text-left transition duration-300 hover:-translate-y-1 hover:border-indigo-300 hover:bg-gray-50 active:translate-y-0 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-indigo-500/30 dark:hover:bg-gray-800"
                >
                  <div
                    className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${game.accent} opacity-70`}
                  />
          
                  <div className="relative">
                    <div className="flex items-start justify-between">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-indigo-500/20 dark:bg-indigo-500/10 dark:text-indigo-300">
                        <Icon className="h-6 w-6" />
                      </div>
          
                      <ArrowRight className="h-5 w-5 text-gray-300 transition group-hover:translate-x-1 group-hover:text-indigo-600 dark:text-white/20 dark:group-hover:text-indigo-300" />
                    </div>
          
                    <h2 className="mt-6 text-xl font-semibold text-gray-900 dark:text-white">
                      {game.title}
                    </h2>
          
                    <p className="mt-2 min-h-[48px] text-sm leading-6 text-gray-500 dark:text-white/45">
                      {game.description}
                    </p>
          
                    <div className="mt-5 flex items-center gap-2 text-sm font-medium text-indigo-600 dark:text-indigo-300">
                      Create a room
                      <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

        </section>


        <div className="my-6">
          <ChallengeAd />
        </div>


        {/* Create room */}
        {games.length > 0 && (
          <section className="mt-8">

            <div className="relative overflow-hidden rounded-3xl border border-indigo-200 bg-gradient-to-br from-indigo-50 via-white to-purple-50 p-6 dark:border-indigo-500/20 dark:from-indigo-500/[0.09] dark:via-gray-900 dark:to-purple-500/[0.06] sm:p-8">

              <div className="pointer-events-none absolute right-0 top-0 h-48 w-48 rounded-full bg-indigo-500/10 blur-3xl" />

              <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">

                <div>

                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-indigo-600 dark:text-indigo-300">
                    <Sparkles className="h-4 w-4" />
                    Create a room
                  </div>

                  <h2 className="mt-3 text-2xl font-bold text-gray-900 dark:text-white">
                    Ready for a challenge?
                  </h2>

                  <p className="mt-2 max-w-lg text-sm leading-6 text-gray-500 dark:text-white/45">
                    Choose a game, review the entry fee and create a public
                    waiting room for another player to join.
                  </p>

                </div>
  
                <button
                  type="button"
                  onClick={() => openCreatePage("signal")}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-950/30 transition hover:bg-indigo-500 active:scale-[0.98]"
                >
                  Create a room
                  <ArrowRight className="h-4 w-4" />
                </button>

              </div>
            </div>
          </section>
        )}

      </div>
    </main>
  );
}