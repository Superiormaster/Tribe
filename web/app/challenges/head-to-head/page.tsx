"use client";

import { useEffect, useState } from "react";

import { useNavigation } from "@/utils/useNavigation";

import ChallengeAd from "@/components/challenges/ChallengeAd";

import {
  ArrowRight,
  Brain,
  Gamepad2,
  Radio,
  Shuffle,
  Sparkles,
  Trophy,
  Users,
  X,
  BookOpen,
  Clock,
  Coins,
  Target,
  CheckCircle2,
  Bot,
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

  const [showRules, setShowRules] = useState(false);
  const [selectedGameType, setSelectedGameType] =
    useState<HeadToHeadGameType | null>(null);
  
  const selectedGame = selectedGameType
    ? GAME_CONFIG[selectedGameType]
    : null;
  
  const openGameMode = (
    gameType: HeadToHeadGameType
  ) => {
    setSelectedGameType(gameType);
  };
  
  const closeGameMode = () => {
    setSelectedGameType(null);
  };
  
  const openPractice = () => {
    if (!selectedGameType) return;
  
    push(
      `/challenges/head-to-head/practice/create?game_type=${selectedGameType}`
    );
  
    closeGameMode();
  };
  
  const openPublicMatch = () => {
    if (!selectedGameType) return;
  
    push(
      `/challenges/head-to-head/create?game_type=${selectedGameType}`
    );
  
    closeGameMode();
  };

  const openCreatePage = (
    gameType: HeadToHeadGameType,
  ) => {
    push(
      `/challenges/head-to-head/create?game_type=${gameType}`
    );
  };

  // Close modal with Escape key
  useEffect(() => {
    if (!showRules) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowRules(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [showRules]);


  return (
    <main className="min-h-screen bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-white">

      <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-8 sm:px-6 lg:px-8">

        {/* Header */}
        <section className="relative overflow-hidden rounded-3xl border border-gray-200 bg-white px-5 py-8 dark:border-gray-800 dark:bg-gray-900 sm:px-8 sm:py-10">

          <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-indigo-600/10 blur-3xl" />

          <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-purple-600/10 blur-3xl" />

          <div className="relative">

            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">

              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-indigo-600 dark:text-indigo-300">
                <Gamepad2 className="h-4 w-4" />
                Tribe Duels
              </div>

              {/* GAME MODE SELECTION MODAL */}
              {selectedGameType && selectedGame && (
                <div
                  className="fixed inset-0 z-[110] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
                  onClick={closeGameMode}
                >
                  <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="game-mode-title"
                    onClick={(event) => event.stopPropagation()}
                    className="relative w-full max-w-md overflow-hidden rounded-3xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-gray-700 dark:bg-gray-900 sm:p-8"
                  >
                    {/* Close button */}
                    <button
                      type="button"
                      onClick={closeGameMode}
                      aria-label="Close game mode selection"
                      className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 text-gray-500 transition hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-white/50 dark:hover:text-white"
                    >
                      <X className="h-5 w-5" />
                    </button>
              
                    {/* Header */}
                    <div className="text-center">
                      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-indigo-500/20 dark:bg-indigo-500/10 dark:text-indigo-300">
                        {(() => {
                          const Icon = selectedGame.icon;
                          return <Icon className="h-8 w-8" />;
                        })()}
                      </div>
              
                      <p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-300">
                        {selectedGame.title}
                      </p>
              
                      <h2
                        id="game-mode-title"
                        className="mt-2 text-2xl font-bold text-gray-900 dark:text-white"
                      >
                        How do you want to play?
                      </h2>
              
                      <p className="mt-2 text-sm leading-6 text-gray-500 dark:text-white/45">
                        Choose whether to practise against Tribe Bot
                        or compete with another player.
                      </p>
                    </div>
              
                    {/* Practice */}
                    <button
                      type="button"
                      onClick={openPractice}
                      className="group mt-7 flex w-full items-center gap-4 rounded-2xl border border-indigo-200 bg-indigo-50 p-4 text-left transition hover:border-indigo-400 hover:bg-indigo-100 dark:border-indigo-500/20 dark:bg-indigo-500/[0.07] dark:hover:border-indigo-500/50 dark:hover:bg-indigo-500/[0.12]"
                    >
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-950/20">
                        <Bot className="h-6 w-6" />
                      </div>
              
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-gray-900 dark:text-white">
                          Practice with Bot
                        </p>
              
                        <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/45">
                          Improve your skills against Tribe Practice Bot.
                          No entry fee or competitive rewards.
                        </p>
                      </div>
              
                      <ArrowRight className="h-5 w-5 shrink-0 text-indigo-600 transition group-hover:translate-x-1 dark:text-indigo-300" />
                    </button>
              
                    {/* Public match */}
                    <button
                      type="button"
                      onClick={openPublicMatch}
                      className="group mt-3 flex w-full items-center gap-4 rounded-2xl border border-gray-200 bg-gray-50 p-4 text-left transition hover:border-indigo-300 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:hover:border-indigo-500/40 dark:hover:bg-gray-800/80"
                    >
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white text-indigo-600 dark:border-gray-700 dark:bg-gray-900 dark:text-indigo-300">
                        <Users className="h-6 w-6" />
                      </div>
              
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-gray-900 dark:text-white">
                          Play with Someone
                        </p>
              
                        <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/45">
                          Create a public room and compete against
                          another Tribe player.
                        </p>
                      </div>
              
                      <ArrowRight className="h-5 w-5 shrink-0 text-gray-400 transition group-hover:translate-x-1 group-hover:text-indigo-600 dark:text-white/30 dark:group-hover:text-indigo-300" />
                    </button>
              
                    <button
                      type="button"
                      onClick={closeGameMode}
                      className="mt-5 w-full rounded-xl px-4 py-2.5 text-sm font-medium text-gray-500 transition hover:bg-gray-100 dark:text-white/40 dark:hover:bg-gray-800"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* How to Play Button */}
              <button
                type="button"
                onClick={() => setShowRules(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-500/20 dark:bg-indigo-500/10 dark:text-indigo-300 dark:hover:bg-indigo-500/20"
              >
                <BookOpen className="h-4 w-4" />
                How to Play
              </button>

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
                  onClick={() => openGameMode(game.gameType)}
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
                      Choose game mode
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
                  onClick={() => openGameMode("signal")}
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


      {/* HOW TO PLAY MODAL */}
      {showRules && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-6"
          onClick={() => setShowRules(false)}
        >

          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="rules-title"
            onClick={(event) => event.stopPropagation()}
            className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-2xl dark:border-gray-700 dark:bg-gray-900"
          >

            {/* Modal Header */}
            <div className="relative shrink-0 border-b border-gray-200 bg-gradient-to-br from-indigo-50 to-purple-50 px-5 py-5 dark:border-gray-800 dark:from-indigo-500/10 dark:to-purple-500/10 sm:px-7">

              <div className="flex items-start justify-between gap-4">

                <div>
                  <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-300">
                    <BookOpen className="h-4 w-4" />
                    Tribe Duels Guide
                  </div>

                  <h2
                    id="rules-title"
                    className="text-2xl font-bold text-gray-900 dark:text-white"
                  >
                    How to Play
                  </h2>

                  <p className="mt-1 text-sm text-gray-500 dark:text-white/50">
                    Everything you need to know before challenging another player.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowRules(false)}
                  aria-label="Close instructions"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 transition hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-white/60 dark:hover:bg-gray-700"
                >
                  <X className="h-5 w-5" />
                </button>

              </div>
            </div>


            {/* Modal Content */}
            <div className="overflow-y-auto px-5 py-6 sm:px-7">

              {/* Introduction */}
              <div className="mb-7 rounded-2xl border border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-500/20 dark:bg-indigo-500/[0.07]">

                <div className="flex items-start gap-3">
                  <Trophy className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-300" />

                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white">
                      What are Tribe Duels?
                    </h3>

                    <p className="mt-1 text-sm leading-6 text-gray-600 dark:text-white/60">
                      Tribe Duels lets two players compete against each other
                      in a series of quick games. Choose a game, create a public
                      room, set your entry fee and wait for another player to join.
                      Both players compete for the prize pool.
                    </p>
                  </div>
                </div>
              </div>


              {/* SIGNAL */}
              <section className="mb-7">

                <div className="mb-3 flex items-center gap-3">

                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300">
                    <Radio className="h-5 w-5" />
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                      1. Signal
                    </h3>

                    <p className="text-xs text-gray-500 dark:text-white/40">
                      Think fast. Find the answer.
                    </p>
                  </div>

                </div>

                <p className="text-sm leading-6 text-gray-600 dark:text-white/60">
                  Signal is a reasoning puzzle game. You and your opponent
                  receive a puzzle and must figure out the correct answer
                  before time runs out.
                </p>

                <div className="mt-3 space-y-2">

                  <div className="flex items-start gap-2 text-sm text-gray-600 dark:text-white/60">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
                    Solve puzzles involving sequences, patterns, relationships,
                    classification and logical deduction.
                  </div>

                  <div className="flex items-start gap-2 text-sm text-gray-600 dark:text-white/60">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
                    You can request up to three clues to help you solve the puzzle.
                  </div>

                  <div className="flex items-start gap-2 text-sm text-gray-600 dark:text-white/60">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
                    Each clue costs points: the first costs 1 point, the second
                    costs 2 points and the third costs 3 points.
                  </div>

                  <div className="flex items-start gap-2 text-sm text-gray-600 dark:text-white/60">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
                    A correct answer earns up to 10 points, minus the total
                    cost of the clues you used.
                  </div>

                </div>

                <div className="mt-3 rounded-xl bg-gray-50 p-3 dark:bg-gray-800/70">
                  <p className="text-xs font-semibold text-gray-800 dark:text-white">
                    Important
                  </p>

                  <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/50">
                    You get only one final answer submission. An incorrect
                    answer earns zero points, so think carefully before submitting.
                  </p>
                </div>

              </section>


              <div className="mb-7 border-t border-gray-200 dark:border-gray-800" />


              {/* MEMORY */}
              <section className="mb-7">

                <div className="mb-3 flex items-center gap-3">

                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-300">
                    <Brain className="h-5 w-5" />
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                      2. Memory
                    </h3>

                    <p className="text-xs text-gray-500 dark:text-white/40">
                      Observe. Remember. Find the changes.
                    </p>
                  </div>

                </div>

                <p className="text-sm leading-6 text-gray-600 dark:text-white/60">
                  Memory tests how well you can observe and remember details.
                  You are shown a board containing different symbols and colours.
                  Pay close attention because some positions will change.
                </p>

                <div className="mt-3 space-y-2">

                  <div className="flex items-start gap-2 text-sm text-gray-600 dark:text-white/60">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-violet-500" />
                    Study the original board during the observation period.
                  </div>

                  <div className="flex items-start gap-2 text-sm text-gray-600 dark:text-white/60">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-violet-500" />
                    A new board appears with some positions changed.
                  </div>

                  <div className="flex items-start gap-2 text-sm text-gray-600 dark:text-white/60">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-violet-500" />
                    Identify the exact positions where symbols or colours changed.
                  </div>

                  <div className="flex items-start gap-2 text-sm text-gray-600 dark:text-white/60">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-violet-500" />
                    You must submit the exact number of changed positions.
                    Duplicate positions are not allowed.
                  </div>

                </div>

                <div className="mt-3 rounded-xl bg-gray-50 p-3 dark:bg-gray-800/70">

                  <p className="text-xs font-semibold text-gray-800 dark:text-white">
                    Scoring
                  </p>

                  <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/50">
                    You earn 10 points if every changed position is correct.
                    An incomplete or incorrect selection earns zero points.
                    Speed does not give you extra points.
                  </p>

                </div>

              </section>


              <div className="mb-7 border-t border-gray-200 dark:border-gray-800" />


              {/* SHIFT */}
              <section className="mb-7">

                <div className="mb-3 flex items-center gap-3">

                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-50 text-purple-600 dark:bg-purple-500/10 dark:text-purple-300">
                    <Shuffle className="h-5 w-5" />
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                      3. Shift
                    </h3>

                    <p className="text-xs text-gray-500 dark:text-white/40">
                      Make smart decisions. Manage your energy.
                    </p>
                  </div>

                </div>

                <p className="text-sm leading-6 text-gray-600 dark:text-white/60">
                  Shift is a strategic decision-making game. You and your
                  opponent make choices across several turns. Every decision
                  affects your position, energy and potential score.
                </p>

                <div className="mt-3 space-y-3">

                  <div className="rounded-xl border border-gray-200 p-3 dark:border-gray-800">

                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
                      A — Conservative
                    </p>

                    <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/50">
                      A safer move. You gain energy and earn safe points,
                      but your position moves backwards.
                    </p>

                  </div>

                  <div className="rounded-xl border border-gray-200 p-3 dark:border-gray-800">

                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
                      B — Balanced
                    </p>

                    <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/50">
                      Maintain your position and energy. Your points depend
                      on your position and the current pressure.
                    </p>

                  </div>

                  <div className="rounded-xl border border-gray-200 p-3 dark:border-gray-800">

                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
                      C — Aggressive
                    </p>

                    <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/50">
                      Move forward and spend energy. If your advantage is
                      strong enough, you earn a bigger reward. Otherwise,
                      you may earn fewer points.
                    </p>

                  </div>

                </div>

                <div className="mt-3 space-y-2">

                  <div className="flex items-start gap-2 text-sm text-gray-600 dark:text-white/60">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-purple-500" />
                    Each player makes one decision per turn.
                  </div>

                  <div className="flex items-start gap-2 text-sm text-gray-600 dark:text-white/60">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-purple-500" />
                    The game environment changes depending on the choices
                    made by both players.
                  </div>

                  <div className="flex items-start gap-2 text-sm text-gray-600 dark:text-white/60">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-purple-500" />
                    Your final score is the total points earned across all turns.
                  </div>

                </div>

              </section>


              <div className="mb-7 border-t border-gray-200 dark:border-gray-800" />


              {/* MATCH RULES */}
              <section className="mb-7">

                <div className="mb-3 flex items-center gap-2">
                  <Trophy className="h-5 w-5 text-amber-500" />

                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                    How the match is decided
                  </h3>
                </div>

                <div className="space-y-3 text-sm leading-6 text-gray-600 dark:text-white/60">

                  <p>
                    A match consists of a configured number of rounds.
                    Each round produces a winner or a draw.
                  </p>

                  <p>
                    The player who wins the most rounds wins the match.
                    Your total points across different rounds do not determine
                    the overall match winner.
                  </p>

                  <p>
                    If both players win the same number of rounds, the match
                    ends in a draw.
                  </p>

                </div>

              </section>


              {/* TIMEOUT */}
              <section className="mb-7 rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-500/20 dark:bg-amber-500/[0.06]">

                <div className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-amber-600 dark:text-amber-400" />

                  <h3 className="font-semibold text-gray-900 dark:text-white">
                    What happens if time runs out?
                  </h3>
                </div>

                <div className="mt-3 space-y-2 text-xs leading-5 text-gray-600 dark:text-white/60">

                  <p>
                    If a match times out, a winner can only be determined
                    after at least two rounds have been completed.
                  </p>

                  <p>
                    If fewer than two rounds are completed, the match ends
                    without a winner.
                  </p>

                  <p>
                    If at least two rounds are completed, the player with
                    more round wins can still win the match.
                  </p>

                </div>

              </section>


              {/* TRBC SETTLEMENT */}
              <section className="mb-2">

                <div className="mb-3 flex items-center gap-2">
                  <Coins className="h-5 w-5 text-emerald-500" />

                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                    Entry fees and rewards
                  </h3>
                </div>

                <div className="space-y-3">

                  <div className="rounded-xl border border-gray-200 p-3 dark:border-gray-800">

                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
                      Match winner
                    </p>

                    <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/50">
                      The winner receives the entire prize pool, which
                      consists of both players' entry fees.
                    </p>

                  </div>

                  <div className="rounded-xl border border-gray-200 p-3 dark:border-gray-800">

                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
                      Completed draw
                    </p>

                    <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/50">
                      If all planned rounds are completed and the match
                      ends in a draw, each player receives their own
                      entry fee back.
                    </p>

                  </div>

                  <div className="rounded-xl border border-gray-200 p-3 dark:border-gray-800">

                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
                      Timeout without a winner
                    </p>

                    <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/50">
                      If the match times out without producing a winner,
                      neither player receives a refund or the prize pool.
                    </p>

                  </div>

                  <div className="rounded-xl border border-gray-200 p-3 dark:border-gray-800">

                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
                      Room expires before an opponent joins
                    </p>

                    <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/50">
                      If nobody joins your waiting room and it expires,
                      your entry fee is refunded.
                    </p>

                  </div>

                </div>

              </section>


              {/* Final Reminder */}
              <div className="mt-6 rounded-2xl bg-gray-50 p-4 dark:bg-gray-800/70">

                <div className="flex items-start gap-2">

                  <Target className="mt-0.5 h-5 w-5 shrink-0 text-indigo-500" />

                  <p className="text-xs leading-5 text-gray-500 dark:text-white/50">
                    <strong className="text-gray-800 dark:text-white">
                      Play smart.
                    </strong>{" "}
                    Understand the rules, watch your timer and make your
                    decisions carefully. Your performance determines
                    whether you win the round and ultimately the match.
                  </p>

                </div>

              </div>

            </div>


            {/* Modal Footer */}
            <div className="shrink-0 border-t border-gray-200 bg-white px-5 py-4 dark:border-gray-800 dark:bg-gray-900 sm:px-7">

              <button
                type="button"
                onClick={() => setShowRules(false)}
                className="w-full rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500 active:scale-[0.99]"
              >
                Got it, let's play
              </button>

            </div>

          </div>
        </div>
      )}

    </main>
  );
}