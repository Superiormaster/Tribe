import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
} from "react-native";
import {
  ArrowLeftRight,
  Battery,
  CheckCircle2,
  Clock3,
  Compass,
  Shield,
  Shuffle,
  Swords,
  Zap,
  type LucideIcon,
} from "lucide-react-native";

type ShiftChoice = "A" | "B" | "C";

type ShiftEnvironment = {
  pressure: number;
  volatility: number;
  safe_points: number;
  risk_bonus: number;
};

type ShiftPlayerState = {
  score: string;
  position: number;
  energy: number;
  current_turn: number;
  submitted: boolean;
};

type ShiftHistoryEntry = {
  turn: number;
  choice: ShiftChoice;
  points: string;
  score_after: string;
  position_after: number;
  energy_after: number;
};

type ShiftGameState = {
  version: number;
  game: "shift";
  difficulty: "easy" | "medium" | "hard";
  phase: "decision" | "completed" | "expired";
  current_turn: number;
  total_turns: number;
  choices: ShiftChoice[];
  your_state: ShiftPlayerState;
  environment: ShiftEnvironment;
  history?: ShiftHistoryEntry[];
  winner_id?: string | number | null;
  winner_username?: string | null;
};

type ShiftGameProps = {
  disabled?: boolean;
  submitting?: boolean;
  gameState?: ShiftGameState | null;
  onMove?: (choice: ShiftChoice) => void | Promise<unknown>;
  onSelect?: (choice: ShiftChoice) => void | Promise<void>;
};

const CHOICE_DETAILS: Record<
  ShiftChoice,
  {
    title: string;
    description: string;
    risk: string;
    icon: LucideIcon;
  }
> = {
  A: {
    title: "Play Safe",
    description: "Choose the conservative route.",
    risk: "LOW RISK",
    icon: Shield,
  },
  B: {
    title: "Stay Balanced",
    description: "Adapt to your current position.",
    risk: "BALANCED",
    icon: ArrowLeftRight,
  },
  C: {
    title: "Take the Risk",
    description: "Pursue a potentially larger score.",
    risk: "HIGH RISK",
    icon: Zap,
  },
};

export default function ShiftGame({
  disabled = false,
  submitting = false,
  gameState,
  onMove,
  onSelect,
}: ShiftGameProps) {
  const [selectedChoice, setSelectedChoice] =
    useState<ShiftChoice | null>(null);

  const [localError, setLocalError] =
    useState<string | null>(null);

  useEffect(() => {
    setSelectedChoice(null);
    setLocalError(null);
  }, [
    gameState?.current_turn,
    gameState?.your_state?.submitted,
  ]);

  const state = gameState;
  const player = state?.your_state;
  const environment = state?.environment;

  const isFinished =
    state?.phase === "completed" ||
    state?.phase === "expired";

  const alreadySubmitted = Boolean(player?.submitted);

  const interactionDisabled =
    disabled ||
    submitting ||
    !state ||
    isFinished ||
    alreadySubmitted;

  const handleSelect = async (choice: ShiftChoice) => {
    if (interactionDisabled) return;

    if (!state?.choices?.includes(choice)) {
      setLocalError("This choice is not available.");
      return;
    }

    const callback = onSelect ?? onMove;

    if (!callback) {
      setLocalError(
        "Shift is not connected to the game submission handler.",
      );
      return;
    }

    setSelectedChoice(choice);
    setLocalError(null);

    try {
      await callback(choice);
    } catch (error: unknown) {
      setSelectedChoice(null);
      setLocalError(
        "Your decision could not be submitted. Please try again.",
      );
    }
  };

  const progress =
    state && state.total_turns > 0
      ? Math.min(
          100,
          (state.current_turn / state.total_turns) * 100,
        )
      : 0;

  return (
    <View className="w-full gap-5">
      {/* Header */}
      <View className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        <View className="flex-row items-start justify-between gap-4">
          <View className="flex-1">
            <View className="flex-row items-center gap-2">
              <Shuffle
                size={20}
                color="#4F46E5"
              />

              <Text className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
                Tribe Shift
              </Text>
            </View>

            <Text className="mt-2 text-xl font-bold text-gray-900 dark:text-white">
              Every decision matters.
            </Text>

            <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Adapt your strategy as the environment changes.
            </Text>
          </View>

          <DifficultyBadge difficulty={state?.difficulty} />
        </View>

        {state && (
          <View className="mt-5">
            <View className="mb-2 flex-row items-center justify-between">
              <Text className="text-xs text-gray-500 dark:text-gray-400">
                Turn {state.current_turn} of {state.total_turns}
              </Text>

              <Text className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                {Math.round(progress)}%
              </Text>
            </View>

            <View className="h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
              <View
                className="h-full rounded-full bg-indigo-600"
                style={{ width: `${progress}%` }}
              />
            </View>
          </View>
        )}
      </View>

      {/* Player stats */}
      {player && (
        <View className="flex-row gap-3">
          <View className="flex-1">
            <StatCard
              label="Your score"
              value={player.score}
              icon={Swords}
            />
          </View>

          <View className="flex-1">
            <StatCard
              label="Position"
              value={String(player.position)}
              icon={Compass}
            />
          </View>

          <View className="flex-1">
            <StatCard
              label="Energy"
              value={String(player.energy)}
              icon={Battery}
            />
          </View>
        </View>
      )}

      {/* Environment */}
      {environment && (
        <View className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <View className="mb-4 flex-row items-center gap-2">
            <Compass size={16} color="#4F46E5" />

            <Text className="font-semibold text-gray-900 dark:text-white">
              Current environment
            </Text>
          </View>

          <View className="flex-row flex-wrap gap-3">
            <View className="w-[48%] flex-1">
              <EnvironmentCard
                label="Pressure"
                value={String(environment.pressure)}
                description={
                  environment.pressure > 0
                    ? "Positive pressure"
                    : environment.pressure < 0
                      ? "Negative pressure"
                      : "Neutral pressure"
                }
              />
            </View>

            <View className="w-[48%] flex-1">
              <EnvironmentCard
                label="Volatility"
                value={String(environment.volatility)}
                description="Environmental volatility"
              />
            </View>

            <View className="w-[48%] flex-1">
              <EnvironmentCard
                label="Safe points"
                value={String(environment.safe_points)}
                description="Base points for safe play"
              />
            </View>

            <View className="w-[48%] flex-1">
              <EnvironmentCard
                label="Risk bonus"
                value={`+${environment.risk_bonus}`}
                description="Potential aggressive bonus"
              />
            </View>
          </View>
        </View>
      )}

      {/* Decision options */}
      <View className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        <View className="mb-4">
          <Text className="font-bold text-gray-900 dark:text-white">
            Make your decision
          </Text>

          <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Choose your strategy for this turn.
          </Text>
        </View>

        <View className="gap-3">
          {(["A", "B", "C"] as ShiftChoice[]).map((choice) => {
            const details = CHOICE_DETAILS[choice];
            const Icon = details.icon;

            const isSelected = selectedChoice === choice;

            const available =
              state?.choices?.includes(choice) ?? false;

            return (
              <Pressable
                key={choice}
                disabled={interactionDisabled || !available}
                onPress={() => handleSelect(choice)}
                className={`flex-row items-center gap-4 rounded-2xl border p-4 ${
                  isSelected
                    ? "border-indigo-500 bg-indigo-50 dark:border-indigo-400 dark:bg-indigo-500/10"
                    : "border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950"
                } ${
                  interactionDisabled || !available
                    ? "opacity-50"
                    : ""
                }`}
              >
                <View
                  className={`h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                    isSelected
                      ? "bg-indigo-600"
                      : "bg-gray-100 dark:bg-gray-800"
                  }`}
                >
                  <Icon
                    size={20}
                    color={isSelected ? "#FFFFFF" : "#6B7280"}
                  />
                </View>

                <View className="min-w-0 flex-1">
                  <View className="flex-row flex-wrap items-center gap-2">
                    <Text className="font-bold text-gray-900 dark:text-white">
                      {choice}. {details.title}
                    </Text>

                    <View className="rounded-full bg-gray-100 px-2 py-1 dark:bg-gray-800">
                      <Text className="text-[9px] font-bold tracking-wider text-gray-500 dark:text-gray-400">
                        {details.risk}
                      </Text>
                    </View>
                  </View>

                  <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    {details.description}
                  </Text>
                </View>

                {isSelected && submitting && (
                  <ActivityIndicator
                    size="small"
                    color="#4F46E5"
                  />
                )}

                {isSelected && !submitting && (
                  <CheckCircle2
                    size={20}
                    color="#4F46E5"
                  />
                )}
              </Pressable>
            );
          })}
        </View>

        {localError && (
          <View className="mt-4 rounded-xl bg-red-50 p-3 dark:bg-red-500/10">
            <Text className="text-sm text-red-600 dark:text-red-300">
              {localError}
            </Text>
          </View>
        )}

        {submitting && (
          <View className="mt-4 flex-row items-center gap-2 rounded-xl bg-indigo-50 p-3 dark:bg-indigo-500/10">
            <ActivityIndicator
              size="small"
              color="#4338CA"
            />

            <Text className="flex-1 text-sm text-indigo-700 dark:text-indigo-300">
              Submitting your decision...
            </Text>
          </View>
        )}

        {!submitting && alreadySubmitted && !isFinished && (
          <View className="mt-4 flex-row items-center gap-2 rounded-xl bg-amber-50 p-3 dark:bg-amber-500/10">
            <Clock3 size={16} color="#D97706" />

            <Text className="flex-1 text-sm text-amber-800 dark:text-amber-300">
              Your decision has been submitted. Waiting for the other player.
            </Text>
          </View>
        )}

        {isFinished && (
          <View className="mt-4 rounded-2xl border border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-400/20 dark:bg-indigo-500/10">
            <Text className="font-semibold text-indigo-800 dark:text-indigo-300">
              {state?.phase === "expired"
                ? "This Shift round has expired."
                : "This Shift round is complete."}
            </Text>

            {state?.winner_id != null && (
              <Text className="mt-1 text-sm text-indigo-700 dark:text-indigo-400">
                Winner : {state.winner_username}
              </Text>
            )}

            {state?.winner_id == null && (
              <Text className="mt-1 text-sm text-indigo-700 dark:text-indigo-400">
                The round ended in a draw.
              </Text>
            )}
          </View>
        )}
      </View>

      {/* Completed turn history */}
      {state?.history && state.history.length > 0 && (
        <View className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <Text className="mb-4 font-semibold text-gray-900 dark:text-white">
            Your completed turns
          </Text>

          <View className="gap-3">
            {state.history.map((entry) => (
              <View
                key={entry.turn}
                className="flex-row items-center justify-between gap-3 rounded-2xl border border-gray-100 p-3 dark:border-gray-800"
              >
                <View className="flex-1">
                  <Text className="text-sm font-semibold text-gray-900 dark:text-white">
                    Turn {entry.turn} · Choice {entry.choice}
                  </Text>

                  <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Position {entry.position_after} · Energy {entry.energy_after}
                  </Text>
                </View>

                <View className="items-end">
                  <Text className="font-bold text-gray-900 dark:text-white">
                    +{entry.points}
                  </Text>

                  <Text className="text-xs text-gray-500 dark:text-gray-400">
                    Total: {entry.score_after}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

function DifficultyBadge({
  difficulty,
}: {
  difficulty?: string;
}) {
  return (
    <View className="shrink-0 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 dark:border-indigo-400/20 dark:bg-indigo-400/10">
      <Text className="text-xs font-semibold capitalize text-indigo-700 dark:text-indigo-300">
        {difficulty ?? "Loading"}
      </Text>
    </View>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
}) {
  return (
    <View className="rounded-2xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900">
      <Icon
        size={16}
        color="#4F46E5"
      />

      <Text className="mt-3 text-xl font-bold text-gray-900 dark:text-white">
        {value}
      </Text>

      <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
        {label}
      </Text>
    </View>
  );
}

function EnvironmentCard({
  label,
  value,
  description,
}: {
  label: string;
  value: string;
  description: string;
}) {
  return (
    <View className="rounded-2xl border border-gray-100 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-950">
      <Text className="text-xs text-gray-500 dark:text-gray-400">
        {label}
      </Text>

      <Text className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
        {value}
      </Text>

      <Text className="mt-1 text-[11px] text-gray-500 dark:text-gray-500">
        {description}
      </Text>
    </View>
  );
}