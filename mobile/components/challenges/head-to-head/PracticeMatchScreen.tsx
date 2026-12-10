import { useCallback } from "react";

import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import {
  ArrowLeft,
  Bot,
  AlertCircle,
  Trophy,
} from "lucide-react-native";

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
    <View className="min-h-[60vh] flex-1 items-center justify-center">
      <ActivityIndicator size="large" color="#4F46E5" />

      <Text className="mt-4 text-sm font-medium text-gray-500 dark:text-white/50">
        Loading practice match...
      </Text>
    </View>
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
    <View className="min-h-[50vh] flex-1 items-center justify-center px-4">
      <View className="w-full max-w-md rounded-3xl border border-red-200 bg-white p-6 dark:border-red-400/10 dark:bg-gray-900">
        <AlertCircle
          size={28}
          color="#EF4444"
          style={{ alignSelf: "center" }}
        />

        <Text className="mt-4 text-center text-sm font-semibold text-gray-900 dark:text-white">
          Unable to load practice match
        </Text>

        <Text className="mt-2 text-center text-xs leading-5 text-gray-500 dark:text-white/40">
          {message}
        </Text>

        <View className="mt-5 flex-row justify-center gap-3">
          <Pressable
            onPress={onRetry}
            className="rounded-xl bg-indigo-600 px-5 py-2.5"
          >
            <Text className="text-xs font-semibold text-white">
              Try again
            </Text>
          </Pressable>

          {onBack && (
            <Pressable
              onPress={onBack}
              className="rounded-xl border border-gray-200 px-5 py-2.5 dark:border-gray-700"
            >
              <Text className="text-xs font-semibold text-gray-600 dark:text-white/70">
                Go back
              </Text>
            </Pressable>
          )}
        </View>
      </View>
    </View>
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
        throw new Error(
          "There is no active practice round."
        );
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
   * Backend action: select
   * value: { positions: [0, 3] }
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
   * Backend action: select
   * value: { choice: "A" }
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
   * Uses the action and value supplied by SignalGame.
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
        <View className="rounded-2xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-500/20 dark:bg-amber-500/10">
          <Text className="text-sm font-semibold text-amber-800 dark:text-amber-200">
            Game state unavailable
          </Text>

          <Text className="mt-2 text-xs leading-5 text-amber-700 dark:text-amber-300/70">
            The practice match has not returned a game state
            for this round.
          </Text>

          <Pressable
            onPress={() => void refetch()}
            className="mt-4 self-start rounded-xl bg-amber-600 px-4 py-2"
          >
            <Text className="text-xs font-semibold text-white">
              Refresh match
            </Text>
          </Pressable>
        </View>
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
            gameState={gameState as MemoryGameState}
            disabled={gameDisabled}
            submitting={submitting}
            onSubmit={handleMemorySubmit}
          />
        );

      case "shift":
        return (
          <ShiftGame
            gameState={gameState as ShiftGameState}
            disabled={gameDisabled}
            submitting={submitting}
            onMove={handleShiftSubmit}
          />
        );

      case "signal":
        return (
          <SignalGame
            gameState={gameState as SignalGameState}
            disabled={gameDisabled}
            submitting={submitting}
            onAction={handleSignalAction}
          />
        );

      default:
        return (
          <Text className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-700 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300">
            Unsupported practice game.
          </Text>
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
    <ScrollView
      className="flex-1 bg-gray-50 dark:bg-gray-900"
      contentContainerStyle={{
        paddingHorizontal: 12,
        paddingVertical: 16,
        paddingBottom: 32,
      }}
      showsVerticalScrollIndicator={false}
    >
      <View className="mx-auto w-full max-w-5xl gap-4">
        {/* Header */}
        <View className="flex-row items-center justify-between rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <View className="flex-1 flex-row items-center gap-3">
            {onBack && (
              <Pressable
                onPress={onBack}
                accessibilityRole="button"
                accessibilityLabel="Back"
                className="h-10 w-10 items-center justify-center rounded-xl border border-gray-200 dark:border-gray-700"
              >
                <ArrowLeft
                  size={20}
                  color="#6B7280"
                />
              </Pressable>
            )}

            <View className="flex-1">
              <Text className="text-sm font-bold text-gray-900 dark:text-white">
                Head-to-Head Practice
              </Text>

              <Text className="mt-1 text-[11px] text-gray-400 dark:text-white/35">
                Match #{match.id}
              </Text>
            </View>
          </View>

          <View className="flex-row items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-2 dark:border-indigo-500/20 dark:bg-indigo-500/10">
            <Bot size={16} color="#4F46E5" />

            <Text className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
              Practice
            </Text>
          </View>
        </View>

        {/* Scoreboard */}
        <View className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <View className="flex-row items-center gap-3">
            {/* Player */}
            <View className="min-w-0 flex-1 items-center">
              <View className="h-12 w-12 items-center justify-center overflow-hidden rounded-2xl bg-indigo-50 dark:bg-indigo-500/10">
                {match.player_one.avatar_url ? (
                  <Image
                    source={{ uri: match.player_one.avatar_url }}
                    className="h-full w-full"
                    resizeMode="cover"
                  />
                ) : (
                  <Text className="text-lg font-bold text-indigo-600 dark:text-indigo-300">
                    {playerName.charAt(0).toUpperCase()}
                  </Text>
                )}
              </View>

              <Text
                numberOfLines={1}
                className="mt-2 text-sm font-semibold text-gray-900 dark:text-white"
              >
                {playerName}
              </Text>

              <Text className="mt-1 text-[10px] font-medium uppercase tracking-wider text-indigo-500">
                You
              </Text>

              <Text className="mt-3 text-2xl font-bold text-gray-900 dark:text-white">
                {playerScore}
              </Text>
            </View>

            {/* VS */}
            <View className="items-center">
              <Text className="text-xs font-bold text-gray-300 dark:text-white/25">
                VS
              </Text>
            </View>

            {/* Bot */}
            <View className="min-w-0 flex-1 items-center">
              <View className="h-12 w-12 items-center justify-center overflow-hidden rounded-2xl bg-gray-100 dark:bg-gray-800">
                {match.opponent.avatar_url ? (
                  <Image
                    source={{ uri: match.opponent.avatar_url }}
                    className="h-full w-full"
                    resizeMode="cover"
                  />
                ) : (
                  <Bot size={24} color="#6B7280" />
                )}
              </View>

              <Text
                numberOfLines={1}
                className="mt-2 text-sm font-semibold text-gray-900 dark:text-white"
              >
                {botName}
              </Text>

              <Text className="mt-1 text-[10px] font-medium uppercase tracking-wider text-gray-400">
                Practice Bot
              </Text>

              <Text className="mt-3 text-2xl font-bold text-gray-900 dark:text-white">
                {botScore}
              </Text>
            </View>
          </View>

          <View className="mt-5 flex-row flex-wrap items-center justify-center gap-2 border-t border-gray-100 pt-4 dark:border-gray-800">
            <Text className="text-[11px] text-gray-400 dark:text-white/35">
              {match.game_type.toUpperCase()}
            </Text>

            <Text className="text-[11px] text-gray-400">
              •
            </Text>

            <Text className="text-[11px] text-gray-400 dark:text-white/35">
              {match.difficulty.toUpperCase()}
            </Text>

            <Text className="text-[11px] text-gray-400">
              •
            </Text>

            <Text className="text-[11px] text-gray-400 dark:text-white/35">
              {Math.floor(match.duration_seconds / 60)} minutes
            </Text>

            <Text className="text-[11px] text-gray-400">
              •
            </Text>

            <Text className="text-[11px] text-gray-400 dark:text-white/35">
              Round {match.current_round} of {match.total_rounds}
            </Text>
          </View>
        </View>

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
          <View className="rounded-3xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
            <ActivityIndicator
              size="small"
              color="#4F46E5"
            />

            <Text className="mt-3 text-center text-sm font-semibold text-gray-900 dark:text-white">
              Synchronizing practice match
            </Text>

            <Text className="mt-1 text-center text-xs text-gray-400 dark:text-white/40">
              Waiting for the next round.
            </Text>

            <Pressable
              onPress={() => void refetch()}
              className="mt-4 self-center rounded-xl border border-gray-200 px-4 py-2 dark:border-gray-700"
            >
              <Text className="text-xs font-semibold text-gray-600 dark:text-white/60">
                Refresh match
              </Text>
            </Pressable>
          </View>
        )}

        {/* Match result */}
        {isCompleted && (
          <View className="rounded-3xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
            <View className="h-16 w-16 items-center justify-center self-center rounded-2xl bg-indigo-50 dark:bg-indigo-500/10">
              <Trophy size={32} color="#4F46E5" />
            </View>

            <Text className="mt-5 text-center text-xl font-bold text-gray-900 dark:text-white">
              {winnerUsername
                ? `${winnerUsername} won!`
                : match.status === "expired"
                  ? "Practice match expired"
                  : "Match ended in a draw"}
            </Text>

            <Text className="mt-2 text-center text-sm leading-6 text-gray-500 dark:text-white/40">
              {winnerUsername
                ? winnerIsPlayer
                  ? `Congratulations, ${winnerUsername}! You defeated ${botName}.`
                  : `${winnerUsername} won this practice match. Keep practising and try again.`
                : match.status === "expired"
                  ? "Your practice session expired before a winner was determined."
                  : "Both players finished without a winner."}
            </Text>

            <View className="mt-6 flex-row gap-3">
              <View className="flex-1 rounded-2xl bg-gray-50 p-4 dark:bg-gray-800">
                <Text className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                  Your score
                </Text>

                <Text className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                  {playerScore}
                </Text>
              </View>

              <View className="flex-1 rounded-2xl bg-gray-50 p-4 dark:bg-gray-800">
                <Text className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                  Bot score
                </Text>

                <Text className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                  {botScore}
                </Text>
              </View>
            </View>

            <View className="mt-6 gap-3">
              {onPlayAgain && (
                <Pressable
                  onPress={onPlayAgain}
                  className="items-center rounded-xl bg-indigo-600 px-6 py-3"
                >
                  <Text className="text-sm font-semibold text-white">
                    Practice again
                  </Text>
                </Pressable>
              )}

              {onContinue && (
                <Pressable
                  onPress={onContinue}
                  className="items-center rounded-xl border border-gray-200 px-6 py-3 dark:border-gray-700"
                >
                  <Text className="text-sm font-semibold text-gray-600 dark:text-white/70">
                    Back to Head-to-Head
                  </Text>
                </Pressable>
              )}
            </View>
          </View>
        )}

        {/* Errors */}
        {error && !isCompleted && (
          <View className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 dark:border-red-400/10 dark:bg-red-400/[0.04]">
            <Text className="text-xs text-red-600 dark:text-red-300">
              {error}
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}