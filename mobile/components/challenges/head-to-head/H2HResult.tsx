import {
  CheckCircle2,
  CircleAlert,
  Crown,
  Minus,
  RotateCcw,
  XCircle,
} from "lucide-react-native";

import {
  Pressable,
  Text,
  View,
} from "react-native";

import type {
  HeadToHeadMatch,
} from "@/utils/types/challenges";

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
    <CheckCircle2
      size={32}
      color="#4F46E5"
    />
  );

  if (isDraw) {
    title = "Draw";
    subtitle = "Neither player took the match.";
    icon = (
      <Minus
        size={32}
        color="#D97706"
      />
    );
  } else if (isCurrentUserWinner) {
    title = "Victory";
    subtitle = "You won the head-to-head match.";
    icon = (
      <Crown
        size={32}
        color="#D97706"
      />
    );
  } else if (isCurrentUserParticipant) {
    title = "Match lost";
    subtitle = `${opponentName} won this match.`;
    icon = (
      <XCircle
        size={32}
        color="#DC2626"
      />
    );
  } else {
    title = "Match complete";
    subtitle = "The match has ended.";
    icon = (
      <CircleAlert
        size={32}
        color="#9CA3AF"
      />
    );
  }

  return (
    <View className="relative overflow-hidden rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
      {/* Decorative background */}
      <View
        pointerEvents="none"
        className="absolute -top-10 self-center h-40 w-64 rounded-full bg-indigo-600/10"
      />

      <View className="items-center">
        {/* Result icon */}
        <View className="h-16 w-16 items-center justify-center rounded-2xl border border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800">
          {icon}
        </View>

        {/* Result title */}
        <Text className="mt-4 text-center text-xl font-bold tracking-tight text-gray-900 dark:text-white">
          {title}
        </Text>

        <Text className="mt-1 text-center text-xs text-gray-500 dark:text-white/35">
          {subtitle}
        </Text>

        {/* Final scores */}
        <View className="mt-6 w-full max-w-xs flex-row items-center justify-between gap-4">
          <View className="min-w-0 flex-1 items-center">
            <Text
              numberOfLines={1}
              className="text-center text-[10px] text-gray-500 dark:text-white/30"
            >
              {playerOneName || "Player 1"}
            </Text>

            <Text className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
              {match.player_one_score}
            </Text>
          </View>

          <Text className="text-[9px] font-bold tracking-widest text-gray-400 dark:text-white/20">
            VS
          </Text>

          <View className="min-w-0 flex-1 items-center">
            <Text
              numberOfLines={1}
              className="text-center text-[10px] text-gray-500 dark:text-white/30"
            >
              {playerTwoName || "Player 2"}
            </Text>

            <Text className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
              {match.player_two_score}
            </Text>
          </View>
        </View>

        {/* Action buttons */}
        {(onPlayAgain || onContinue) && (
          <View className="mt-7 w-full flex-col gap-2">
            {onPlayAgain && (
              <Pressable
                onPress={onPlayAgain}
                className="h-11 flex-row items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 active:opacity-80"
              >
                <RotateCcw
                  size={16}
                  color="#FFFFFF"
                />

                <Text className="text-xs font-semibold text-white">
                  Play again
                </Text>
              </Pressable>
            )}

            {onContinue && (
              <Pressable
                onPress={onContinue}
                className="h-11 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-5 active:opacity-70 dark:border-gray-700 dark:bg-gray-800"
              >
                <Text className="text-xs font-semibold text-gray-600 dark:text-white/65">
                  Continue
                </Text>
              </Pressable>
            )}
          </View>
        )}
      </View>
    </View>
  );
}