"use client";

import {
  useCallback,
  useEffect,
  useState,
} from "react";

import { useNavigation } from "@/utils/useNavigation";
import { useSearchParams } from "next/navigation";

import {
  ArrowLeft,
  Brain,
  CheckCircle2,
  Loader2,
  Radio,
  Shuffle,
  Users,
  X,
  Clock3,
} from "lucide-react";

import {
  createHeadToHead,
  getHeadToHeadMatch,
} from "@/lib/challenges/headToHead";

import type {
  HeadToHeadGameType,
  HeadToHeadMatch,
} from "@/utils/types/challenges";


type GameConfig = {
  title: string;
  description: string;
  icon: typeof Radio;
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
  },

  memory: {
    title: "Memory",
    description:
      "Recall patterns and outplay your opponent.",
    icon: Brain,
  },

  shift: {
    title: "Shift",
    description:
      "Read the board. Plan your next move.",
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


const WAITING_ROOM_SECONDS = 10 * 60;


export default function HeadToHeadRoomCreatePage() {
  const { push, replace } = useNavigation();

  const searchParams = useSearchParams();

  const rawGameType = searchParams.get("game_type");

  const gameType = isGameType(
    rawGameType
  )
    ? rawGameType
    : null;

  const game = gameType
    ? GAME_CONFIG[gameType]
    : null;

  const [entryFee, setEntryFee] =
    useState("35");

  const [durationSeconds, setDurationSeconds] =
    useState(180);

  const [creating, setCreating] =
    useState(false);

  const [waiting, setWaiting] =
    useState(false);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [match, setMatch] =
    useState<HeadToHeadMatch | null>(null);
  
  const [difficulty, setDifficulty] =
    useState<"easy" | "medium" | "hard">("medium");

  const getRoomWindow = useCallback(() => {
    const scheduledAt =
      new Date();

    const expiresAt =
      new Date(
        scheduledAt.getTime()
        + WAITING_ROOM_SECONDS * 1000
      );

    return {
      scheduled_at:
        scheduledAt.toISOString(),

      expires_at:
        expiresAt.toISOString(),
    };
  }, []);


  const openMatch = useCallback(
    (matchId: number) => {
      if (!gameType) {
        return;
      }
  
      replace(
        `/challenges/head-to-head/match/${matchId}?game=${gameType}`
      );
    },
    [replace, gameType],
  );


  /*
   * Poll waiting room.
   */
  useEffect(() => {
    if (
      !waiting ||
      !match?.id
    ) {
      return;
    }

    let cancelled = false;

    const checkRoom = async () => {
      try {
        const updated =
          await getHeadToHeadMatch(
            match.id
          );

        if (cancelled) {
          return;
        }

        setMatch(updated);

        if (updated.player_two !== null) {
          openMatch(updated.id);
        }
      } catch (err) {
        if (cancelled) {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Unable to check the room."
        );
      }
    };

    void checkRoom();

    const interval =
      window.setInterval(
        () => {
          void checkRoom();
        },
        3000
      );

    return () => {
      cancelled = true;

      window.clearInterval(
        interval
      );
    };
  }, [
    waiting,
    match?.id,
    openMatch,
  ]);


  /*
   * Create room.
   */
  const handleCreateRoom = async () => {
    if (!gameType || creating) {
      return;
    }

    const amount =
      Number(entryFee);

    if (
      !Number.isFinite(amount)
      || amount <= 0
    ) {
      setError(
        "Enter a valid TRBC entry fee."
      );
      return;
    }

    if (
      durationSeconds !== 180
      && durationSeconds !== 300
    ) {
      setError(
        "Choose a valid match duration."
      );
      return;
    }

    try {
      setCreating(true);
      setError(null);

      const {
        scheduled_at,
        expires_at,
      } = getRoomWindow();

      const created = await createHeadToHead({
        game_type: gameType,
        difficulty,
        entry_fee: amount,
        duration_seconds: durationSeconds,
      });

      setMatch(created);
      setWaiting(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create your room."
      );
    } finally {
      setCreating(false);
    }
  };


  const handleBack = () => {
    if (creating) {
      return;
    }

    push(
      "/challenges/head-to-head"
    );
  };


  /*
   * Invalid route.
   */
  if (
    !game || !gameType
  ) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 px-6 text-gray-900 dark:bg-gray-900 dark:text-white">
        <div className="text-center">
          <p className="text-sm text-gray-500 dark:text-white/50">
            Invalid head-to-head game.
          </p>

          <button
            type="button"
            onClick={() =>
              push(
                "/challenges/head-to-head"
              )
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
            disabled={creating}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 transition hover:bg-gray-50 hover:text-gray-900 disabled:opacity-40 dark:border-gray-700 dark:bg-gray-800 dark:text-white/60 dark:hover:bg-gray-800 dark:hover:text-white"
            aria-label="Go back"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-400 dark:text-white/35">
            Create Room
          </span>

          <div className="w-10" />
        </div>


        {/* Content */}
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
                {waiting
                  ? "Waiting for an opponent"
                  : "Create your room"}
              </h1>

              <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-gray-500 dark:text-white/45">
                {game.description}
              </p>
            </div>


            {/* CREATE FORM */}
            {!waiting && (
              <div className="mt-8 space-y-4">

                {/* Entry fee */}
                <div className="rounded-2xl border border-gray-200 bg-gray-50 p-5 dark:border-gray-700 dark:bg-gray-800">

                  <div className="flex items-center justify-between">

                    <span className="text-sm text-gray-500 dark:text-white/45">
                      Entry fee
                    </span>

                    <span className="text-sm font-semibold text-gray-500 dark:text-white/50">
                      TRBC
                    </span>

                  </div>

                  <div className="mt-3">

                    <input
                      type="number"
                      min="1"
                      step="1"
                      inputMode="numeric"
                      value={entryFee}
                      onChange={(event) =>
                        setEntryFee(
                          event.target.value
                        )
                      }
                      disabled={creating}
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-lg font-bold text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-indigo-400 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:placeholder:text-white/20 dark:focus:border-indigo-500/40"
                      placeholder="Enter TRBC amount"
                    />

                  </div>

                  <p className="mt-2 text-xs leading-5 text-gray-400 dark:text-white/30">
                    Choose how many TRBC another player
                    must pay to join your room.
                  </p>

                </div>


                {/* Entry presets */}
                <div className="flex flex-wrap gap-2">

                  {[10, 25, 35, 50, 100].map(
                    (amount) => (
                      <button
                        key={amount}
                        type="button"
                        onClick={() =>
                          setEntryFee(
                            String(amount)
                          )
                        }
                        disabled={creating}
                        className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                          entryFee ===
                          String(amount)
                            ? "border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-indigo-500/40 dark:bg-indigo-500/15 dark:text-indigo-300"
                            : "border-gray-200 bg-white text-gray-500 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-white/45 dark:hover:bg-gray-800"
                        }`}
                      >
                        {amount} TRBC
                      </button>
                    )
                  )}

                </div>

                {/* Difficulty */}
                <div className="rounded-2xl border border-gray-200 bg-gray-50 p-5 dark:border-gray-700 dark:bg-gray-800">

                  <div>
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
                      Game difficulty
                    </p>

                    <p className="mt-1 text-xs text-gray-400 dark:text-white/30">
                      Choose how challenging your match should be.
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
                            option.value as
                              | "easy"
                              | "medium"
                              | "hard"
                          )
                        }
                        disabled={creating}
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

                  <div className="flex items-center justify-between">

                    <div className="flex items-center gap-3">

                      <Clock3 className="h-5 w-5 text-indigo-600 dark:text-indigo-300" />

                      <div>
                        <p className="text-sm font-semibold text-gray-900 dark:text-white">
                          Match duration
                        </p>

                        <p className="mt-1 text-xs text-gray-400 dark:text-white/30">
                          How long the actual game lasts.
                        </p>
                      </div>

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
                    ].map(
                      (option) => (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() =>
                            setDurationSeconds(
                              option.value
                            )
                          }
                          disabled={creating}
                          className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                            durationSeconds ===
                            option.value
                              ? "border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-indigo-500/40 dark:bg-indigo-500/15 dark:text-indigo-300"
                              : "border-gray-200 bg-white text-gray-500 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-white/45 dark:hover:bg-gray-800"
                          }`}
                        >
                          {option.label}
                        </button>
                      )
                    )}

                  </div>

                </div>


                {/* Room explanation */}
                <div className="rounded-2xl border border-gray-200 bg-gray-50 p-5 dark:border-gray-700 dark:bg-gray-800">

                  <div className="flex items-start gap-3">

                    <Users className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-300" />

                    <div>

                      <p className="text-sm font-semibold text-gray-900 dark:text-white">
                        Public waiting room
                      </p>

                      <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/35">
                        Your room will appear to other
                        players looking for a{" "}
                        {game.title} match. When someone
                        joins, the match becomes ready.
                      </p>

                    </div>

                  </div>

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
                  onClick={
                    handleCreateRoom
                  }
                  disabled={creating}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-950/30 transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {creating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Creating room...
                    </>
                  ) : (
                    <>
                      Create waiting room
                      <Users className="h-4 w-4" />
                    </>
                  )}
                </button>

              </div>
            )}


            {/* WAITING */}
            {waiting && (
              <div className="mt-10 text-center">

                <div className="flex items-center justify-center gap-2">
                  <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-indigo-500 dark:bg-indigo-400" />
                  <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-indigo-500 dark:bg-indigo-400 [animation-delay:150ms]" />
                  <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-indigo-500 dark:bg-indigo-400 [animation-delay:300ms]" />
                </div>

                <div className="mt-6 flex items-center justify-center gap-2 text-sm text-gray-500 dark:text-white/50">
                  <Loader2 className="h-4 w-4 animate-spin text-indigo-600 dark:text-indigo-300" />
                  Waiting for another player...
                </div>


                <div className="mx-auto mt-8 max-w-sm rounded-2xl border border-gray-200 bg-gray-50 px-4 py-4 dark:border-gray-700 dark:bg-gray-800">

                  <div className="flex items-center justify-center gap-2 text-xs text-gray-500 dark:text-white/40">

                    <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />

                    Room created

                  </div>


                  {match?.entry_fee && (
                    <p className="mt-2 text-xs text-gray-400 dark:text-white/25">
                      Entry:{" "}
                      {match.entry_fee} TRBC
                    </p>
                  )}


                  <p className="mt-2 text-xs text-gray-400 dark:text-white/25">
                    Duration:{" "}
                    {durationSeconds === 180
                      ? "3 minutes"
                      : "5 minutes"}
                  </p>

                </div>


                {error && (
                  <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-left dark:border-red-500/20 dark:bg-red-500/[0.06]">
                    <p className="text-sm text-red-600 dark:text-red-300">
                      {error}
                    </p>
                  </div>
                )}


                <button
                  type="button"
                  onClick={() =>
                    push(
                      "/challenges/head-to-head"
                    )
                  }
                  disabled={loading}
                  className="mx-auto mt-8 flex w-full max-w-xs items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white px-5 py-3 text-sm font-medium text-gray-500 transition hover:bg-gray-50 hover:text-gray-900 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-white/60 dark:hover:bg-gray-800 dark:hover:text-white"
                >
                  <X className="h-4 w-4" />
                  Leave room
                </button>

                <p className="mt-6 text-xs leading-5 text-gray-400 dark:text-white/20">
                  Your room is visible to other players
                  while it is waiting for an opponent.
                </p>

              </div>
            )}

          </div>
        </div>
      </div>
    </main>
  );
}