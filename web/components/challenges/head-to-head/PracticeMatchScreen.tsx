"use client";

import {
  useCallback,
  useMemo,
} from "react";

import {
  ArrowLeft,
  Bot,
  Loader2,
  AlertCircle,
  Trophy,
} from "lucide-react";

import { usePracticeMatch } from "@/hooks/challenges/usePracticeMatch";

import MemoryGame from "./MemoryGame";
import ShiftGame from "./ShiftGame";
import SignalGame from "./SignalGame";

import H2HRound from "./H2HRound";

import type {
  MemoryGameState,
} from "./MemoryGame";

import type {
  SignalAction,
  SignalGameState,
} from "./SignalGame";

import type {
  HeadToHeadRoundWithGameState,
} from "@/utils/types/challenges";

import type {
  HeadToHeadGameType,
} from "@/utils/types/challenges";

type ShiftChoice = "A" | "B" | "C";

type ShiftGameState = {
  version: number;
  game: "shift";
  difficulty: "easy" | "medium" | "hard";
  phase: "decision" | "completed" | "expired";
  current_turn: number;
  total_turns: number;
  choices: ShiftChoice[];

  your_state: {
    score: string;
    position: number;
    energy: number;
    current_turn: number;
    submitted: boolean;
  };

  environment: {
    pressure: number;
    volatility: number;
    safe_points: number;
    risk_bonus: number;
  };

  history?: Array<{
    turn: number;
    choice: ShiftChoice;
    points: string;
    score_after: string;
    position_after: number;
    energy_after: number;
  }>;

  winner_id?: string | number | null;
};

interface PracticeMatchScreenProps {
  matchId: number;
  currentUserId: number;
  onBack?: () => void;
  onContinue?: () => void;
  onPlayAgain?: () => void;
}

function LoadingState() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="text-center">
        <Loader2 className="mx-auto h-7 w-7 animate-spin text-indigo-600 dark:text-indigo-300" />

        <p className="mt-4 text-sm font-medium text-gray-500 dark:text-white/50">
          Loading practice match...
        </p>
      </div>
    </div>
  );
}

function ErrorState({
  message,
  onRetry,
  onBack,
}: {
  message: string;
  onRetry: () => void;
  onBack?: () => void;
}) {
  return (
    <div className="flex min-h-[50vh] items-center justify-center px-4">
      <div className="w-full max-w-md rounded-3xl border border-red-200 bg-white p-6 text-center dark:border-red-400/10 dark:bg-gray-900">
        <AlertCircle className="mx-auto h-7 w-7 text-red-500" />

        <h2 className="mt-4 text-sm font-semibold text-gray-900 dark:text-white">
          Unable to load practice match
        </h2>

        <p className="mt-2 text-xs leading-5 text-gray-500 dark:text-white/40">
          {message}
        </p>

        <div className="mt-5 flex justify-center gap-3">
          <button
            type="button"
            onClick={onRetry}
            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-500"
          >
            Try again
          </button>

          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="rounded-xl border border-gray-200 px-5 py-2.5 text-xs font-semibold text-gray-600 dark:border-gray-700 dark:text-white/70"
            >
              Go back
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PracticeMatchScreen({
  matchId,
  currentUserId,
  onBack,
  onContinue,
  onPlayAgain,
}: PracticeMatchScreenProps) {
  const {
    match,
    loading,
    submitting,
    error,
    submitAction,
    refetch,
  } = usePracticeMatch({
    matchId,
    enabled: true,
  });

  const activeRound = match?.round ?? null;

  const gameType: HeadToHeadGameType | null =
    activeRound?.round_type ??
    match?.game_type ??
    null;

  const gameState = activeRound?.game_state ?? null;

  const isCompleted = Boolean(
    match &&
      [
        "completed",
        "expired",
        "cancelled",
      ].includes(match.status)
  );

  const isLive = match?.status === "live";

  const playerName =
    match?.player_one?.username ?? "You";

  const botName =
    match?.opponent?.username ?? "Tribe Bot";

  const playerScore =
    match?.player_one_score ?? "0";

  const botScore =
    match?.player_two_score ?? "0";

  const winnerIsPlayer =
    match?.winner_id != null &&
    Number(match.winner_id) === currentUserId;

  const winnerIsBot =
    match?.winner_id != null &&
    Number(match.winner_id) !== currentUserId;
  
  const winnerUsername =
    match?.winner_id == null
      ? null
      : Number(match.winner_id) === currentUserId
        ? match.player_one?.username
        : match.opponent?.username;

  const sendGameAction = useCallback(
    async (
      action: string,
      value: Record<string, unknown> = {}
    ) => {
      if (!activeRound) {
        throw new Error("There is no active practice round.");
      }

      if (submitting) {
        return null;
      }

      const response = await submitAction({
        roundId: activeRound.id,
        action,
        value,
      });

      if (!response) {
        throw new Error(
          "Your action could not be submitted. Please try again."
        );
      }

      return response;
    },
    [
      activeRound,
      submitting,
      submitAction,
    ]
  );

  /**
   * Memory
   *
   * Backend action:
   * action = "select"
   * value = { positions: [0, 3] }
   */
  const handleMemorySubmit = useCallback(
    async (positions: number[]) => {
      return sendGameAction("select", {
        positions,
      });
    },
    [sendGameAction]
  );

  /**
   * Shift
   *
   * Backend action:
   * action = "select"
   * value = { choice: "A" }
   */
  const handleShiftSubmit = useCallback(
    async (choice: ShiftChoice) => {
      return sendGameAction("select", {
        choice,
      });
    },
    [sendGameAction]
  );

  /**
   * Signal
   *
   * The existing SignalGame component supplies
   * its action and corresponding value.
   */
  const handleSignalAction = useCallback(
    async (
      action: SignalAction["action"],
      value: SignalAction["value"]
    ) => {
      return sendGameAction(
        action,
        value as Record<string, unknown>
      );
    },
    [sendGameAction]
  );

  /**
   * Practice rounds do not use public heartbeat.
   * Refresh the practice endpoint when the timer expires.
   */
  const handleRoundExpire = useCallback(async () => {
    await refetch();
  }, [refetch]);

  const renderGame = () => {
    if (!activeRound || !gameType) {
      return null;
    }

    if (!gameState) {
      return (
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-500/20 dark:bg-amber-500/10">
          <p className="text-sm font-semibold text-amber-800 dark:text-amber-200">
            Game state unavailable
          </p>

          <p className="mt-2 text-xs leading-5 text-amber-700 dark:text-amber-300/70">
            The practice match has not returned a game state
            for this round.
          </p>

          <button
            type="button"
            onClick={() => void refetch()}
            className="mt-4 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white"
          >
            Refresh match
          </button>
        </section>
      );
    }

    const gameDisabled =
      submitting ||
      activeRound.status !== "active" ||
      !isLive;

    switch (gameType) {
      case "memory":
        return (
          <MemoryGame
            gameState={
              gameState as MemoryGameState
            }
            disabled={gameDisabled}
            submitting={submitting}
            onSubmit={handleMemorySubmit}
          />
        );

      case "shift":
        return (
          <ShiftGame
            gameState={
              gameState as ShiftGameState
            }
            disabled={gameDisabled}
            submitting={submitting}
            onMove={handleShiftSubmit}
          />
        );

      case "signal":
        return (
          <SignalGame
            gameState={
              gameState as SignalGameState
            }
            disabled={gameDisabled}
            submitting={submitting}
            onAction={handleSignalAction}
          />
        );

      default:
        return (
          <p className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-700 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300">
            Unsupported practice game.
          </p>
        );
    }
  };

  if (loading && !match) {
    return <LoadingState />;
  }

  if (error && !match) {
    return (
      <ErrorState
        message={error}
        onRetry={() => void refetch()}
        onBack={onBack}
      />
    );
  }

  if (!match) {
    return (
      <ErrorState
        message="This practice match could not be found."
        onRetry={() => void refetch()}
        onBack={onBack}
      />
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 px-3 py-4 text-gray-900 dark:bg-gray-900 dark:text-white sm:px-5 sm:py-6">
      <div className="mx-auto w-full max-w-5xl space-y-4">

        {/* Header */}
        <header className="flex items-center justify-between rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center gap-3">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 text-gray-500 transition hover:bg-gray-50 dark:border-gray-700 dark:text-white/60 dark:hover:bg-gray-800"
                aria-label="Back"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
            )}

            <div>
              <p className="text-sm font-bold text-gray-900 dark:text-white">
                Head-to-Head Practice
              </p>

              <p className="mt-1 text-[11px] text-gray-400 dark:text-white/35">
                Match #{match.id}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-2 text-[11px] font-semibold text-indigo-600 dark:border-indigo-500/20 dark:bg-indigo-500/10 dark:text-indigo-300">
            <Bot className="h-4 w-4" />
            Practice
          </div>
        </header>

        {/* Scoreboard */}
        <section className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900 sm:p-6">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">

            {/* Player */}
            <div className="min-w-0 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center overflow-hidden rounded-2xl bg-indigo-50 dark:bg-indigo-500/10">
                {match.player_one.avatar_url ? (
                  <img
                    src={match.player_one.avatar_url}
                    alt={playerName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="text-lg font-bold text-indigo-600 dark:text-indigo-300">
                    {playerName.charAt(0).toUpperCase()}
                  </span>
                )}
              </div>

              <p className="mt-2 truncate text-sm font-semibold text-gray-900 dark:text-white">
                {playerName}
              </p>

              <p className="mt-1 text-[10px] font-medium uppercase tracking-wider text-indigo-500">
                You
              </p>

              <p className="mt-3 text-2xl font-bold text-gray-900 dark:text-white">
                {playerScore}
              </p>
            </div>

            {/* VS */}
            <div className="text-center">
              <p className="text-xs font-bold text-gray-300 dark:text-white/25">
                VS
              </p>
            </div>

            {/* Bot */}
            <div className="min-w-0 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center overflow-hidden rounded-2xl bg-gray-100 dark:bg-gray-800">
                {match.opponent.avatar_url ? (
                  <img
                    src={match.opponent.avatar_url}
                    alt={botName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Bot className="h-6 w-6 text-gray-500" />
                )}
              </div>

              <p className="mt-2 truncate text-sm font-semibold text-gray-900 dark:text-white">
                {botName}
              </p>

              <p className="mt-1 text-[10px] font-medium uppercase tracking-wider text-gray-400">
                Practice Bot
              </p>

              <p className="mt-3 text-2xl font-bold text-gray-900 dark:text-white">
                {botScore}
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2 border-t border-gray-100 pt-4 text-[11px] text-gray-400 dark:border-gray-800 dark:text-white/35">
            <span>
              {match.game_type.toUpperCase()}
            </span>

            <span>•</span>

            <span>
              {match.difficulty.toUpperCase()}
            </span>

            <span>•</span>

            <span>
              {Math.floor(match.duration_seconds / 60)} minutes
            </span>

            <span>•</span>

            <span>
              Round {match.current_round} of {match.total_rounds}
            </span>
          </div>
        </section>

        {/* Active game */}
        {!isCompleted && activeRound && (
          <H2HRound
            round={
              activeRound as unknown as HeadToHeadRoundWithGameState
            }
            gameType={gameType}
            onExpire={handleRoundExpire}
            game={renderGame()}
          />
        )}

        {/* No active round */}
        {!isCompleted && !activeRound && (
          <section className="rounded-3xl border border-gray-200 bg-white p-8 text-center dark:border-gray-800 dark:bg-gray-900">
            <Loader2 className="mx-auto h-6 w-6 animate-spin text-indigo-600 dark:text-indigo-300" />

            <p className="mt-3 text-sm font-semibold text-gray-900 dark:text-white">
              Synchronizing practice match
            </p>

            <p className="mt-1 text-xs text-gray-400 dark:text-white/40">
              Waiting for the next round.
            </p>

            <button
              type="button"
              onClick={() => void refetch()}
              className="mt-4 rounded-xl border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-600 dark:border-gray-700 dark:text-white/60"
            >
              Refresh match
            </button>
          </section>
        )}

        {/* Match result */}
        {isCompleted && (
          <section className="rounded-3xl border border-gray-200 bg-white p-6 text-center dark:border-gray-800 dark:bg-gray-900 sm:p-8">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300">
              <Trophy className="h-8 w-8" />
            </div>

            <h2 className="mt-5 text-xl font-bold text-gray-900 dark:text-white">
              {winnerUsername
                ? `${winnerUsername} won!`
                : match.status === "expired"
                  ? "Practice match expired"
                  : "Match ended in a draw"}
            </h2>

            <p className="mt-2 text-sm leading-6 text-gray-500 dark:text-white/40">
              {winnerUsername
                ? winnerIsPlayer
                  ? `Congratulations, ${winnerUsername}! You defeated ${botName}.`
                  : `${winnerUsername} won this practice match. Keep practising and try again.`
                : match.status === "expired"
                  ? "Your practice session expired before a winner was determined."
                  : "Both players finished without a winner."}
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-gray-50 p-4 dark:bg-gray-800">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                  Your score
                </p>

                <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                  {playerScore}
                </p>
              </div>

              <div className="rounded-2xl bg-gray-50 p-4 dark:bg-gray-800">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                  Bot score
                </p>

                <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                  {botScore}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              {onPlayAgain && (
                <button
                  type="button"
                  onClick={onPlayAgain}
                  className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500"
                >
                  Practice again
                </button>
              )}

              {onContinue && (
                <button
                  type="button"
                  onClick={onContinue}
                  className="rounded-xl border border-gray-200 px-6 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 dark:border-gray-700 dark:text-white/70 dark:hover:bg-gray-800"
                >
                  Back to Head-to-Head
                </button>
              )}
            </div>
          </section>
        )}

        {/* Errors */}
        {error && match && !isCompleted && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-600 dark:border-red-400/10 dark:bg-red-400/[0.04] dark:text-red-300"
          >
            {error}
          </div>
        )}
      </div>
    </main>
  );
}