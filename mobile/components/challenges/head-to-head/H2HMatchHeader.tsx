import {
  ArrowLeft,
  CircleDot,
  Gamepad2,
  Wifi,
  WifiOff,
} from "lucide-react-native";

import {
  Pressable,
  Text,
  View,
} from "react-native";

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

function getStatusColors(status: HeadToHeadMatch["status"]) {
  switch (status) {
    case "active":
      return {
        background: "#ECFDF5",
        text: "#059669",
      };

    case "completed":
      return {
        background: "#EEF2FF",
        text: "#4F46E5",
      };

    default:
      return {
        background: "#F3F4F6",
        text: "#6B7280",
      };
  }
}

export default function H2HMatchHeader({
  match,
  gameType,
  opponentOnline,
  onBack,
}: H2HMatchHeaderProps) {
  const game = getGameMeta(gameType);
  const statusColors = getStatusColors(match.status);

  return (
    <View className="relative overflow-hidden rounded-3xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      {/* Ambient background */}
      <View
        pointerEvents="none"
        className="absolute -right-16 -top-20 h-44 w-44 rounded-full bg-indigo-500/10"
      />

      <View
        pointerEvents="none"
        className="absolute -bottom-20 left-10 h-32 w-32 rounded-full bg-violet-500/10"
      />

      <View className="flex-row items-center justify-between gap-3 px-4 py-3.5">
        <View className="min-w-0 flex-1 flex-row items-center gap-3">
          {onBack && (
            <Pressable
              onPress={onBack}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              className="h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 active:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:active:bg-gray-700"
            >
              <ArrowLeft size={16} color="#6B7280" />
            </Pressable>
          )}

          <View className="h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 dark:border-indigo-500/20 dark:bg-indigo-500/10">
            {gameType ? (
              <Gamepad2 size={20} color="#6366F1" />
            ) : (
              <CircleDot size={20} color="#6366F1" />
            )}
          </View>

          <View className="min-w-0 flex-1">
            <View className="flex-row items-center gap-2">
              <Text
                numberOfLines={1}
                className="min-w-0 flex-1 text-sm font-semibold text-gray-900 dark:text-white"
              >
                {game.label}
              </Text>

              <View
                className="shrink-0 rounded-full px-2 py-0.5"
                style={{
                  backgroundColor: statusColors.background,
                }}
              >
                <Text
                  className="text-[10px] font-semibold uppercase tracking-wider"
                  style={{
                    color: statusColors.text,
                  }}
                >
                  {getStatusLabel(match.status)}
                </Text>
              </View>
            </View>

            <Text
              numberOfLines={1}
              className="text-xs text-gray-500 dark:text-white/35"
            >
              {game.description}
            </Text>
          </View>
        </View>

        <View className="shrink-0">
          {opponentOnline === undefined ? (
            <View className="rounded-full border border-gray-200 bg-gray-50 px-2.5 py-1.5 dark:border-gray-700 dark:bg-gray-800">
              <Text className="text-[10px] font-medium text-gray-500 dark:text-white/35">
                Match #{match.id}
              </Text>
            </View>
          ) : (
            <View
              className={[
                "flex-row items-center gap-1.5 rounded-full border px-2.5 py-1.5",
                opponentOnline
                  ? "border-emerald-200 bg-emerald-50 dark:border-emerald-400/10 dark:bg-emerald-400/10"
                  : "border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800",
              ].join(" ")}
            >
              {opponentOnline ? (
                <Wifi size={12} color="#059669" />
              ) : (
                <WifiOff size={12} color="#9CA3AF" />
              )}

              <Text
                className={[
                  "text-[10px] font-medium",
                  opponentOnline
                    ? "text-emerald-600 dark:text-emerald-300"
                    : "text-gray-500 dark:text-white/35",
                ].join(" ")}
              >
                {opponentOnline ? "Online" : "Away"}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Bottom accent */}
      <View className="h-px bg-indigo-500/20" />
    </View>
  );
}