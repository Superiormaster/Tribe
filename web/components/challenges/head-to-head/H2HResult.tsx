"use client";

import {
  CheckCircle2,
  CircleAlert,
  Crown,
  Minus,
  RotateCcw,
  XCircle,
} from "lucide-react";

import type { HeadToHeadMatch } from "@/utils/types/challenges";

type H2HResultProps = {
  match: HeadToHeadMatch;
  currentUserId?: number | null;

  playerOneName?: string | null;
  playerTwoName?: string | null;

  onPlayAgain?: () => void;
  onContinue?: () => void;
};

export default function H2HResult({
  match,
  currentUserId,
  playerOneName,
  playerTwoName,
  onPlayAgain,
  onContinue,
}: H2HResultProps) {
  const isDraw = match.winner === null;

  const isCurrentUserWinner =
    currentUserId !== null &&
    currentUserId !== undefined &&
    match.winner === currentUserId;

  const isCurrentUserParticipant =
    currentUserId !== null &&
    currentUserId !== undefined &&
    (match.player_one === currentUserId ||
      match.player_two === currentUserId);

  const opponentName =
    match.player_one === currentUserId
      ? playerTwoName || "Opponent"
      : playerOneName || "Opponent";

  let title = "Match complete";
  let subtitle = "The match has ended.";
  let icon = (
    <CheckCircle2 className="h-8 w-8 text-indigo-600 dark:text-indigo-300" />
  );

  if (isDraw) {
    title = "Draw";
    subtitle = "Neither player took the match.";
    icon = (
      <Minus className="h-8 w-8 text-amber-600 dark:text-amber-300" />
    );
  } else if (isCurrentUserWinner) {
    title = "Victory";
    subtitle = "You won the head-to-head match.";
    icon = (
      <Crown className="h-8 w-8 text-amber-600 dark:text-amber-300" />
    );
  } else if (isCurrentUserParticipant) {
    title = "Match lost";
    subtitle = `${opponentName} won this match.`;
    icon = (
      <XCircle className="h-8 w-8 text-red-600 dark:text-red-300" />
    );
  } else {
    title = "Match complete";
    subtitle = "The match has ended.";
    icon = (
      <CircleAlert className="h-8 w-8 text-gray-400 dark:text-white/50" />
    );
  }

  return (
    <section className="relative overflow-hidden rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900 sm:p-7">
      <div className="pointer-events-none absolute left-1/2 top-0 h-40 w-64 -translate-x-1/2 rounded-full bg-indigo-600/10 blur-3xl" />

      <div className="relative text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800">
          {icon}
        </div>

        <h2 className="mt-4 text-xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-2xl">
          {title}
        </h2>

        <p className="mt-1 text-xs text-gray-500 dark:text-white/35">
          {subtitle}
        </p>

        <div className="mx-auto mt-6 grid max-w-xs grid-cols-[1fr_auto_1fr] items-center gap-4">
          <div>
            <p className="truncate text-[10px] text-gray-500 dark:text-white/30">
              {playerOneName || "Player 1"}
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-gray-900 dark:text-white">
              {match.player_one_score}
            </p>
          </div>

          <span className="text-[9px] font-bold uppercase tracking-widest text-gray-400 dark:text-white/20">
            VS
          </span>

          <div>
            <p className="truncate text-[10px] text-gray-500 dark:text-white/30">
              {playerTwoName || "Player 2"}
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-gray-900 dark:text-white">
              {match.player_two_score}
            </p>
          </div>
        </div>

        {(onPlayAgain || onContinue) && (
          <div className="mt-7 flex flex-col gap-2 sm:flex-row sm:justify-center">
            {onPlayAgain && (
              <button
                type="button"
                onClick={onPlayAgain}
                className="flex h-11 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-xs font-semibold text-white transition hover:bg-indigo-500 active:scale-[0.99]"
              >
                <RotateCcw className="h-4 w-4" />
                Play again
              </button>
            )}

            {onContinue && (
              <button
                type="button"
                onClick={onContinue}
                className="flex h-11 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-5 text-xs font-semibold text-gray-600 transition hover:bg-gray-100 hover:text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white/65 dark:hover:bg-gray-700 dark:hover:text-white"
              >
                Continue
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}