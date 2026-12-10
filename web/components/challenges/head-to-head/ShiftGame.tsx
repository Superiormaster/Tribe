"use client";

import { useEffect, useState } from "react";
import {
  ArrowDownRight,
  ArrowLeftRight,
  ArrowUpRight,
  Battery,
  CheckCircle2,
  Clock3,
  Compass,
  LoaderCircle,
  Shield,
  Shuffle,
  Swords,
  Zap,
} from "lucide-react";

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

  /**
   * Compatibility with the existing component API.
   *
   * Despite the old name, this callback now receives
   * a strategic choice: A, B or C.
   */
  onMove?: (choice: ShiftChoice) => void | Promise<unknown>;

  /**
   * Optional preferred callback name for new callers.
   */
  onSelect?: (choice: ShiftChoice) => void | Promise<void>;
};

const CHOICE_DETAILS: Record<
  ShiftChoice,
  {
    title: string;
    description: string;
    risk: string;
    icon: typeof Shield;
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

  const alreadySubmitted =
    Boolean(player?.submitted);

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
    } catch {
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
    <div className="w-full space-y-5">
      {/* Header */}
      <section className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Shuffle className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />

              <span className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-600 dark:text-indigo-400">
                Tribe Shift
              </span>
            </div>

            <h2 className="mt-2 text-xl font-bold text-gray-900 dark:text-white">
              Every decision matters.
            </h2>

            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Adapt your strategy as the environment changes.
            </p>
          </div>

          <DifficultyBadge difficulty={state?.difficulty} />
        </div>

        {state && (
          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="text-gray-500 dark:text-gray-400">
                Turn {state.current_turn} of {state.total_turns}
              </span>

              <span className="font-semibold text-gray-700 dark:text-gray-300">
                {Math.round(progress)}%
              </span>
            </div>

            <div
              className="h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800"
              role="progressbar"
              aria-label="Shift turn progress"
              aria-valuemin={0}
              aria-valuemax={state.total_turns}
              aria-valuenow={state.current_turn}
            >
              <div
                className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}
      </section>

      {/* Player stats */}
      {player && (
        <section className="grid grid-cols-3 gap-3">
          <StatCard
            label="Your score"
            value={player.score}
            icon={Swords}
          />

          <StatCard
            label="Position"
            value={String(player.position)}
            icon={Compass}
          />

          <StatCard
            label="Energy"
            value={String(player.energy)}
            icon={Battery}
          />
        </section>
      )}

      {/* Environment */}
      {environment && (
        <section className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <div className="mb-4 flex items-center gap-2">
            <Compass className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />

            <h3 className="font-semibold text-gray-900 dark:text-white">
              Current environment
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-3">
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

            <EnvironmentCard
              label="Volatility"
              value={String(environment.volatility)}
              description="Environmental volatility"
            />

            <EnvironmentCard
              label="Safe points"
              value={String(environment.safe_points)}
              description="Base points for safe play"
            />

            <EnvironmentCard
              label="Risk bonus"
              value={`+${environment.risk_bonus}`}
              description="Potential aggressive bonus"
            />
          </div>
        </section>
      )}

      {/* Decision options */}
      <section className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        <div className="mb-4">
          <h3 className="font-bold text-gray-900 dark:text-white">
            Make your decision
          </h3>

          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Choose your strategy for this turn.
          </p>
        </div>

        <div className="space-y-3">
          {(
            ["A", "B", "C"] as ShiftChoice[]
          ).map((choice) => {
            const details = CHOICE_DETAILS[choice];
            const Icon = details.icon;

            const isSelected =
              selectedChoice === choice;

            const available =
              state?.choices?.includes(choice) ?? false;

            return (
              <button
                key={choice}
                type="button"
                disabled={
                  interactionDisabled || !available
                }
                onClick={() => handleSelect(choice)}
                className={[
                  "flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition",
                  "disabled:cursor-not-allowed disabled:opacity-50",
                  isSelected
                    ? "border-indigo-500 bg-indigo-50 dark:border-indigo-400 dark:bg-indigo-500/10"
                    : "border-gray-200 bg-white hover:border-indigo-300 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-950 dark:hover:border-indigo-500/50",
                ].join(" ")}
              >
                <div
                  className={[
                    "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl",
                    isSelected
                      ? "bg-indigo-600 text-white"
                      : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300",
                  ].join(" ")}
                >
                  <Icon className="h-5 w-5" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-gray-900 dark:text-white">
                      {choice}. {details.title}
                    </span>

                    <span className="rounded-full bg-gray-100 px-2 py-1 text-[9px] font-bold tracking-wider text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                      {details.risk}
                    </span>
                  </div>

                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    {details.description}
                  </p>
                </div>

                {isSelected && submitting && (
                  <LoaderCircle className="h-5 w-5 shrink-0 animate-spin text-indigo-600" />
                )}

                {isSelected && !submitting && (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                )}
              </button>
            );
          })}
        </div>

        {localError && (
          <p
            role="alert"
            className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-300"
          >
            {localError}
          </p>
        )}

        {submitting && (
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-indigo-50 p-3 text-sm text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
            <LoaderCircle className="h-4 w-4 animate-spin" />

            Submitting your decision...
          </div>
        )}

        {!submitting &&
          alreadySubmitted &&
          !isFinished && (
            <div className="mt-4 flex items-center gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
              <Clock3 className="h-4 w-4 shrink-0" />

              Your decision has been submitted. Waiting for the other player.
            </div>
          )}

        {isFinished && (
          <div className="mt-4 rounded-2xl border border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-400/20 dark:bg-indigo-500/10">
            <p className="font-semibold text-indigo-800 dark:text-indigo-300">
              {state?.phase === "expired"
                ? "This Shift round has expired."
                : "This Shift round is complete."}
            </p>

            {state?.winner_id != null && (
              <p className="mt-1 text-sm text-indigo-700 dark:text-indigo-400">
                Winner : {state.winner_username}
              </p>
            )}

            {state?.winner_id == null && (
              <p className="mt-1 text-sm text-indigo-700 dark:text-indigo-400">
                The round ended in a draw.
              </p>
            )}
          </div>
        )}
      </section>

      {/* Completed turn history */}
      {state?.history && state.history.length > 0 && (
        <section className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <h3 className="mb-4 font-semibold text-gray-900 dark:text-white">
            Your completed turns
          </h3>

          <div className="space-y-3">
            {state.history.map((entry) => (
              <div
                key={entry.turn}
                className="flex items-center justify-between gap-3 rounded-2xl border border-gray-100 p-3 dark:border-gray-800"
              >
                <div>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">
                    Turn {entry.turn} · Choice {entry.choice}
                  </p>

                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Position {entry.position_after} · Energy {entry.energy_after}
                  </p>
                </div>

                <div className="text-right">
                  <p className="font-bold text-gray-900 dark:text-white">
                    +{entry.points}
                  </p>

                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Total: {entry.score_after}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function DifficultyBadge({
  difficulty,
}: {
  difficulty?: string;
}) {
  return (
    <span className="shrink-0 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold capitalize text-indigo-700 dark:border-indigo-400/20 dark:bg-indigo-400/10 dark:text-indigo-300">
      {difficulty ?? "Loading"}
    </span>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: typeof Shield;
}) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900">
      <Icon className="mb-3 h-4 w-4 text-indigo-600 dark:text-indigo-400" />

      <p className="break-words text-xl font-bold text-gray-900 dark:text-white">
        {value}
      </p>

      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
        {label}
      </p>
    </div>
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
    <div className="rounded-2xl border border-gray-100 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-950">
      <p className="text-xs text-gray-500 dark:text-gray-400">
        {label}
      </p>

      <p className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
        {value}
      </p>

      <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-500">
        {description}
      </p>
    </div>
  );
}