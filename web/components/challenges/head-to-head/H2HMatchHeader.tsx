"use client";

import {
  ArrowLeft,
  CircleDot,
  Gamepad2,
  Wifi,
  WifiOff,
} from "lucide-react";

import type {
  HeadToHeadGameType,
  HeadToHeadMatch,
} from "@/utils/types/challenges";

type H2HMatchHeaderProps = {
  match: HeadToHeadMatch;
  gameType?: HeadToHeadGameType | string | null;
  opponentOnline?: boolean;
  onBack?: () => void;
};

const GAME_META: Record<
  string,
  {
    label: string;
    description: string;
  }
> = {
  signal: {
    label: "Signal",
    description: "Reaction & timing",
  },
  memory: {
    label: "Memory",
    description: "Pattern & recall",
  },
  shift: {
    label: "Shift",
    description: "Strategy & movement",
  },
};

function getGameMeta(gameType?: string | null) {
  return (
    GAME_META[gameType ?? ""] ?? {
      label: "Head-to-Head",
      description: "Compete against your opponent",
    }
  );
}

function getStatusLabel(status: HeadToHeadMatch["status"]) {
  switch (status) {
    case "pending":
      return "Waiting";
    case "active":
      return "Live";
    case "completed":
      return "Completed";
    case "cancelled":
      return "Cancelled";
    case "expired":
      return "Expired";
    default:
      return status;
  }
}

export default function H2HMatchHeader({
  match,
  gameType,
  opponentOnline,
  onBack,
}: H2HMatchHeaderProps) {
  const game = getGameMeta(gameType);

  return (
    <header className="relative overflow-hidden rounded-3xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      {/* Ambient glow */}
      <div className="pointer-events-none absolute -right-16 -top-20 h-44 w-44 rounded-full bg-indigo-600/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 left-10 h-32 w-32 rounded-full bg-violet-600/[0.07] blur-3xl" />

      <div className="relative flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Go back"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 active:scale-95 dark:border-gray-700 dark:bg-gray-800 dark:text-white/60 dark:hover:bg-gray-700 dark:hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}

          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-indigo-500/20 dark:bg-indigo-500/10 dark:text-indigo-300">
            {gameType ? (
              <Gamepad2 className="h-5 w-5" />
            ) : (
              <CircleDot className="h-5 w-5" />
            )}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-sm font-semibold text-gray-900 dark:text-white sm:text-base">
                {game.label}
              </h1>

              <span
                className={`hidden rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider sm:inline-flex ${
                  match.status === "active"
                    ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-400/10 dark:text-emerald-300"
                    : match.status === "completed"
                      ? "bg-indigo-50 text-indigo-600 dark:bg-indigo-400/10 dark:text-indigo-300"
                      : "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-white/50"
                }`}
              >
                {getStatusLabel(match.status)}
              </span>
            </div>

            <p className="truncate text-xs text-gray-500 dark:text-white/35">
              {game.description}
            </p>
          </div>
        </div>

        <div className="shrink-0">
          {opponentOnline === undefined ? (
            <div className="rounded-full border border-gray-200 bg-gray-50 px-2.5 py-1.5 text-[10px] font-medium text-gray-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white/35">
              Match #{match.id}
            </div>
          ) : (
            <div
              className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[10px] font-medium ${
                opponentOnline
                  ? "border-emerald-200 bg-emerald-50 text-emerald-600 dark:border-emerald-400/10 dark:bg-emerald-400/[0.07] dark:text-emerald-300"
                  : "border-gray-200 bg-gray-50 text-gray-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white/35"
              }`}
            >
              {opponentOnline ? (
                <Wifi className="h-3 w-3" />
              ) : (
                <WifiOff className="h-3 w-3" />
              )}
              <span className="hidden xs:inline">
                {opponentOnline ? "Opponent online" : "Opponent away"}
              </span>
              <span className="xs:hidden">
                {opponentOnline ? "Online" : "Away"}
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="h-px bg-gradient-to-r from-transparent via-indigo-500/20 to-transparent" />
    </header>
  );
}