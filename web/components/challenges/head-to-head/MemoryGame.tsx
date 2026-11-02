"use client";

import { useEffect, useState } from "react";
import {
  Brain,
  Check,
  CheckCircle2,
  Clock3,
  Eye,
  EyeOff,
  LoaderCircle,
  Target,
  X,
} from "lucide-react";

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

  /**
   * Submit the complete selection to the backend.
   *
   * Example:
   * onSubmit([1, 4])
   *
   * The parent must send:
   * action = "select"
   * value = { positions: [1, 4] }
   */
  onSubmit?: (
    positions: number[],
  ) => void | Promise<void>;

  /**
   * Optional controlled selection.
   * Normally leave undefined so this component
   * manages its own selected positions.
   */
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
  red: "text-red-500",
  blue: "text-blue-500",
  green: "text-green-500",
  yellow: "text-yellow-500",
  purple: "text-purple-500",
  orange: "text-orange-500",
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

  const board =
    state?.board ?? [];

  /*
   * Clear the local selection when the game moves
   * into a different phase or the server confirms
   * a submission.
   */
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

    setLocalSelection((current) => {
      if (current.includes(position)) {
        return current.filter(
          (item) => item !== position,
        );
      }

      if (current.length >= requiredPositions) {
        setLocalError(
          `You can select only ${requiredPositions} positions.`,
        );

        return current;
      }

      return [...current, position].sort(
        (a, b) => a - b,
      );
    });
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
        } before submitting.`,
      );

      return;
    }

    if (!onSubmit) {
      setLocalError(
        "Memory is not connected to the submission handler.",
      );

      return;
    }

    setLocalError(null);

    try {
      await onSubmit(
        [...selectedPositions].sort(
          (a, b) => a - b,
        ),
      );
    } catch {
      setLocalError(
        "Your answer could not be submitted. Please try again.",
      );
    }
  };

  const correctPositions =
    state?.changed_positions ?? [];

  const isCorrect =
    player?.result === "correct";

  const isIncorrect =
    player?.result === "incorrect";

  const isTimedOut =
    player?.result === "timeout";

  return (
    <div className="w-full space-y-5">
      {/* Header */}
      <section className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-indigo-400/20 dark:bg-indigo-500/10 dark:text-indigo-300">
              <Brain className="h-6 w-6" />
            </div>

            <div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                Tribe Memory
              </h2>

              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Remember what changed.
              </p>
            </div>
          </div>

          {state && (
            <span className="shrink-0 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:border-indigo-400/20 dark:bg-indigo-500/10 dark:text-indigo-300">
              {DIFFICULTY_LABELS[state.difficulty] ??
                state.difficulty}
            </span>
          )}
        </div>

        {state && (
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-gray-50 p-3 dark:bg-gray-800">
              <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
                <Target className="h-4 w-4" />

                <span className="text-xs">
                  Changes to find
                </span>
              </div>

              <p className="mt-2 text-xl font-bold text-gray-900 dark:text-white">
                {state.changes_required}
              </p>
            </div>

            <div className="rounded-2xl bg-gray-50 p-3 dark:bg-gray-800">
              <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
                <CheckCircle2 className="h-4 w-4" />

                <span className="text-xs">
                  Selected
                </span>
              </div>

              <p className="mt-2 text-xl font-bold text-gray-900 dark:text-white">
                {selectedPositions.length}
                <span className="text-sm font-medium text-gray-400">
                  {" "}
                  / {requiredPositions}
                </span>
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Instructions */}
      <section className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
        <div className="flex items-start gap-3">
          {isObservePhase ? (
            <Eye className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-400" />
          ) : isAnswerPhase ? (
            <Target className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-400" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-400" />
          )}

          <div>
            <h3 className="font-semibold text-gray-900 dark:text-white">
              {isObservePhase
                ? "Memorize the board"
                : isAnswerPhase
                  ? "Find the changes"
                  : isTimedOut
                    ? "Time expired"
                    : "Round finished"}
            </h3>

            <p className="mt-1 text-sm leading-6 text-gray-500 dark:text-gray-400">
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
            </p>
          </div>
        </div>
      </section>

      {/* Board */}
      <section className="rounded-3xl border border-gray-200 bg-white p-4 sm:p-5 dark:border-gray-800 dark:bg-gray-900">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-gray-900 dark:text-white">
              {isObservePhase
                ? "Original board"
                : "Changed board"}
            </h3>

            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {state
                ? `${state.board_size} tiles`
                : "Waiting for game state"}
            </p>
          </div>

          <span
            className={[
              "rounded-full px-3 py-1 text-xs font-semibold",
              isObservePhase
                ? "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300"
                : isAnswerPhase
                  ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300"
                  : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300",
            ].join(" ")}
          >
            {isObservePhase
              ? "Observe"
              : isAnswerPhase
                ? "Answer"
                : state?.phase ?? "Loading"}
          </span>
        </div>

        {board.length > 0 ? (
          <div
            className={[
              "mx-auto grid w-full gap-2",
              state?.board_size === 6
                ? "max-w-[340px] grid-cols-3"
                : state?.board_size === 9
                  ? "max-w-[360px] grid-cols-3"
                  : "max-w-[400px] grid-cols-4",
            ].join(" ")}
          >
            {board.map((tile) => {
              const selected =
                selectedPositions.includes(
                  tile.position,
                );

              const revealedCorrect =
                isFinished &&
                correctPositions.includes(
                  tile.position,
                );

              const revealedWrong =
                isFinished &&
                selected &&
                !correctPositions.includes(
                  tile.position,
                );

              const Symbol =
                SYMBOLS[tile.symbol] ?? "●";

              const symbolColor =
                COLORS[tile.color] ??
                "text-gray-700 dark:text-gray-200";

              return (
                <button
                  key={tile.position}
                  type="button"
                  disabled={interactionDisabled}
                  onClick={() =>
                    togglePosition(tile.position)
                  }
                  aria-label={`Tile position ${tile.position + 1}${
                    selected ? ", selected" : ""
                  }`}
                  aria-pressed={selected}
                  className={[
                    "relative flex aspect-square min-w-0 flex-col items-center justify-center rounded-2xl border p-2 transition-all duration-150",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500",
                    selected
                      ? "border-indigo-500 bg-indigo-50 ring-2 ring-indigo-500/20 dark:border-indigo-400 dark:bg-indigo-500/10"
                      : "border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-950",
                    !interactionDisabled && !selected
                      ? "hover:border-indigo-300 hover:bg-indigo-50/50 dark:hover:border-indigo-400/50 dark:hover:bg-indigo-500/5"
                      : "",
                    interactionDisabled
                      ? "cursor-not-allowed"
                      : "cursor-pointer active:scale-95",
                    revealedCorrect
                      ? "border-emerald-500 bg-emerald-50 dark:border-emerald-400 dark:bg-emerald-500/10"
                      : "",
                    revealedWrong
                      ? "border-red-400 bg-red-50 dark:border-red-400 dark:bg-red-500/10"
                      : "",
                  ].join(" ")}
                >
                  <span
                    className={[
                      "text-2xl sm:text-3xl",
                      symbolColor,
                    ].join(" ")}
                  >
                    {Symbol}
                  </span>

                  <span className="mt-1 text-[10px] font-medium capitalize text-gray-500 dark:text-gray-400">
                    {tile.color}
                  </span>

                  <span className="absolute left-1.5 top-1.5 text-[9px] text-gray-400 dark:text-gray-600">
                    {tile.position + 1}
                  </span>

                  {selected && (
                    <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-white dark:bg-indigo-500">
                      <Check className="h-3 w-3" />
                    </span>
                  )}

                  {revealedCorrect && (
                    <span className="absolute bottom-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-white">
                      <Check className="h-3 w-3" />
                    </span>
                  )}

                  {revealedWrong && (
                    <span className="absolute bottom-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-white">
                      <X className="h-3 w-3" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex min-h-48 items-center justify-center rounded-2xl bg-gray-50 dark:bg-gray-950">
            <div className="text-center">
              <LoaderCircle className="mx-auto h-6 w-6 animate-spin text-indigo-500" />

              <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
                Loading the memory board...
              </p>
            </div>
          </div>
        )}

        {isAnswerPhase && (
          <div className="mt-4 rounded-xl bg-gray-50 p-3 dark:bg-gray-800">
            <div className="flex items-start gap-2">
              <EyeOff className="mt-0.5 h-4 w-4 shrink-0 text-gray-500 dark:text-gray-400" />

              <p className="text-xs leading-5 text-gray-500 dark:text-gray-400">
                Tap the tiles you believe changed. You can
                deselect a tile before submitting. Your
                answer is checked by the server.
              </p>
            </div>
          </div>
        )}

        {isObservePhase && (
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
            <Clock3 className="h-4 w-4 shrink-0" />

            Study the board before observation ends.
          </div>
        )}
      </section>

      {/* Submission */}
      {isAnswerPhase &&
        !alreadySubmitted &&
        !isFinished && (
          <section className="space-y-3">
            <button
              type="button"
              disabled={
                interactionDisabled ||
                selectedPositions.length !==
                  requiredPositions
              }
              onClick={submitSelection}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-4 font-semibold text-white transition hover:bg-indigo-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-indigo-500 dark:hover:bg-indigo-600"
            >
              {submitting ? (
                <>
                  <LoaderCircle className="h-5 w-5 animate-spin" />

                  Submitting answer...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-5 w-5" />

                  Submit Answer
                </>
              )}
            </button>

            <p className="text-center text-xs text-gray-500 dark:text-gray-400">
              {selectedPositions.length} of{" "}
              {requiredPositions} positions selected
            </p>
          </section>
        )}

      {/* Waiting for opponent */}
      {alreadySubmitted && !isFinished && (
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-400/20 dark:bg-amber-500/10">
          <div className="flex items-start gap-3">
            <LoaderCircle className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-amber-600 dark:text-amber-300" />

            <div>
              <h3 className="font-semibold text-amber-900 dark:text-amber-200">
                Answer submitted
              </h3>

              <p className="mt-1 text-sm text-amber-800 dark:text-amber-300">
                Your answer has been recorded. Waiting for
                your opponent or the round to finish.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Result */}
      {isFinished && (
        <section
          className={[
            "rounded-2xl border p-4",
            isCorrect
              ? "border-emerald-200 bg-emerald-50 dark:border-emerald-400/20 dark:bg-emerald-500/10"
              : isIncorrect || isTimedOut
                ? "border-red-200 bg-red-50 dark:border-red-400/20 dark:bg-red-500/10"
                : "border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-900",
          ].join(" ")}
        >
          <div className="flex items-start gap-3">
            {isCorrect ? (
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : isIncorrect || isTimedOut ? (
              <X className="mt-0.5 h-6 w-6 shrink-0 text-red-600 dark:text-red-400" />
            ) : (
              <Brain className="mt-0.5 h-6 w-6 shrink-0 text-gray-600 dark:text-gray-300" />
            )}

            <div>
              <h3 className="font-bold text-gray-900 dark:text-white">
                {isCorrect
                  ? "Perfect memory!"
                  : isIncorrect
                    ? "Not quite."
                    : isTimedOut
                      ? "Time expired."
                      : "Memory round complete"}
              </h3>

              <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                {isCorrect
                  ? "You identified all the changed positions."
                  : isIncorrect
                    ? "Your selected positions did not match all the changes."
                    : isTimedOut
                      ? "No points were awarded for an unanswered turn."
                      : "The round has ended. Review the changed positions above."}
              </p>

              {player && (
                <p className="mt-3 text-sm font-semibold text-gray-900 dark:text-white">
                  Your points: {player.points}
                </p>
              )}

              {correctPositions.length > 0 && (
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                  Changed positions:{" "}
                  {correctPositions
                    .map((position) => position + 1)
                    .join(", ")}
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Validation errors */}
      {localError && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-400/20 dark:bg-red-500/10 dark:text-red-300"
        >
          {localError}
        </p>
      )}
    </div>
  );
}