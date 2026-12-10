"use client";

import type { ReactNode } from "react";

import {
  Zap,
  Brain,
  Move,
  CircleDot,
} from "lucide-react";

import type {
  HeadToHeadGameType,
  HeadToHeadRoundWithGameState,
} from "@/utils/types/challenges";

import H2HTimer from "./H2HTimer";

type H2HRoundProps = {
  round: HeadToHeadRoundWithGameState;

  gameType?: HeadToHeadGameType | string | null;

  onExpire?: () => void;

  game?: ReactNode;
  actionPanel?: ReactNode;
};

type MemoryTimerState = {
  game: "memory";
  phase_ends_at?: string | null;
};

function isMemoryTimerState(
  state: unknown
): state is MemoryTimerState {
  if (
    typeof state !== "object" ||
    state === null
  ) {
    return false;
  }

  return (
    "game" in state &&
    state.game === "memory"
  );
}

const GAME_META: Record<
  string,
  {
    label: string;
    icon: typeof Zap;
    description: string;
  }
> = {
  signal: {
    label: "Signal",
    icon: Zap,
    description:
      "Read the signal. React at the right moment.",
  },

  memory: {
    label: "Memory",
    icon: Brain,
    description:
      "Remember the pattern. Make your move.",
  },

  shift: {
    label: "Shift",
    icon: Move,
    description:
      "Read the board. Find the right shift.",
  },
};

export default function H2HRound({
  round,
  gameType,
  onExpire,
  game,
  actionPanel,
}: H2HRoundProps) {
  const meta =
    GAME_META[gameType ?? ""] ?? {
      label: "Round",
      icon: CircleDot,
      description: "Make your move.",
    };

  const memoryState = isMemoryTimerState(
    round.game_state
  )
    ? round.game_state
    : null;

  const timerEndsAt =
    memoryState?.phase_ends_at ||
    round.ends_at;

  const Icon = meta.icon;

  const isActive = round.status === "active";
  const isCompleted = round.status === "completed";
  const isExpired = round.status === "expired";

  return (
    <section className="overflow-hidden rounded-3xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      <div className="border-b border-gray-200 px-4 py-3.5 dark:border-gray-800 sm:px-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-indigo-500/20 dark:bg-indigo-500/10 dark:text-indigo-300">
              <Icon className="h-4 w-4" />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                  {meta.label}
                </p>

                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[9px] font-medium uppercase tracking-wider text-gray-500 dark:bg-gray-800 dark:text-white/35">
                  Round {round.round_number}
                </span>
              </div>

              <p className="mt-0.5 truncate text-[10px] text-gray-500 dark:text-white/30">
                {meta.description}
              </p>
            </div>
          </div>

          {isActive && (
            <H2HTimer
              endsAt={timerEndsAt}
              running={isActive}
              onExpire={onExpire}
            />
          )}

          {isCompleted && (
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[9px] font-semibold uppercase tracking-wider text-emerald-600 dark:border-emerald-400/10 dark:bg-emerald-400/[0.06] dark:text-emerald-300">
              Complete
            </span>
          )}

          {isExpired && (
            <span className="rounded-full border border-red-200 bg-red-50 px-2.5 py-1.5 text-[9px] font-semibold uppercase tracking-wider text-red-600 dark:border-red-400/10 dark:bg-red-400/[0.06] dark:text-red-300">
              Expired
            </span>
          )}
        </div>
      </div>

      <div className="p-3 sm:p-5">
        {game ? (
          <div className="min-h-[280px]">
            {game}
          </div>
        ) : (
          <div className="flex min-h-[280px] items-center justify-center rounded-2xl border border-dashed border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800">
            <div className="text-center">
              <Icon className="mx-auto h-7 w-7 text-gray-300 dark:text-white/15" />

              <p className="mt-3 text-sm font-medium text-gray-500 dark:text-white/35">
                {meta.label}
              </p>

              <p className="mt-1 text-xs text-gray-400 dark:text-white/20">
                Game board will appear here.
              </p>
            </div>
          </div>
        )}

        {actionPanel && (
          <div className="mt-3">
            {actionPanel}
          </div>
        )}
      </div>
    </section>
  );
}