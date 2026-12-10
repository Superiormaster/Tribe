"use client";

import { useState } from "react";
import {
  CheckCircle2,
  CircleHelp,
  Loader2,
  LockKeyhole,
  Send,
  Target,
  Zap,
} from "lucide-react";

export type SignalExample = Record<string, unknown>;

export type SignalAvailableHint = {
  id: number;
  question: string;
};

export type SignalGameState = {
  round_id: number;
  round_type: "signal";
  phase: string;

  public: {
    category?: string;
    difficulty?: string;
    prompt?: string;
    examples?: SignalExample[];
    target?: unknown;
  };

  private: {
    examples?: SignalExample[];
  };

  signals_used: number;
  signals_remaining: number;
  score: string | number;

  submitted: boolean;
  opponent_submitted: boolean;

  ends_at: string | null;

  // These become available after the backend exposes
  // signal questions without exposing their answers.
  available_signals?: SignalAvailableHint[];
};

export type SignalAction =
  | {
      action: "solve";
      value: {
        answer: string;
      };
    }
  | {
      action: "signal";
      value: {
        signal_id: number;
      };
    };

type SignalActionResponse = {
  detail?: string;

  result?: {
    id?: number;
    points_awarded?: string | number;

    result?: {
      signal_id?: number;
      question?: string;
      answer?: unknown;
      cost?: string | number;
      signals_used?: number;
      signals_remaining?: number;
      correct?: boolean;
      submitted?: boolean;
      score?: string | number;
      attempts?: number;
    };
  };

  bot?: {
    submitted?: boolean;
  };

  match?: Record<string, unknown>;

  [key: string]: unknown;
};

type SignalGameProps = {
  gameState?: SignalGameState | null;

  disabled?: boolean;
  submitting?: boolean;

  onAction: (
    action: SignalAction["action"],
    value: SignalAction["value"]
  ) => Promise<unknown>;
};

function displayValue(value: unknown): string {
  if (value === null || value === undefined) {
    return "—";
  }

  if (typeof value === "string") {
    return value;
  }

  if (
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return String(value);
  }

  return JSON.stringify(value);
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return "The action could not be completed. Please try again.";
}

function ExampleCard({
  example,
  index,
}: {
  example: SignalExample;
  index: number;
}) {
  const entries = Object.entries(example);

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-900">
      <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-gray-400 dark:text-white/35">
        Example {index + 1}
      </p>

      <div className="space-y-2">
        {entries.map(([key, value]) => (
          <div
            key={key}
            className="flex items-start justify-between gap-3"
          >
            <span className="text-xs capitalize text-gray-500 dark:text-white/45">
              {key.replaceAll("_", " ")}
            </span>

            <span className="break-words text-right text-sm font-medium text-gray-900 dark:text-white">
              {displayValue(value)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function SignalGame({
  gameState,
  disabled = false,
  submitting = false,
  onAction,
}: SignalGameProps) {
  const [answer, setAnswer] = useState("");
  const [lastHint, setLastHint] = useState<{
    question: string;
    answer: unknown;
    cost?: string | number;
  } | null>(null);

  const [feedback, setFeedback] = useState<{
    type: "success" | "error" | "info";
    message: string;
  } | null>(null);

  const [requestingSignal, setRequestingSignal] =
    useState(false);

  if (!gameState) {
    return (
      <section className="rounded-3xl border border-gray-200 bg-white p-8 text-center dark:border-gray-800 dark:bg-gray-900">
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-indigo-600 dark:text-indigo-300" />

        <p className="mt-3 text-sm font-medium text-gray-700 dark:text-white/70">
          Loading Signal puzzle
        </p>

        <p className="mt-1 text-xs text-gray-400 dark:text-white/35">
          Waiting for the server-generated puzzle.
        </p>
      </section>
    );
  }

  const puzzle = gameState.public;
  const publicExamples = puzzle.examples ?? [];
  const privateExamples = gameState.private.examples ?? [];

  const isFinished =
    gameState.phase !== "playing" ||
    gameState.submitted;

  const isDisabled =
    disabled ||
    submitting ||
    isFinished;

  const availableSignals =
    gameState.available_signals ?? [];

  const handleSolve = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    const submittedAnswer = answer.trim();

    if (!submittedAnswer || isDisabled) {
      return;
    }

    setFeedback(null);

    try {
      await onAction("solve", {
        answer: submittedAnswer,
      });

      setFeedback({
        type: "info",
        message:
          "Answer submitted. Waiting for the server to update the game.",
      });
    } catch (error) {
      setFeedback({
        type: "error",
        message: getErrorMessage(error),
      });
    }
  };

  const handleRequestSignal = async (
    signalId: number
  ) => {
    if (
      isDisabled ||
      requestingSignal ||
      gameState.signals_remaining <= 0
    ) {
      return;
    }
  
    setFeedback(null);
    setRequestingSignal(true);
  
    try {
      const response = (
        await onAction("signal", {
          signal_id: signalId,
        })
      ) as SignalActionResponse;
  
      // The actual signal response is nested.
      const signalResult = response?.result?.result;
  
      if (
        signalResult &&
        signalResult.question !== undefined
      ) {
        setLastHint({
          question: signalResult.question,
          answer: signalResult.answer,
          cost: signalResult.cost,
        });
  
        setFeedback({
          type: "success",
          message: "Signal successfully received.",
        });
  
      } else {
        setFeedback({
          type: "info",
          message:
            "Signal processed, but no question was returned.",
        });
      }
  
    } catch (error) {
      setFeedback({
        type: "error",
        message: getErrorMessage(error),
      });
  
    } finally {
      setRequestingSignal(false);
    }
  };

  return (
    <div className="w-full space-y-5">
      {/* Header */}
      <section className="rounded-3xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-indigo-400/20 dark:bg-indigo-500/10 dark:text-indigo-300">
              <Target className="h-5 w-5" />
            </div>

            <div>
              <p className="text-sm font-semibold text-gray-900 dark:text-white">
                Signal
              </p>

              <p className="text-xs capitalize text-gray-500 dark:text-white/40">
                {puzzle.category ?? "Logic puzzle"}
                {puzzle.difficulty
                  ? ` · ${puzzle.difficulty}`
                  : ""}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 dark:border-indigo-400/20 dark:bg-indigo-500/10">
            <p className="text-[10px] uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
              Your score
            </p>

            <p className="mt-0.5 text-lg font-bold text-indigo-700 dark:text-indigo-200">
              {gameState.score}
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-800/70">
            <p className="text-xs text-gray-500 dark:text-white/40">
              Signals remaining
            </p>

            <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
              {gameState.signals_remaining} / 3
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-800/70">
            <p className="text-xs text-gray-500 dark:text-white/40">
              Opponent
            </p>

            <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
              {gameState.opponent_submitted
                ? "Answer submitted"
                : "Still playing"}
            </p>
          </div>
        </div>
      </section>

      {/* Server-generated puzzle */}
      <section className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900 sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <CircleHelp className="h-4 w-4 text-indigo-600 dark:text-indigo-300" />

          <h2 className="text-xs font-semibold uppercase tracking-[0.15em] text-gray-500 dark:text-white/45">
            Solve the puzzle
          </h2>
        </div>

        <p className="text-base font-semibold leading-7 text-gray-900 dark:text-white sm:text-lg">
          {puzzle.prompt ?? "Study the puzzle and find the answer."}
        </p>

        {/* Public examples */}
        {publicExamples.length > 0 && (
          <div className="mt-5 space-y-3">
            <h3 className="text-xs font-medium text-gray-500 dark:text-white/40">
              Public examples
            </h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {publicExamples.map((example, index) => (
                <ExampleCard
                  key={`public-${index}`}
                  example={example}
                  index={index}
                />
              ))}
            </div>
          </div>
        )}

        {/* Examples private to this player */}
        {privateExamples.length > 0 && (
          <div className="mt-5 space-y-3">
            <div className="flex items-center gap-2">
              <LockKeyhole className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-300" />

              <h3 className="text-xs font-medium text-gray-500 dark:text-white/40">
                Your private examples
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {privateExamples.map((example, index) => (
                <ExampleCard
                  key={`private-${index}`}
                  example={example}
                  index={index}
                />
              ))}
            </div>
          </div>
        )}

        {/* Answer submission */}
        <form
          onSubmit={handleSolve}
          className="mt-6 space-y-3"
        >
          <label
            htmlFor="signal-answer"
            className="block text-xs font-medium text-gray-600 dark:text-white/55"
          >
            Your answer
          </label>

          <input
            id="signal-answer"
            type="text"
            value={answer}
            onChange={(event) =>
              setAnswer(event.target.value)
            }
            maxLength={100}
            autoComplete="off"
            disabled={isDisabled}
            placeholder="Enter your answer..."
            className="h-12 w-full rounded-xl border border-gray-200 bg-gray-50 px-4 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/10 disabled:cursor-not-allowed disabled:opacity-60 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:placeholder:text-white/25 dark:focus:border-indigo-400"
          />

          <button
            type="submit"
            disabled={
              isDisabled ||
              !answer.trim()
            }
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-500 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}

            {gameState.submitted
              ? "Answer submitted"
              : "Submit answer"}
          </button>
        </form>
      </section>

      {/* Signal requests */}
      <section className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-600 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-300">
            <Zap className="h-5 w-5" />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
              Request a signal
            </h3>

            <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/40">
              Signals reveal information, but using them reduces your score.
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          {[1, 2, 3].map((signalId) => {
            const used =
              signalId <= gameState.signals_used;

            return (
              <button
                key={signalId}
                type="button"
                disabled={
                  isDisabled ||
                  requestingSignal ||
                  used ||
                  gameState.signals_remaining <= 0
                }
                onClick={() =>
                  void handleRequestSignal(signalId)
                }
                className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl border border-gray-200 bg-gray-50 px-2 py-3 text-xs font-semibold text-gray-700 transition hover:border-indigo-200 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:bg-gray-800 dark:text-white/70 dark:hover:border-indigo-400/30 dark:hover:bg-indigo-500/10"
              >
                {requestingSignal && !used ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Zap className="h-4 w-4 text-amber-500" />
                )}

                <span>
                  {used
                    ? `Signal ${signalId} used`
                    : `Signal ${signalId}`}
                </span>
              </button>
            );
          })}
        </div>

        {/* Last signal response */}
        {lastHint && (
          <div className="mt-4 rounded-2xl border border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-400/20 dark:bg-indigo-500/[0.07]">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-300" />

              <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-200">
                Signal received
              </p>
            </div>

            <p className="mt-3 text-sm font-medium text-gray-900 dark:text-white">
              {lastHint.question}
            </p>

            <p className="mt-2 text-sm text-gray-700 dark:text-white/70">
              Answer: {displayValue(lastHint.answer)}
            </p>

            {lastHint.cost !== undefined && (
              <p className="mt-2 text-xs text-gray-500 dark:text-white/40">
                Score cost: {lastHint.cost}
              </p>
            )}
          </div>
        )}
      </section>

      {/* Submission feedback */}
      {feedback && (
        <div
          role="status"
          className={[
            "rounded-xl border px-4 py-3 text-xs leading-5",
            feedback.type === "error"
              ? "border-red-200 bg-red-50 text-red-700 dark:border-red-400/20 dark:bg-red-400/[0.05] dark:text-red-300"
              : feedback.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-400/20 dark:bg-emerald-400/[0.05] dark:text-emerald-300"
                : "border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-400/20 dark:bg-indigo-400/[0.05] dark:text-indigo-300",
          ].join(" ")}
        >
          {feedback.message}
        </div>
      )}

      {/* Round status */}
      {gameState.submitted && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 dark:border-emerald-400/20 dark:bg-emerald-400/[0.05]">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-300" />

          <p className="text-xs text-emerald-700 dark:text-emerald-300">
            Your answer has been submitted. Waiting for the round to finish.
          </p>
        </div>
      )}

      {gameState.phase !== "playing" && (
        <div className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-xs text-gray-600 dark:border-gray-800 dark:bg-gray-800 dark:text-white/50">
          This Signal round is no longer accepting actions.
        </div>
      )}
    </div>
  );
}