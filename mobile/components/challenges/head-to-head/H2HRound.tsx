import type { ReactNode } from "react";

import {
  Zap,
  Brain,
  Move,
  CircleDot,
} from "lucide-react-native";

import {
  Text,
  View,
} from "react-native";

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

const GAME_META = {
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
    GAME_META[gameType as keyof typeof GAME_META] ?? {
      label: "Round",
      icon: CircleDot,
      description: "Make your move.",
    };

  const Icon = meta.icon;

  const memoryState = isMemoryTimerState(
    round.game_state
  )
    ? round.game_state
    : null;

  const timerEndsAt =
    memoryState?.phase_ends_at ||
    round.ends_at;

  const isActive = round.status === "active";
  const isCompleted = round.status === "completed";
  const isExpired = round.status === "expired";

  return (
    <View className="overflow-hidden rounded-3xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      {/* Round header */}
      <View className="border-b border-gray-200 px-4 py-3.5 dark:border-gray-800">
        <View className="flex-row items-center justify-between gap-3">
          <View className="min-w-0 flex-1 flex-row items-center gap-3">
            <View className="h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 dark:border-indigo-500/20 dark:bg-indigo-500/10">
              <Icon
                size={16}
                color="#4F46E5"
              />
            </View>

            <View className="min-w-0 flex-1">
              <View className="flex-row flex-wrap items-center gap-2">
                <Text className="text-sm font-semibold text-gray-900 dark:text-white">
                  {meta.label}
                </Text>

                <View className="rounded-full bg-gray-100 px-2 py-0.5 dark:bg-gray-800">
                  <Text className="text-[9px] font-medium uppercase tracking-wider text-gray-500 dark:text-white/35">
                    Round {round.round_number}
                  </Text>
                </View>
              </View>

              <Text
                numberOfLines={1}
                className="mt-0.5 text-[10px] text-gray-500 dark:text-white/30"
              >
                {meta.description}
              </Text>
            </View>
          </View>

          {isActive && (
            <H2HTimer
              endsAt={timerEndsAt}
              running={isActive}
              onExpire={onExpire}
            />
          )}

          {isCompleted && (
            <View className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 dark:border-emerald-400/10 dark:bg-emerald-400/[0.06]">
              <Text className="text-[9px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
                Complete
              </Text>
            </View>
          )}

          {isExpired && (
            <View className="rounded-full border border-red-200 bg-red-50 px-2.5 py-1.5 dark:border-red-400/10 dark:bg-red-400/[0.06]">
              <Text className="text-[9px] font-semibold uppercase tracking-wider text-red-600 dark:text-red-300">
                Expired
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Game content */}
      <View className="p-3">
        {game ? (
          <View className="min-h-[280px]">
            {game}
          </View>
        ) : (
          <View className="min-h-[280px] items-center justify-center rounded-2xl border border-dashed border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800">
            <View className="items-center">
              <Icon
                size={28}
                color="#D1D5DB"
              />

              <Text className="mt-3 text-sm font-medium text-gray-500 dark:text-white/35">
                {meta.label}
              </Text>

              <Text className="mt-1 text-xs text-gray-400 dark:text-white/20">
                Game board will appear here.
              </Text>
            </View>
          </View>
        )}

        {/* Optional action panel */}
        {actionPanel && (
          <View className="mt-3">
            {actionPanel}
          </View>
        )}
      </View>
    </View>
  );
}