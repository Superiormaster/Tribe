"use client";

import { useEffect, useState } from "react";

import {
  getFootballRules,
} from "@/lib/challenges/football";

import type {
  FootballPublicRules,
} from "@/utils/types/challenges";


interface FootballInstructionsModalProps {
  open: boolean;
  onClose: () => void;
}


export default function FootballInstructionsModal({
  open,
  onClose,
}: FootballInstructionsModalProps) {
  const [rules, setRules] =
    useState<FootballPublicRules | null>(null);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);


  useEffect(() => {
    if (!open || rules) {
      return;
    }

    let cancelled = false;

    async function loadRules() {
      try {
        setLoading(true);
        setError(null);

        const response =
          await getFootballRules();

        if (!cancelled) {
          setRules(response);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load football challenge instructions."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadRules();

    return () => {
      cancelled = true;
    };
  }, [open, rules]);


  useEffect(() => {
    if (!open) {
      return;
    }

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    function handleKeyDown(
      event: KeyboardEvent
    ) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      document.body.style.overflow =
        previousOverflow;

      document.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [open, onClose]);


  if (!open) {
    return null;
  }


  const selectionOrder =
    rules?.selection_order ?? [
      "result",
      "exact_score",
      "total_goals",
      "both_teams_score",
    ];


  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="football-instructions-title"
        className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950 sm:rounded-3xl"
      >
        {/* Header */}

        <div className="flex items-start justify-between gap-4 border-b border-gray-200 px-5 py-5 dark:border-gray-800 sm:px-6">
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-2xl dark:bg-indigo-500/15">
              ⚽
            </div>

            <div>
              <h2
                id="football-instructions-title"
                className="text-xl font-bold text-gray-900 dark:text-white"
              >
                How Football Challenges Work
              </h2>

              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Learn how to predict matches, earn points,
                and participate with TRBC.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close instructions"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xl text-gray-600 transition hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
          >
            ×
          </button>
        </div>


        {/* Scrollable instructions */}

        <div className="overflow-y-auto px-5 py-5 sm:px-6">

          {loading && !rules && (
            <div className="space-y-4 py-6">
              <div className="h-5 w-2/3 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />

              <div className="h-24 animate-pulse rounded-2xl bg-gray-100 dark:bg-gray-900" />

              <div className="h-24 animate-pulse rounded-2xl bg-gray-100 dark:bg-gray-900" />
            </div>
          )}


          {error && !rules && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/30">
              <p className="text-sm text-red-700 dark:text-red-400">
                {error}
              </p>

              <button
                type="button"
                onClick={() => {
                  setRules(null);
                  setError(null);
                }}
                className="mt-3 text-sm font-semibold text-red-700 underline dark:text-red-400"
              >
                Try again
              </button>
            </div>
          )}


          {rules && (
            <div className="space-y-6">

              {/* Introduction */}

              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  1. Choose a football match
                </h3>

                <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-400">
                  Select an available match from the list.
                  Choose the predictions you want to make,
                  enter your answers, review your challenge,
                  and create it.
                </p>
              </div>


              {/* Participation modes */}

              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  2. Choose your participation mode
                </h3>

                <div className="mt-3 grid gap-3 sm:grid-cols-2">

                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/20">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-lg dark:bg-emerald-900/50">
                        🎯
                      </span>

                      <h4 className="font-bold text-emerald-900 dark:text-emerald-300">
                        {rules.participation_modes.free.label}
                      </h4>
                    </div>

                    <p className="mt-3 text-sm leading-6 text-emerald-900/80 dark:text-emerald-200/80">
                      {rules.participation_modes.free.description}
                    </p>

                    <p className="mt-3 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                      No TRBC entry amount required.
                    </p>
                  </div>


                  <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/20">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-100 text-lg dark:bg-indigo-900/50">
                        🪙
                      </span>

                      <h4 className="font-bold text-indigo-900 dark:text-indigo-300">
                        {rules.participation_modes.trbc.label}
                      </h4>
                    </div>

                    <p className="mt-3 text-sm leading-6 text-indigo-900/80 dark:text-indigo-200/80">
                      {rules.participation_modes.trbc.description}
                    </p>

                    <p className="mt-3 text-xs font-semibold text-indigo-800 dark:text-indigo-300">
                      Minimum entry:{" "}
                      {rules.limits.min_entry} TRBC
                    </p>
                  </div>

                </div>

                <p className="mt-3 text-xs leading-5 text-gray-500 dark:text-gray-400">
                  Free participation is for points. TRBC
                  participation uses one total entry amount
                  for your selected predictions. Your actual
                  reward depends on the configured reward
                  rules and the outcome of your predictions.
                </p>
              </div>


              {/* Prediction types */}

              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  3. Understand the prediction types
                </h3>

                <div className="mt-3 space-y-3">

                  {selectionOrder.map((selectionType) => {
                    const selection =
                      rules.selections[
                        selectionType as keyof typeof rules.selections
                      ];

                    if (!selection) {
                      return null;
                    }

                    return (
                      <div
                        key={selectionType}
                        className="rounded-2xl border border-gray-200 p-4 dark:border-gray-800"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <h4 className="font-semibold text-gray-900 dark:text-white">
                            {selection.label}
                          </h4>

                          <span className="shrink-0 rounded-lg bg-indigo-50 px-2 py-1 text-xs font-bold text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
                            {selection.points} points
                          </span>
                        </div>

                        <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-400">
                          {selection.description}
                        </p>

                        {Number(selection.bonus_points) > 0 && (
                          <p className="mt-2 text-xs font-semibold text-amber-700 dark:text-amber-400">
                            Bonus: {selection.bonus_points} points
                          </p>
                        )}
                      </div>
                    );
                  })}

                </div>
              </div>


              {/* Points */}

              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  4. How points work
                </h3>

                <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-400">
                  Each selected prediction has a configured
                  points value. Your maximum possible points
                  are calculated from the predictions you
                  select. Your actual points depend on which
                  predictions are correct and the scoring
                  rules applied when the match is settled.
                </p>

                <div className="mt-3 rounded-2xl bg-gray-50 p-4 dark:bg-gray-900">
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">
                    Important distinction
                  </p>

                  <p className="mt-1 text-sm leading-6 text-gray-600 dark:text-gray-400">
                    Points and TRBC rewards are different.
                    Earning points does not automatically
                    mean you have earned a TRBC reward.
                  </p>
                </div>
              </div>


              {/* TRBC reward */}

              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  5. How TRBC rewards work
                </h3>

                <div className="mt-3 space-y-3 text-sm leading-6 text-gray-600 dark:text-gray-400">

                  <p>
                    In TRBC mode, you enter one total amount
                    for the challenge. The system calculates
                    a potential reward using your entry amount
                    and the selected prediction types.
                  </p>

                  <p>
                    Selecting additional prediction types
                    can change the combined reward multiplier,
                    subject to the platform's configured limit.
                    This is a platform reward formula, not
                    real-world football betting odds.
                  </p>

                  <p>
                    <strong className="text-gray-900 dark:text-white">
                      Every selected prediction must be
                      correct to qualify for the combined
                      TRBC reward.
                    </strong>
                  </p>

                  <p>
                    A displayed potential reward is not a
                    guaranteed reward. The result must be
                    verified and the challenge must be
                    settled under the platform's rules.
                  </p>

                </div>

                <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/50 dark:bg-amber-950/20">
                  <p className="text-sm font-bold text-amber-900 dark:text-amber-300">
                    Before you confirm
                  </p>

                  <ul className="mt-2 list-inside list-disc space-y-2 text-sm leading-6 text-amber-900/80 dark:text-amber-200/80">
                    <li>
                      Check your participation mode.
                    </li>

                    <li>
                      Confirm your entry amount if using TRBC.
                    </li>

                    <li>
                      Review every selected prediction.
                    </li>

                    <li>
                      Understand that the displayed reward
                      is conditional, not guaranteed.
                    </li>
                  </ul>
                </div>
              </div>


              {/* Final steps */}

              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  6. Create your challenge
                </h3>

                <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-400">
                  Once your selections and predictions are
                  ready, review the preview and create your
                  challenge. Make sure your answers and
                  participation mode are correct before
                  confirming.
                </p>
              </div>


              {/* Limits */}

              <div className="rounded-2xl border border-gray-200 p-4 dark:border-gray-800">
                <h3 className="font-bold text-gray-900 dark:text-white">
                  Current platform limits
                </h3>

                <div className="mt-3 flex items-center justify-between gap-4 text-sm">
                  <span className="text-gray-600 dark:text-gray-400">
                    Minimum TRBC entry
                  </span>

                  <span className="font-semibold text-gray-900 dark:text-white">
                    {rules.limits.min_entry} TRBC
                  </span>
                </div>

                <div className="mt-2 flex items-center justify-between gap-4 text-sm">
                  <span className="text-gray-600 dark:text-gray-400">
                    Maximum potential reward
                  </span>

                  <span className="font-semibold text-gray-900 dark:text-white">
                    {rules.limits.max_reward} TRBC
                  </span>
                </div>

                <p className="mt-3 text-xs leading-5 text-gray-500 dark:text-gray-400">
                  Reward limits and scoring values are
                  controlled by the platform configuration.
                </p>
              </div>

            </div>
          )}

        </div>


        {/* Footer */}

        <div className="border-t border-gray-200 bg-white px-5 py-4 dark:border-gray-800 dark:bg-gray-950 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-indigo-700"
          >
            Got it — choose a match
          </button>
        </div>

      </section>
    </div>
  );
}