import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  CheckCircle2,
  CircleHelp,
  LockKeyhole,
  Send,
  Target,
  Zap,
} from "lucide-react-native";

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

  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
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
    <View className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-900">
      <Text className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-gray-400 dark:text-white/35">
        Example {index + 1}
      </Text>

      <View className="gap-2">
        {entries.map(([key, value]) => (
          <View
            key={key}
            className="flex-row items-start justify-between gap-3"
          >
            <Text className="flex-1 text-xs capitalize text-gray-500 dark:text-white/45">
              {key.replace(/_/g, " ")}
            </Text>

            <Text className="flex-1 text-right text-sm font-medium text-gray-900 dark:text-white">
              {displayValue(value)}
            </Text>
          </View>
        ))}
      </View>
    </View>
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
      <View className="items-center rounded-3xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
        <ActivityIndicator
          size="small"
          color="#4F46E5"
        />

        <Text className="mt-3 text-sm font-medium text-gray-700 dark:text-white/70">
          Loading Signal puzzle
        </Text>

        <Text className="mt-1 text-xs text-gray-400 dark:text-white/35">
          Waiting for the server-generated puzzle.
        </Text>
      </View>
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

  const handleSolve = async () => {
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
    } catch (error: unknown) {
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
    } catch (error: unknown) {
      setFeedback({
        type: "error",
        message: getErrorMessage(error),
      });
    } finally {
      setRequestingSignal(false);
    }
  };

  return (
    <View className="w-full gap-5">
      {/* Header */}
      <View className="rounded-3xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
        <View className="flex-row items-center justify-between gap-3">
          <View className="min-w-0 flex-1 flex-row items-center gap-3">
            <View className="h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-indigo-200 bg-indigo-50 dark:border-indigo-400/20 dark:bg-indigo-500/10">
              <Target size={20} color="#4F46E5" />
            </View>

            <View className="min-w-0 flex-1">
              <Text className="text-sm font-semibold text-gray-900 dark:text-white">
                Signal
              </Text>

              <Text className="text-xs capitalize text-gray-500 dark:text-white/40">
                {puzzle.category ?? "Logic puzzle"}
                {puzzle.difficulty
                  ? ` · ${puzzle.difficulty}`
                  : ""}
              </Text>
            </View>
          </View>

          <View className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 dark:border-indigo-400/20 dark:bg-indigo-500/10">
            <Text className="text-[10px] uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
              Your score
            </Text>

            <Text className="mt-0.5 text-lg font-bold text-indigo-700 dark:text-indigo-200">
              {gameState.score}
            </Text>
          </View>
        </View>

        <View className="mt-4 flex-row gap-3">
          <View className="flex-1 rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-800/70">
            <Text className="text-xs text-gray-500 dark:text-white/40">
              Signals remaining
            </Text>

            <Text className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
              {gameState.signals_remaining} / 3
            </Text>
          </View>

          <View className="flex-1 rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-800/70">
            <Text className="text-xs text-gray-500 dark:text-white/40">
              Opponent
            </Text>

            <Text className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
              {gameState.opponent_submitted
                ? "Answer submitted"
                : "Still playing"}
            </Text>
          </View>
        </View>
      </View>

      {/* Server-generated puzzle */}
      <View className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        <View className="mb-4 flex-row items-center gap-2">
          <CircleHelp
            size={16}
            color="#4F46E5"
          />

          <Text className="text-xs font-semibold uppercase tracking-widest text-gray-500 dark:text-white/45">
            Solve the puzzle
          </Text>
        </View>

        <Text className="text-base font-semibold leading-7 text-gray-900 dark:text-white">
          {puzzle.prompt ?? "Study the puzzle and find the answer."}
        </Text>

        {/* Public examples */}
        {publicExamples.length > 0 && (
          <View className="mt-5 gap-3">
            <Text className="text-xs font-medium text-gray-500 dark:text-white/40">
              Public examples
            </Text>

            <View className="gap-3">
              {publicExamples.map((example, index) => (
                <ExampleCard
                  key={`public-${index}`}
                  example={example}
                  index={index}
                />
              ))}
            </View>
          </View>
        )}

        {/* Private examples */}
        {privateExamples.length > 0 && (
          <View className="mt-5 gap-3">
            <View className="flex-row items-center gap-2">
              <LockKeyhole
                size={14}
                color="#4F46E5"
              />

              <Text className="text-xs font-medium text-gray-500 dark:text-white/40">
                Your private examples
              </Text>
            </View>

            <View className="gap-3">
              {privateExamples.map((example, index) => (
                <ExampleCard
                  key={`private-${index}`}
                  example={example}
                  index={index}
                />
              ))}
            </View>
          </View>
        )}

        {/* Answer submission */}
        <View className="mt-6 gap-3">
          <Text className="text-xs font-medium text-gray-600 dark:text-white/55">
            Your answer
          </Text>

          <TextInput
            value={answer}
            onChangeText={setAnswer}
            maxLength={100}
            autoCapitalize="none"
            autoCorrect={false}
            editable={!isDisabled}
            placeholder="Enter your answer..."
            placeholderTextColor="#9CA3AF"
            returnKeyType="send"
            onSubmitEditing={() => void handleSolve()}
            className="h-12 rounded-xl border border-gray-200 bg-gray-50 px-4 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          />

          <Pressable
            onPress={() => void handleSolve()}
            disabled={isDisabled || !answer.trim()}
            className={`h-12 flex-row items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 ${
              isDisabled || !answer.trim()
                ? "opacity-50"
                : "active:bg-indigo-700"
            }`}
          >
            {submitting ? (
              <ActivityIndicator
                size="small"
                color="#FFFFFF"
              />
            ) : (
              <Send size={16} color="#FFFFFF" />
            )}

            <Text className="text-sm font-semibold text-white">
              {gameState.submitted
                ? "Answer submitted"
                : "Submit answer"}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Signal requests */}
      <View className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        <View className="flex-row items-start gap-3">
          <View className="h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 dark:border-amber-400/20 dark:bg-amber-400/10">
            <Zap size={20} color="#D97706" />
          </View>

          <View className="min-w-0 flex-1">
            <Text className="text-sm font-semibold text-gray-900 dark:text-white">
              Request a signal
            </Text>

            <Text className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/40">
              Signals reveal information, but using them reduces your score.
            </Text>
          </View>
        </View>

        <View className="mt-4 flex-row gap-2">
          {(gameState.available_signals ?? []).map((signal) => {
            const used = signal.id <= gameState.signals_used;
        
            const buttonDisabled =
              isDisabled ||
              requestingSignal ||
              used ||
              gameState.signals_remaining <= 0;
        
            return (
              <Pressable
                key={signal.id}
                disabled={buttonDisabled}
                onPress={() =>
                  void handleRequestSignal(signal.id)
                }
                className={`min-h-14 flex-1 items-center justify-center gap-1 rounded-xl border border-gray-200 bg-gray-50 px-2 py-3 dark:border-gray-700 dark:bg-gray-800 ${
                  buttonDisabled ? "opacity-40" : ""
                }`}
              >
                {requestingSignal ? (
                  <ActivityIndicator
                    size="small"
                    color="#D97706"
                  />
                ) : (
                  <Zap size={16} color="#D97706" />
                )}
        
                <Text className="text-center text-xs font-semibold text-gray-700 dark:text-white/70">
                  {used
                    ? `Signal ${signal.id} used`
                    : `Signal ${signal.id}`}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Last signal response */}
        {lastHint && (
          <View className="mt-4 rounded-2xl border border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-400/20 dark:bg-indigo-500/[0.07]">
            <View className="flex-row items-center gap-2">
              <CheckCircle2
                size={16}
                color="#4F46E5"
              />

              <Text className="text-xs font-semibold text-indigo-700 dark:text-indigo-200">
                Signal received
              </Text>
            </View>

            <Text className="mt-3 text-sm font-medium text-gray-900 dark:text-white">
              {lastHint.question}
            </Text>

            <Text className="mt-2 text-sm text-gray-700 dark:text-white/70">
              Answer: {displayValue(lastHint.answer)}
            </Text>

            {lastHint.cost !== undefined && (
              <Text className="mt-2 text-xs text-gray-500 dark:text-white/40">
                Score cost: {lastHint.cost}
              </Text>
            )}
          </View>
        )}
      </View>

      {/* Submission feedback */}
      {feedback && (
        <View
          className={`rounded-xl border px-4 py-3 ${
            feedback.type === "error"
              ? "border-red-200 bg-red-50 dark:border-red-400/20 dark:bg-red-400/[0.05]"
              : feedback.type === "success"
                ? "border-emerald-200 bg-emerald-50 dark:border-emerald-400/20 dark:bg-emerald-400/[0.05]"
                : "border-indigo-200 bg-indigo-50 dark:border-indigo-400/20 dark:bg-indigo-400/[0.05]"
          }`}
        >
          <Text
            className={`text-xs leading-5 ${
              feedback.type === "error"
                ? "text-red-700 dark:text-red-300"
                : feedback.type === "success"
                  ? "text-emerald-700 dark:text-emerald-300"
                  : "text-indigo-700 dark:text-indigo-300"
            }`}
          >
            {feedback.message}
          </Text>
        </View>
      )}

      {/* Round status */}
      {gameState.submitted && (
        <View className="flex-row items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 dark:border-emerald-400/20 dark:bg-emerald-400/[0.05]">
          <CheckCircle2
            size={16}
            color="#059669"
          />

          <Text className="flex-1 text-xs text-emerald-700 dark:text-emerald-300">
            Your answer has been submitted. Waiting for the round to finish.
          </Text>
        </View>
      )}

      {gameState.phase !== "playing" && (
        <View className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 dark:border-gray-800 dark:bg-gray-800">
          <Text className="text-xs text-gray-600 dark:text-white/50">
            This Signal round is no longer accepting actions.
          </Text>
        </View>
      )}
    </View>
  );
}