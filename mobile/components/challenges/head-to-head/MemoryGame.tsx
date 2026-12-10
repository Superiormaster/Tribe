import { useEffect, useState } from "react";

import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
} from "react-native";

import {
  Brain,
  Check,
  CheckCircle2,
  Clock3,
  Eye,
  EyeOff,
  Target,
  X,
} from "lucide-react-native";

type MemoryPhase =
  | "observe"
  | "answer"
  | "completed"
  | "expired";

type MemoryTile = {
  position: number;
  symbol: string;
  color: string;
};

type MemoryPlayerState = {
  submitted: boolean;
  selected_positions: number[];
  points: string;
  result: "correct" | "incorrect" | "timeout" | null;
};

export type MemoryGameState = {
  version: number;
  game: "memory";
  difficulty: "easy" | "medium" | "hard";
  phase: MemoryPhase;
  board_size: number;
  changes_required: number;
  board?: MemoryTile[];
  you?: MemoryPlayerState;
  changed_positions?: number[];
};

type MemoryGameProps = {
  disabled?: boolean;
  submitting?: boolean;
  gameState?: MemoryGameState | null;

  onSubmit?: (
    positions: number[]
  ) => unknown | Promise<unknown>;

  selectedIndexes?: number[];
};

const SYMBOLS: Record<string, string> = {
  circle: "●",
  square: "■",
  triangle: "▲",
  star: "★",
  diamond: "◆",
  hexagon: "⬡",
  moon: "☾",
  sun: "☀",
  heart: "♥",
  bolt: "ϟ",
  cross: "✚",
  wave: "≈",
};

const COLORS: Record<string, string> = {
  red: "#EF4444",
  blue: "#3B82F6",
  green: "#22C55E",
  yellow: "#EAB308",
  purple: "#A855F7",
  orange: "#F97316",
};

const DIFFICULTY_LABELS: Record<string, string> = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
};

export default function MemoryGame({
  disabled = false,
  submitting = false,
  gameState,
  onSubmit,
  selectedIndexes,
}: MemoryGameProps) {
  const [localSelection, setLocalSelection] =
    useState<number[]>([]);

  const [localError, setLocalError] =
    useState<string | null>(null);

  const state = gameState;
  const player = state?.you;

  const selectedPositions =
    selectedIndexes ?? localSelection;

  const isObservePhase =
    state?.phase === "observe";

  const isAnswerPhase =
    state?.phase === "answer";

  const isFinished =
    state?.phase === "completed" ||
    state?.phase === "expired";

  const alreadySubmitted =
    Boolean(player?.submitted);

  const interactionDisabled =
    disabled ||
    submitting ||
    !state ||
    !isAnswerPhase ||
    isFinished ||
    alreadySubmitted;

  const requiredPositions =
    state?.changes_required ?? 0;

  const board = state?.board ?? [];

  useEffect(() => {
    if (
      state?.phase !== "answer" ||
      state?.you?.submitted
    ) {
      setLocalSelection([]);
      setLocalError(null);
    }
  }, [
    state?.phase,
    state?.you?.submitted,
    state?.you?.result,
  ]);

  const togglePosition = (position: number) => {
    if (interactionDisabled) {
      return;
    }

    setLocalError(null);

    if (localSelection.includes(position)) {
      setLocalSelection((current) =>
        current.filter((item) => item !== position)
      );
      return;
    }

    if (localSelection.length >= requiredPositions) {
      setLocalError(
        `You can select only ${requiredPositions} positions.`
      );
      return;
    }

    setLocalSelection((current) =>
      [...current, position].sort((a, b) => a - b)
    );
  };

  const submitSelection = async () => {
    if (interactionDisabled) {
      return;
    }

    if (selectedPositions.length !== requiredPositions) {
      setLocalError(
        `Select exactly ${requiredPositions} changed ${
          requiredPositions === 1
            ? "position"
            : "positions"
        } before submitting.`
      );
      return;
    }

    if (!onSubmit) {
      setLocalError(
        "Memory is not connected to the submission handler."
      );
      return;
    }

    setLocalError(null);

    try {
      await onSubmit(
        [...selectedPositions].sort((a, b) => a - b)
      );
    } catch (error: unknown) {
      setLocalError(
        "Your answer could not be submitted. Please try again."
      );
    }
  };

  const correctPositions =
    state?.changed_positions ?? [];

  const isCorrect = player?.result === "correct";
  const isIncorrect = player?.result === "incorrect";
  const isTimedOut = player?.result === "timeout";

  const columns =
    state?.board_size === 6 || state?.board_size === 9
      ? 3
      : 4;

  const tileWidth = columns === 3 ? "31.5%" : "23.5%";

  return (
    <View className="w-full gap-5">
      {/* Header */}
      <View className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        <View className="flex-row items-start justify-between gap-3">
          <View className="flex-1 flex-row items-center gap-3">
            <View className="h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-indigo-200 bg-indigo-50 dark:border-indigo-400/20 dark:bg-indigo-500/10">
              <Brain size={24} color="#4F46E5" />
            </View>

            <View className="flex-1">
              <Text className="text-lg font-bold text-gray-900 dark:text-white">
                Tribe Memory
              </Text>

              <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Remember what changed.
              </Text>
            </View>
          </View>

          {state && (
            <View className="shrink-0 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 dark:border-indigo-400/20 dark:bg-indigo-500/10">
              <Text className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                {DIFFICULTY_LABELS[state.difficulty] ??
                  state.difficulty}
              </Text>
            </View>
          )}
        </View>

        {state && (
          <View className="mt-5 flex-row gap-3">
            <View className="flex-1 rounded-2xl bg-gray-50 p-3 dark:bg-gray-800">
              <View className="flex-row items-center gap-2">
                <Target size={16} color="#6B7280" />

                <Text className="text-xs text-gray-500 dark:text-gray-400">
                  Changes to find
                </Text>
              </View>

              <Text className="mt-2 text-xl font-bold text-gray-900 dark:text-white">
                {state.changes_required}
              </Text>
            </View>

            <View className="flex-1 rounded-2xl bg-gray-50 p-3 dark:bg-gray-800">
              <View className="flex-row items-center gap-2">
                <CheckCircle2 size={16} color="#6B7280" />

                <Text className="text-xs text-gray-500 dark:text-gray-400">
                  Selected
                </Text>
              </View>

              <Text className="mt-2 text-xl font-bold text-gray-900 dark:text-white">
                {selectedPositions.length}
                <Text className="text-sm font-medium text-gray-400">
                  {" "}
                  / {requiredPositions}
                </Text>
              </Text>
            </View>
          </View>
        )}
      </View>

      {/* Instructions */}
      <View className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
        <View className="flex-row items-start gap-3">
          {isObservePhase ? (
            <Eye size={20} color="#4F46E5" />
          ) : isAnswerPhase ? (
            <Target size={20} color="#4F46E5" />
          ) : (
            <CheckCircle2 size={20} color="#4F46E5" />
          )}

          <View className="flex-1">
            <Text className="font-semibold text-gray-900 dark:text-white">
              {isObservePhase
                ? "Memorize the board"
                : isAnswerPhase
                  ? "Find the changes"
                  : isTimedOut
                    ? "Time expired"
                    : "Round finished"}
            </Text>

            <Text className="mt-1 text-sm leading-6 text-gray-500 dark:text-gray-400">
              {isObservePhase
                ? "Study the symbols and their colors. Some tiles will change when observation ends."
                : isAnswerPhase
                  ? `Select exactly ${requiredPositions} ${
                      requiredPositions === 1
                        ? "position"
                        : "positions"
                    } where the board changed.`
                  : isTimedOut
                    ? "The round expired before you submitted an answer."
                    : "Your answer has been processed by the game server."}
            </Text>
          </View>
        </View>
      </View>

      {/* Board */}
      <View className="rounded-3xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
        <View className="mb-4 flex-row items-center justify-between gap-3">
          <View>
            <Text className="font-bold text-gray-900 dark:text-white">
              {isObservePhase
                ? "Original board"
                : "Changed board"}
            </Text>

            <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {state
                ? `${state.board_size} tiles`
                : "Waiting for game state"}
            </Text>
          </View>

          <View
            className={`rounded-full px-3 py-1 ${
              isObservePhase
                ? "bg-amber-50 dark:bg-amber-500/10"
                : isAnswerPhase
                  ? "bg-indigo-50 dark:bg-indigo-500/10"
                  : "bg-gray-100 dark:bg-gray-800"
            }`}
          >
            <Text
              className={`text-xs font-semibold ${
                isObservePhase
                  ? "text-amber-700 dark:text-amber-300"
                  : isAnswerPhase
                    ? "text-indigo-700 dark:text-indigo-300"
                    : "text-gray-600 dark:text-gray-300"
              }`}
            >
              {isObservePhase
                ? "Observe"
                : isAnswerPhase
                  ? "Answer"
                  : state?.phase ?? "Loading"}
            </Text>
          </View>
        </View>

        {board.length > 0 ? (
          <View className="mx-auto w-full max-w-[400px] flex-row flex-wrap justify-center gap-2">
            {board.map((tile) => {
              const selected =
                selectedPositions.includes(tile.position);

              const revealedCorrect =
                isFinished &&
                correctPositions.includes(tile.position);

              const revealedWrong =
                isFinished &&
                selected &&
                !correctPositions.includes(tile.position);

              const symbol =
                SYMBOLS[tile.symbol] ?? "●";

              const symbolColor =
                COLORS[tile.color] ?? "#374151";

              return (
                <Pressable
                  key={tile.position}
                  disabled={interactionDisabled}
                  onPress={() => togglePosition(tile.position)}
                  accessibilityRole="button"
                  accessibilityLabel={`Tile position ${
                    tile.position + 1
                  }${selected ? ", selected" : ""}`}
                  accessibilityState={{
                    disabled: interactionDisabled,
                    selected,
                  }}
                  className={`relative aspect-square items-center justify-center rounded-2xl border p-2 ${
                    selected
                      ? "border-indigo-500 bg-indigo-50 dark:border-indigo-400 dark:bg-indigo-500/10"
                      : "border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-950"
                  } ${
                    revealedCorrect
                      ? "border-emerald-500 bg-emerald-50 dark:border-emerald-400 dark:bg-emerald-500/10"
                      : ""
                  } ${
                    revealedWrong
                      ? "border-red-400 bg-red-50 dark:border-red-400 dark:bg-red-500/10"
                      : ""
                  }`}
                  style={{
                    width: tileWidth,
                  }}
                >
                  <Text
                    className="text-2xl"
                    style={{ color: symbolColor }}
                  >
                    {symbol}
                  </Text>

                  <Text className="mt-1 text-[10px] font-medium capitalize text-gray-500 dark:text-gray-400">
                    {tile.color}
                  </Text>

                  <Text className="absolute left-1.5 top-1.5 text-[9px] text-gray-400 dark:text-gray-600">
                    {tile.position + 1}
                  </Text>

                  {selected && (
                    <View className="absolute right-1.5 top-1.5 h-5 w-5 items-center justify-center rounded-full bg-indigo-600 dark:bg-indigo-500">
                      <Check size={12} color="#FFFFFF" />
                    </View>
                  )}

                  {revealedCorrect && (
                    <View className="absolute bottom-1 right-1 h-5 w-5 items-center justify-center rounded-full bg-emerald-600">
                      <Check size={12} color="#FFFFFF" />
                    </View>
                  )}

                  {revealedWrong && (
                    <View className="absolute bottom-1 right-1 h-5 w-5 items-center justify-center rounded-full bg-red-500">
                      <X size={12} color="#FFFFFF" />
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        ) : (
          <View className="min-h-48 items-center justify-center rounded-2xl bg-gray-50 dark:bg-gray-950">
            <ActivityIndicator size="small" color="#6366F1" />

            <Text className="mt-3 text-sm text-gray-500 dark:text-gray-400">
              Loading the memory board...
            </Text>
          </View>
        )}

        {isAnswerPhase && (
          <View className="mt-4 rounded-xl bg-gray-50 p-3 dark:bg-gray-800">
            <View className="flex-row items-start gap-2">
              <EyeOff size={16} color="#6B7280" />

              <Text className="flex-1 text-xs leading-5 text-gray-500 dark:text-gray-400">
                Tap the tiles you believe changed. You can
                deselect a tile before submitting. Your
                answer is checked by the server.
              </Text>
            </View>
          </View>
        )}

        {isObservePhase && (
          <View className="mt-4 flex-row items-center gap-2 rounded-xl bg-amber-50 p-3 dark:bg-amber-500/10">
            <Clock3 size={16} color="#B45309" />

            <Text className="flex-1 text-sm text-amber-800 dark:text-amber-300">
              Study the board before observation ends.
            </Text>
          </View>
        )}
      </View>

      {/* Submission */}
      {isAnswerPhase &&
        !alreadySubmitted &&
        !isFinished && (
          <View className="gap-3">
            <Pressable
              disabled={
                interactionDisabled ||
                selectedPositions.length !== requiredPositions
              }
              onPress={submitSelection}
              className={`flex-row items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-4 dark:bg-indigo-500 ${
                interactionDisabled ||
                selectedPositions.length !== requiredPositions
                  ? "opacity-50"
                  : "active:opacity-80"
              }`}
            >
              {submitting ? (
                <>
                  <ActivityIndicator
                    size="small"
                    color="#FFFFFF"
                  />

                  <Text className="font-semibold text-white">
                    Submitting answer...
                  </Text>
                </>
              ) : (
                <>
                  <CheckCircle2 size={20} color="#FFFFFF" />

                  <Text className="font-semibold text-white">
                    Submit Answer
                  </Text>
                </>
              )}
            </Pressable>

            <Text className="text-center text-xs text-gray-500 dark:text-gray-400">
              {selectedPositions.length} of{" "}
              {requiredPositions} positions selected
            </Text>
          </View>
        )}

      {/* Waiting for opponent */}
      {alreadySubmitted && !isFinished && (
        <View className="rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-400/20 dark:bg-amber-500/10">
          <View className="flex-row items-start gap-3">
            <ActivityIndicator
              size="small"
              color="#D97706"
            />

            <View className="flex-1">
              <Text className="font-semibold text-amber-900 dark:text-amber-200">
                Answer submitted
              </Text>

              <Text className="mt-1 text-sm text-amber-800 dark:text-amber-300">
                Your answer has been recorded. Waiting for
                your opponent or the round to finish.
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* Result */}
      {isFinished && (
        <View
          className={`rounded-2xl border p-4 ${
            isCorrect
              ? "border-emerald-200 bg-emerald-50 dark:border-emerald-400/20 dark:bg-emerald-500/10"
              : isIncorrect || isTimedOut
                ? "border-red-200 bg-red-50 dark:border-red-400/20 dark:bg-red-500/10"
                : "border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-900"
          }`}
        >
          <View className="flex-row items-start gap-3">
            {isCorrect ? (
              <CheckCircle2 size={24} color="#059669" />
            ) : isIncorrect || isTimedOut ? (
              <X size={24} color="#DC2626" />
            ) : (
              <Brain size={24} color="#6B7280" />
            )}

            <View className="flex-1">
              <Text className="font-bold text-gray-900 dark:text-white">
                {isCorrect
                  ? "Perfect memory!"
                  : isIncorrect
                    ? "Not quite."
                    : isTimedOut
                      ? "Time expired."
                      : "Memory round complete"}
              </Text>

              <Text className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                {isCorrect
                  ? "You identified all the changed positions."
                  : isIncorrect
                    ? "Your selected positions did not match all the changes."
                    : isTimedOut
                      ? "No points were awarded for an unanswered turn."
                      : "The round has ended. Review the changed positions above."}
              </Text>

              {player && (
                <Text className="mt-3 text-sm font-semibold text-gray-900 dark:text-white">
                  Your points: {player.points}
                </Text>
              )}

              {correctPositions.length > 0 && (
                <Text className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                  Changed positions:{" "}
                  {correctPositions
                    .map((position) => position + 1)
                    .join(", ")}
                </Text>
              )}
            </View>
          </View>
        </View>
      )}

      {/* Validation errors */}
      {localError && (
        <Text
          accessibilityRole="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-400/20 dark:bg-red-500/10 dark:text-red-300"
        >
          {localError}
        </Text>
      )}
    </View>
  );
}