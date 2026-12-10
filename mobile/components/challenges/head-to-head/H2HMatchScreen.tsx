import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import {
  AlertCircle,
  Loader2,
} from "lucide-react-native";

import { useHeadToHead } from "@/hooks/challenges/useHeadToHead";
import H2HWaitingRoom from "./H2HWaitingRoom";

import type {
  HeadToHeadGameType,
  HeadToHeadMatch,
  HeadToHeadRoundWithGameState,
} from "@/utils/types/challenges";

import MemoryGame from "./MemoryGame";
import ShiftGame from "./ShiftGame";
import SignalGame from "./SignalGame";

import type {
  MemoryGameState,
} from "./MemoryGame";

import type {
  SignalAction,
  SignalGameState,
} from "./SignalGame";

import H2HMatchHeader from "./H2HMatchHeader";
import H2HScoreboard from "./H2HScoreboard";
import H2HRound from "./H2HRound";
import H2HResult from "./H2HResult";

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

type H2HMatchScreenProps = {
  matchId: number;

  currentUserId?: number | null;

  gameType?: HeadToHeadGameType | string | null;

  playerOneName?: string | null;
  playerOneUsername?: string | null;
  playerOneAvatarUrl?: string | null;

  playerTwoName?: string | null;
  playerTwoUsername?: string | null;
  playerTwoAvatarUrl?: string | null;

  opponentOnline?: boolean;

  roundDurationSeconds?: number;

  onBack?: () => void;
  onPlayAgain?: () => void;
  onContinue?: () => void;
};

function LoadingState() {
  return (
    <View className="flex-1 min-h-[60vh] items-center justify-center bg-gray-50 dark:bg-gray-900">
      <View className="items-center">
        <View className="h-12 w-12 items-center justify-center rounded-2xl border border-indigo-200 bg-indigo-50 dark:border-indigo-400/10 dark:bg-indigo-500/[0.07]">
          <ActivityIndicator
            size="small"
            color="#4F46E5"
          />
        </View>

        <Text className="mt-4 text-sm font-medium text-gray-500 dark:text-white/50">
          Loading match
        </Text>

        <Text className="mt-1 text-xs text-gray-400 dark:text-white/25">
          Preparing the battlefield...
        </Text>
      </View>
    </View>
  );
}

function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <View className="flex-1 min-h-[50vh] items-center justify-center bg-gray-50 px-4 dark:bg-gray-900">
      <View className="w-full max-w-md items-center rounded-3xl border border-red-200 bg-white p-6 dark:border-red-400/10 dark:bg-gray-900">
        <View className="h-12 w-12 items-center justify-center rounded-2xl bg-red-50 dark:bg-red-400/[0.07]">
          <AlertCircle
            size={20}
            color="#DC2626"
          />
        </View>

        <Text className="mt-4 text-center text-sm font-semibold text-gray-900 dark:text-white">
          Unable to load match
        </Text>

        <Text className="mt-2 text-center text-xs leading-5 text-gray-500 dark:text-white/35">
          {message}
        </Text>

        <Pressable
          onPress={onRetry}
          className="mt-5 h-10 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-5 active:opacity-70 dark:border-gray-700 dark:bg-gray-800"
        >
          <Text className="text-xs font-semibold text-gray-600 dark:text-white/70">
            Try again
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

function UnsupportedGameState({
  message,
}: {
  message: string;
}) {
  return (
    <View className="rounded-3xl border border-amber-200 bg-amber-50 p-6 dark:border-amber-400/20 dark:bg-amber-500/10">
      <Text className="font-semibold text-amber-900 dark:text-amber-200">
        Game state unavailable
      </Text>

      <Text className="mt-2 text-sm leading-6 text-amber-800 dark:text-amber-300">
        {message}
      </Text>
    </View>
  );
}

export default function H2HMatchScreen({
  matchId,
  currentUserId,
  gameType,

  playerOneName,
  playerOneUsername,
  playerOneAvatarUrl,

  playerTwoName,
  playerTwoUsername,
  playerTwoAvatarUrl,

  opponentOnline,

  roundDurationSeconds = 30,

  onBack,
  onPlayAgain,
  onContinue,
}: H2HMatchScreenProps) {
  const {
    match,
    loading,
    submitting,
    error,
    start,
    submitAction,
    heartbeat,
    refetch,
  } = useHeadToHead({
    matchId,
    enabled: true,
  });

  const [actionError, setActionError] =
    useState<string | null>(null);

  const expiredRoundRef = useRef<number | null>(null);

  const [isOpponentOnline, setIsOpponentOnline] =
    useState(opponentOnline ?? false);

  const activeRound = useMemo(() => {
    if (!match) {
      return null;
    }

    const rounds =
      (match.rounds ?? []) as HeadToHeadRoundWithGameState[];

    if (match.current_round != null) {
      const current = rounds.find(
        (round) =>
          round.round_number === match.current_round
      );

      if (current && current.status === "active") {
        return current;
      }
    }

    return (
      rounds.find(
        (round) => round.status === "active"
      ) ?? null
    );
  }, [match]);

  useEffect(() => {
    setIsOpponentOnline(opponentOnline ?? false);
  }, [opponentOnline]);

  const sendHeartbeat = useCallback(async () => {
    try {
      const data = await heartbeat();

      if (!data.match) {
        setIsOpponentOnline(false);
        await refetch();
        return;
      }

      setIsOpponentOnline(
        data.match.opponent.online
      );

      if (
        [
          "completed",
          "expired",
          "cancelled",
        ].includes(data.match.status)
      ) {
        await refetch();
      }
    } catch {
      // Presence failure must not interrupt gameplay.
    }
  }, [heartbeat, refetch]);

  useEffect(() => {
    if (
      !match ||
      !["active", "live"].includes(match.status)
    ) {
      return;
    }

    void sendHeartbeat();

    const interval = setInterval(() => {
      void sendHeartbeat();
    }, 10000);

    return () => clearInterval(interval);
  }, [match?.status, sendHeartbeat]);

  const handleStart = async () => {
    setActionError(null);

    try {
      await start();
      await refetch();
    } catch (err: unknown) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Unable to start this match."
      );
    }
  };

  const sendGameAction = useCallback(
    async (
      action: string,
      value: unknown
    ) => {
      if (!activeRound) {
        throw new Error("There is no active round.");
      }

      setActionError(null);

      const requestId =
        typeof crypto !== "undefined" &&
        typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `${matchId}-${activeRound.id}-${Date.now()}`;

      try {
        return await submitAction(
          activeRound.id,
          action,
          value,
          requestId
        );
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : "Your action could not be submitted.";

        setActionError(message);

        throw err;
      }
    },
    [
      activeRound,
      matchId,
      submitAction,
    ]
  );

  const handleRoundExpire = useCallback(async () => {
    if (!activeRound) {
      return;
    }

    // Prevent repeated expiration requests for the same round.
    if (expiredRoundRef.current === activeRound.id) {
      return;
    }

    expiredRoundRef.current = activeRound.id;

    try {
      // Ask the backend to process the expired round.
      await heartbeat();
    } catch {
      // Continue to refresh even if heartbeat fails.
    }

    try {
      // Retrieve the authoritative match and round state.
      await refetch();
    } catch {
      // The existing heartbeat will retry synchronization.
    }
  }, [
    activeRound?.id,
    heartbeat,
    refetch,
  ]);

  /*
   * MEMORY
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

  const handleShiftSubmit = useCallback(
    async (choice: ShiftChoice) => {
      return sendGameAction("select", {
        choice,
      });
    },
    [sendGameAction]
  );

  const handleSignalAction = useCallback(
    async (
      action: SignalAction["action"],
      value: SignalAction["value"]
    ) => {
      return sendGameAction(action, value);
    },
    [sendGameAction]
  );

  if (loading && !match) {
    return <LoadingState />;
  }

  if (error && !match) {
    return (
      <ErrorState
        message={error}
        onRetry={() => void refetch()}
      />
    );
  }

  if (!match) {
    return (
      <ErrorState
        message="This match could not be found."
        onRetry={() => void refetch()}
      />
    );
  }

  const isCompleted =
    match.status === "completed" ||
    match.status === "expired" ||
    match.status === "cancelled";

  const isPending = match.status === "pending";

  const resolvedPlayerOneName =
    match.player_one_name ||
    match.player_one_username ||
    playerOneName ||
    playerOneUsername ||
    "Player 1";

  const resolvedPlayerTwoName =
    match.player_two_name ||
    match.player_two_username ||
    playerTwoName ||
    playerTwoUsername ||
    "Player 2";

  const resolvedPlayerOneAvatar =
    match.player_one_avatar_url ??
    playerOneAvatarUrl ??
    null;

  const resolvedPlayerTwoAvatar =
    match.player_two_avatar_url ??
    playerTwoAvatarUrl ??
    null;

  const activeGameType =
    activeRound?.round_type ?? gameType;

  const gameState =
    activeRound?.game_state ?? null;

  const currentPlayerProgress =
    currentUserId != null
      ? activeRound?.round_progress?.players[
          String(currentUserId)
        ]
      : undefined;

  const isWaitingForOpponent = Boolean(
    currentPlayerProgress?.waiting
  );

  const isPlayerOne =
    currentUserId != null
      ? Number(match.player_one) === currentUserId
      : true;

  const resolvedOpponentName = isPlayerOne
    ? resolvedPlayerTwoName
    : resolvedPlayerOneName;

  const renderGame = () => {
    if (!activeRound) {
      return null;
    }

    if (!gameState) {
      return (
        <UnsupportedGameState
          message="The active round does not contain game_state. Update the Django round serializer to include the current player's public game state."
        />
      );
    }

    const gameDisabled =
      submitting ||
      activeRound.status !== "active";

    switch (activeGameType) {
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
          <UnsupportedGameState
            message={`Unsupported game type: ${String(activeGameType ?? "unknown")}.`}
          />
        );
    }
  };

  return (
    <ScrollView
      className="flex-1 bg-gray-50 dark:bg-gray-900"
      contentContainerStyle={{
        paddingHorizontal: 12,
        paddingVertical: 16,
      }}
      showsVerticalScrollIndicator={false}
    >
      <View className="w-full max-w-5xl self-center gap-3">
        <H2HMatchHeader
          match={match}
          gameType={activeGameType}
          opponentOnline={isOpponentOnline}
          onBack={onBack}
        />

        <H2HScoreboard
          match={match}
          currentUserId={currentUserId}
          playerOneName={resolvedPlayerOneName}
          playerOneUsername={
            match.player_one_username ?? ""
          }
          playerOneAvatarUrl={resolvedPlayerOneAvatar}
          playerTwoName={resolvedPlayerTwoName}
          playerTwoUsername={
            match.player_two_username ?? ""
          }
          playerTwoAvatarUrl={resolvedPlayerTwoAvatar}
          opponentOnline={isOpponentOnline}
        />

        {isPending && (
          <View className="items-center rounded-3xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
            <View className="h-14 w-14 items-center justify-center rounded-2xl border border-indigo-200 bg-indigo-50 dark:border-indigo-400/10 dark:bg-indigo-500/[0.07]">
              <Loader2
                size={24}
                color="#4F46E5"
              />
            </View>

            <Text className="mt-4 text-base font-semibold text-gray-900 dark:text-white">
              Ready for battle?
            </Text>

            <Text className="mt-1 max-w-sm text-center text-xs leading-5 text-gray-500 dark:text-white/30">
              Both players are here. Start the match when you're ready.
            </Text>

            <Pressable
              disabled={submitting}
              onPress={() => void handleStart()}
              className={`mt-5 h-11 items-center justify-center rounded-xl bg-indigo-600 px-6 ${
                submitting ? "opacity-50" : "active:opacity-80"
              }`}
            >
              {submitting ? (
                <View className="flex-row items-center gap-2">
                  <ActivityIndicator
                    size="small"
                    color="#FFFFFF"
                  />
                  <Text className="text-xs font-semibold text-white">
                    Starting...
                  </Text>
                </View>
              ) : (
                <Text className="text-xs font-semibold text-white">
                  Start match
                </Text>
              )}
            </Pressable>
          </View>
        )}

        {!isPending &&
          !isCompleted &&
          activeRound &&
          isWaitingForOpponent && (
            <H2HWaitingRoom
              opponentName={resolvedOpponentName}
              opponentOnline={isOpponentOnline}
              roundNumber={activeRound.round_number}
              roundType={activeRound.round_type}
            />
          )}

        {!isPending &&
          !isCompleted &&
          activeRound &&
          !isWaitingForOpponent && (
            <H2HRound
              round={activeRound}
              gameType={activeGameType}
              onExpire={handleRoundExpire}
              game={renderGame()}
            />
          )}

        {!isPending && !isCompleted && !activeRound && (
          <View className="items-center rounded-3xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
            <ActivityIndicator
              size="small"
              color="#4F46E5"
            />

            <Text className="mt-3 text-sm font-medium text-gray-500 dark:text-white/50">
              Synchronizing match state...
            </Text>

            <Text className="mt-1 text-center text-xs text-gray-400 dark:text-white/30">
              Waiting for the next round or match result.
            </Text>

            <Pressable
              onPress={() => void refetch()}
              className="mt-4 rounded-xl border border-gray-200 px-4 py-2 active:opacity-70 dark:border-gray-700"
            >
              <Text className="text-xs font-semibold text-gray-600 dark:text-white/70">
                Refresh match
              </Text>
            </Pressable>
          </View>
        )}

        {isCompleted && (
          <H2HResult
            match={match}
            currentUserId={currentUserId}
            playerOneName={resolvedPlayerOneName}
            playerTwoName={resolvedPlayerTwoName}
            onPlayAgain={onPlayAgain}
            onContinue={onContinue}
          />
        )}

        {(actionError || (error && match)) && (
          <View
            accessibilityRole="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 dark:border-red-400/10 dark:bg-red-400/[0.04]"
          >
            <Text className="text-xs text-red-600 dark:text-red-300/80">
              {actionError || error}
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}