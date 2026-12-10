"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

import AppLink from "@/components/AppLink";

import {
  createFootballChallenge,
  getFootballMatchOptions,
  getFootballRules,
  previewFootballChallenge,
  type FootballMatchOptions,
  type FootballPreview,
} from "@/lib/challenges/football";

import type {
  FootballPublicRules,
} from "@/utils/types/challenges";

import { useNavigation } from "@/utils/useNavigation";


const selectionLabels: Record<string, string> = {
  result: "Match Result",
  exact_score: "Exact Score",
  total_goals: "Total Goals",
  both_teams_score: "Both Teams To Score",
};

type PredictionValues = {
  result: "" | "home" | "draw" | "away";
  homeScore: string;
  awayScore: string;
  totalGoals: string;
  bothTeamsScore: "" | "yes" | "no";
};

const INITIAL_PREDICTIONS: PredictionValues = {
  result: "",
  homeScore: "",
  awayScore: "",
  totalGoals: "",
  bothTeamsScore: "",
};

function getTeamName(
  team:
    | string
    | {
        id: number;
        name: string;
      }
    | null
    | undefined
): string {
  if (typeof team === "string") {
    return team;
  }

  if (team && typeof team.name === "string") {
    return team.name;
  }

  return "Unknown team";
}

function getPredictionDisplay(
  type: string,
  prediction: FootballPreview["prediction"],
  homeTeamName: string,
  awayTeamName: string
): string {
  switch (type) {
    case "result":
      if (prediction.result === "home") {
        return `${homeTeamName} to win`;
      }

      if (prediction.result === "draw") {
        return "Draw";
      }

      if (prediction.result === "away") {
        return `${awayTeamName} to win`;
      }

      return "Not selected";

    case "exact_score":
      if (
        prediction.home_score !== null &&
        prediction.away_score !== null
      ) {
        return `${prediction.home_score} — ${prediction.away_score}`;
      }

      return "Not selected";

    case "total_goals":
      if (prediction.total_goals !== null) {
        return `${prediction.total_goals} goals`;
      }

      return "Not selected";

    case "both_teams_score":
      if (prediction.both_teams_score === true) {
        return "Yes";
      }

      if (prediction.both_teams_score === false) {
        return "No";
      }

      return "Not selected";

    default:
      return "Not selected";
  }
}

export default function CreateFootballChallengePage() {
  const searchParams = useSearchParams();
  const { push } = useNavigation();
  const [predictions, setPredictions] =
  useState<PredictionValues>(
    INITIAL_PREDICTIONS
  );

  const matchId = Number(
    searchParams.get("match")
  );

  const [options, setOptions] =
    useState<FootballMatchOptions | null>(null);

  const [selected, setSelected] =
    useState<string[]>([]);

  const [preview, setPreview] =
    useState<FootballPreview | null>(null);

  const [rules, setRules] =
    useState<FootballPublicRules | null>(null);
  
  const [entryAmount, setEntryAmount] =
    useState("");
  
  const [rulesLoading, setRulesLoading] =
    useState(true);

  const [loading, setLoading] =
    useState(true);

  const [previewing, setPreviewing] =
    useState(false);

  const [creating, setCreating] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);
  
  type ParticipationMode = "free" | "trbc";

  const [participationMode, setParticipationMode] =
    useState<ParticipationMode>("free");

  function updatePrediction<K extends keyof PredictionValues>(
    field: K,
    value: PredictionValues[K]
  ) {
    setPreview(null);
  
    setPredictions((current) => ({
      ...current,
      [field]: value,
    }));
  }
  
  function validatePredictions(): string | null {
    if (selected.includes("result")) {
      if (!predictions.result) {
        return "Choose a match result.";
      }
    }
  
    if (selected.includes("exact_score")) {
      if (
        predictions.homeScore === "" ||
        predictions.awayScore === ""
      ) {
        return "Enter the home and away scores.";
      }
  
      const home = Number(predictions.homeScore);
      const away = Number(predictions.awayScore);
  
      if (
        !Number.isInteger(home) ||
        !Number.isInteger(away) ||
        home < 0 ||
        away < 0
      ) {
        return "Scores must be whole numbers greater than or equal to 0.";
      }
  
      if (home > 30 || away > 30) {
        return "Please enter realistic football scores.";
      }
    }
  
    if (selected.includes("total_goals")) {
      if (predictions.totalGoals === "") {
        return "Enter the predicted total number of goals.";
      }
  
      const total = Number(predictions.totalGoals);
  
      if (
        !Number.isInteger(total) ||
        total < 0
      ) {
        return "Total goals must be a whole number.";
      }
  
      if (total > 30) {
        return "Please enter a realistic total-goals prediction.";
      }
    }
  
    if (selected.includes("both_teams_score")) {
      if (!predictions.bothTeamsScore) {
        return "Choose Yes or No for both teams to score.";
      }
    }
  
    return null;
  }
  
  function validateEntryAmount(): string | null {
    if (participationMode === "free") {
      return null;
    }
  
    if (!rules) {
      return "Football rules are not available yet.";
    }
  
    if (!entryAmount.trim()) {
      return "Enter the amount you want to use.";
    }
  
    const amount = Number(entryAmount);
    const minimum = Number(rules.limits.min_entry);
  
    if (!Number.isFinite(amount) || amount <= 0) {
      return "Enter a valid TRBC amount.";
    }
  
    if (amount < minimum) {
      return `The minimum amount is ${rules.limits.min_entry} TRBC.`;
    }
  
    return null;
  }
  
  useEffect(() => {
    let active = true;
  
    async function loadRules() {
      try {
        setRulesLoading(true);
  
        const data = await getFootballRules();
  
        if (!active) {
          return;
        }
  
        setRules(data);
  
        // Start with the backend-configured minimum.
        setEntryAmount(data.limits.min_entry);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load football rules."
          );
        }
      } finally {
        if (active) {
          setRulesLoading(false);
        }
      }
    }
  
    void loadRules();
  
    return () => {
      active = false;
    };
  }, []);
  
  useEffect(() => {
    if (
      selected.includes("exact_score") &&
      selected.includes("total_goals") &&
      predictions.homeScore !== "" &&
      predictions.awayScore !== ""
    ) {
      const home = Number(
        predictions.homeScore
      );
  
      const away = Number(
        predictions.awayScore
      );
  
      if (
        Number.isInteger(home) &&
        Number.isInteger(away)
      ) {
        setPredictions((current) => ({
          ...current,
          totalGoals: String(
            home + away
          ),
        }));
      }
    }
  }, [
    selected,
    predictions.homeScore,
    predictions.awayScore,
  ]);

  useEffect(() => {
    if (!Number.isInteger(matchId) || matchId <= 0) {
      setError("Invalid football match.");
      setLoading(false);
      return;
    }

    let active = true;

    async function load() {
      try {
        setLoading(true);
        setError(null);

        const data =
          await getFootballMatchOptions(
            matchId
          );

        if (active) {
          setOptions(data);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load prediction options."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [matchId]);

  const canPreview =
    selected.length > 0 &&
    validatePredictions() === null;

  function toggleSelection(type: string) {
    setPreview(null);

    setSelected((current) =>
      current.includes(type)
        ? current.filter(
            (item) => item !== type
          )
        : [...current, type]
    );
  }

  async function handlePreview() {
    if (!selected.length) {
      return;
    }
  
    const amountError = validateEntryAmount();
  
    if (amountError) {
      setError(amountError);
      return;
    }
  
    const validationError = validatePredictions();
  
    if (validationError) {
      setError(validationError);
      return;
    }
  
    try {
      setPreviewing(true);
      setError(null);
  
      const result = await previewFootballChallenge(
        matchId,
        selected,
        {
          predicted_result: predictions.result || null,
      
          predicted_home_score:
            predictions.homeScore === ""
              ? null
              : Number(predictions.homeScore),
      
          predicted_away_score:
            predictions.awayScore === ""
              ? null
              : Number(predictions.awayScore),
      
          predicted_total_goals:
            predictions.totalGoals === ""
              ? null
              : Number(predictions.totalGoals),
      
          predicted_both_teams_score:
            predictions.bothTeamsScore === ""
              ? null
              : predictions.bothTeamsScore === "yes",
        },
        participationMode,
        entryAmount
      );
  
      setPreview(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to calculate prediction preview."
      );
    } finally {
      setPreviewing(false);
    }
  }

  async function handleCreate() {
    if (!preview || !options) {
      return;
    }
  
    const amountError = validateEntryAmount();
  
    if (amountError) {
      setError(amountError);
      setPreview(null);
      return;
    }
  
    try {
      setCreating(true);
      setError(null);
  
      const homeTeamName = getTeamName(
        options.match.home_team
      );
  
      const awayTeamName = getTeamName(
        options.match.away_team
      );
  
      const result = await createFootballChallenge({
        title: `${homeTeamName} vs ${awayTeamName}`,
  
        match_id: matchId,
  
        selections: selected,
  
        participation_mode: participationMode,

        entry_amount:
          participationMode === "trbc"
            ? entryAmount
            : "0",
  
        predicted_result: predictions.result || null,
  
        predicted_home_score:
          predictions.homeScore === ""
            ? null
            : Number(predictions.homeScore),
  
        predicted_away_score:
          predictions.awayScore === ""
            ? null
            : Number(predictions.awayScore),
  
        predicted_total_goals:
          predictions.totalGoals === ""
            ? null
            : Number(predictions.totalGoals),
  
        predicted_both_teams_score:
          predictions.bothTeamsScore === ""
            ? null
            : predictions.bothTeamsScore === "yes",
  
        min_participants: 1,
      });
  
      push(
        `/challenges/football/bets/${result.challenge.id}`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create challenge."
      );
    } finally {
      setCreating(false);
    }
  }
  

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="mx-auto max-w-2xl px-4 py-8">
          <div className="h-8 w-56 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />

          <div className="mt-6 h-96 animate-pulse rounded-2xl bg-white dark:bg-gray-900" />
        </div>
      </main>
    );
  }


  if (error && !options) {
    return (
      <main className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="mx-auto max-w-2xl px-4 py-12 text-center">

          <h1 className="text-xl font-bold text-gray-900 dark:text-white">
            Unable to load match
          </h1>

          <p className="mt-2 text-sm text-red-600 dark:text-red-400">
            {error}
          </p>

          <AppLink
            href="/challenges/football"
            className="mt-5 inline-flex rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white"
          >
            Back to Football
          </AppLink>

        </div>
      </main>
    );
  }


  const match = options?.match;

  const homeTeamName =
    getTeamName(match?.home_team);

  const awayTeamName =
    getTeamName(match?.away_team);


  return (
    <main className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6">

        <AppLink
          href="/challenges/football"
          className="text-sm font-medium text-gray-500 hover:text-indigo-600 dark:text-gray-400"
        >
          ← Football Matches
        </AppLink>


        <div className="mt-6">

          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Create Football Challenge
          </p>

          <h1 className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
            {homeTeamName} vs {awayTeamName}
          </h1>

          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            Choose the predictions participants will make.
          </p>

        </div>

        <section className="mt-6">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">
            Participation Mode
          </h2>
        
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Choose how you want to participate in this challenge.
          </p>
        
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {(["free", "trbc"] as const).map((mode) => {
              const config = rules?.participation_modes[mode];
              const active = participationMode === mode;
        
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setParticipationMode(mode);
                    setPreview(null);
                    setError(null);
                  }}
                  className={`rounded-2xl border p-4 text-left transition ${
                    active
                      ? "border-indigo-500 bg-indigo-50 ring-2 ring-indigo-500/20 dark:border-indigo-500 dark:bg-indigo-950/30"
                      : "border-gray-200 bg-white hover:border-indigo-300 dark:border-gray-800 dark:bg-gray-900"
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-bold text-gray-900 dark:text-white">
                      {config?.label ?? mode}
                    </h3>
        
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                        active
                          ? "border-indigo-600 bg-indigo-600 text-white"
                          : "border-gray-300 dark:border-gray-600"
                      }`}
                    >
                      {active && "✓"}
                    </span>
                  </div>
        
                  <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                    {config?.description}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
  
        {participationMode === "trbc" ? (
          <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              Your Entry Amount
            </h2>
          
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Choose how much TRBC you want to use for this challenge.
            </p>
          
            <label
              htmlFor="football-entry-amount"
              className="mt-5 block text-sm font-semibold text-gray-700 dark:text-gray-300"
            >
              Amount (TRBC)
            </label>
          
            <div className="mt-2 flex items-center gap-3">
              <input
                id="football-entry-amount"
                type="number"
                inputMode="decimal"
                min={rules?.limits.min_entry}
                step="0.01"
                value={entryAmount}
                disabled={rulesLoading || !rules}
                onChange={(event) => {
                  setEntryAmount(event.target.value);
                  setPreview(null);
                  setError(null);
                }}
                placeholder={
                  rules
                    ? `Minimum ${rules.limits.min_entry}`
                    : "Loading minimum..."
                }
                className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-lg font-bold text-gray-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              />
          
              <span className="shrink-0 text-sm font-bold text-indigo-600 dark:text-indigo-400">
                TRBC
              </span>
            </div>
          
            {rules && (
              <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
                Minimum entry amount:{" "}
                <span className="font-semibold text-gray-700 dark:text-gray-300">
                  {rules.limits.min_entry} TRBC
                </span>
              </p>
            )}
          </section>
        ) : (
          <div className="mt-5 rounded-2xl border border-gray-200 bg-gray-50 p-5 dark:border-gray-800 dark:bg-gray-800/50">
            <h3 className="font-bold text-gray-900 dark:text-white">
              Free Participation
            </h3>
        
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              No TRBC entry amount is required. You can earn points
              for correct predictions, but this mode does not provide
              a TRBC reward.
            </p>
          </div>
        )}

        <section className="mt-6 space-y-3">

          {options?.selections.map((item) => {

            const isSelected =
              selected.includes(item.type);

            return (
              <button
                key={item.type}
                type="button"
                disabled={item.available === false}
                onClick={() =>
                  toggleSelection(item.type)
                }
                className={`w-full rounded-2xl border p-5 text-left transition ${
                  isSelected
                    ? "border-indigo-500 bg-indigo-50 ring-2 ring-indigo-500/20 dark:border-indigo-500 dark:bg-indigo-950/30"
                    : "border-gray-200 bg-white hover:border-indigo-300 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-indigo-700"
                } ${
                  !item.available
                    ? "cursor-not-allowed opacity-50"
                    : ""
                }`}
              >

                <div className="flex items-center min-w-0 justify-between gap-4">

                  <div className="min-w-0 flex-1">

                    <h2 className="font-semibold text-gray-900 dark:text-white">
                      {selectionLabels[item.type] ??
                        item.label}
                    </h2>

                    <div className="mt-2 flex flex-wrap gap-2 text-xs">

                      <span className="rounded-full bg-indigo-50 px-2.5 py-1 font-semibold text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300">
                        +{item.points} points
                      </span>
  
                      <span className="min-w-0 max-w-full whitespace-normal break-words rounded-full bg-indigo-50 px-2.5 py-1 font-semibold text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300">
                        {item.description}
                      </span>

                      {Number(item.bonus_points) > 0 && (
                        <span className="rounded-full bg-green-50 px-2.5 py-1 font-semibold text-green-700 dark:bg-green-950/30 dark:text-green-400">
                          +{item.bonus_points} bonus points
                        </span>
                      )}

                    </div>

                  </div>

                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${
                      isSelected
                        ? "border-indigo-600 bg-indigo-600 text-white"
                        : "border-gray-300 dark:border-gray-600"
                    }`}
                  >
                    {isSelected && "✓"}
                  </span>

                </div>

              </button>
            );
          })}

        </section>

        {selected.length > 0 && (
          <section className="mt-6 space-y-4">
            <div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                Your Predictions
              </h2>
        
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Enter your predictions for this match.
              </p>
            </div>
        
            {selected.includes("result") && (
              <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
                <div className="mb-4">
                  <h3 className="font-semibold text-gray-900 dark:text-white">
                    Match Result
                  </h3>
        
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Who will win the match?
                  </p>
                </div>
        
                <div className="grid grid-cols-3 gap-2">
                  {[
                    {
                      value: "home" as const,
                      label: homeTeamName,
                    },
                    {
                      value: "draw" as const,
                      label: "Draw",
                    },
                    {
                      value: "away" as const,
                      label: awayTeamName,
                    },
                  ].map((option) => {
                    const active =
                      predictions.result === option.value;
        
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() =>
                          updatePrediction(
                            "result",
                            option.value
                          )
                        }
                        className={`min-h-16 rounded-xl border px-3 py-3 text-sm font-semibold transition ${
                          active
                            ? "border-indigo-500 bg-indigo-50 text-indigo-700 ring-2 ring-indigo-500/20 dark:border-indigo-500 dark:bg-indigo-950/40 dark:text-indigo-300"
                            : "border-gray-200 bg-gray-50 text-gray-700 hover:border-indigo-300 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
        
            {selected.includes("exact_score") && (
              <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
                <div className="mb-4">
                  <h3 className="font-semibold text-gray-900 dark:text-white">
                    Exact Score
                  </h3>
        
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Predict the final score.
                  </p>
                </div>
        
                <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-3">
                  <div>
                    <label className="mb-2 block text-xs font-semibold text-gray-500 dark:text-gray-400">
                      {homeTeamName}
                    </label>
        
                    <input
                      type="number"
                      min={0}
                      max={30}
                      inputMode="numeric"
                      value={predictions.homeScore}
                      onChange={(event) =>
                        updatePrediction(
                          "homeScore",
                          event.target.value
                        )
                      }
                      placeholder="0"
                      className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-center text-2xl font-bold text-gray-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                    />
                  </div>
        
                  <span className="pb-3 text-xl font-bold text-gray-400">
                    —
                  </span>
        
                  <div>
                    <label className="mb-2 block text-xs font-semibold text-gray-500 dark:text-gray-400">
                      {awayTeamName}
                    </label>
        
                    <input
                      type="number"
                      min={0}
                      max={30}
                      inputMode="numeric"
                      value={predictions.awayScore}
                      onChange={(event) =>
                        updatePrediction(
                          "awayScore",
                          event.target.value
                        )
                      }
                      placeholder="0"
                      className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-center text-2xl font-bold text-gray-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                    />
                  </div>
                </div>
        
                {predictions.homeScore !== "" &&
                  predictions.awayScore !== "" && (
                    <div className="mt-4 rounded-xl bg-indigo-50 px-4 py-3 text-center text-sm font-semibold text-indigo-700 dark:bg-indigo-950/30 dark:text-indigo-300">
                      Predicted score:{" "}
                      {predictions.homeScore} —{" "}
                      {predictions.awayScore}
                    </div>
                  )}
              </div>
            )}
        
            {selected.includes("total_goals") && (
              <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
                <div className="mb-4">
                  <h3 className="font-semibold text-gray-900 dark:text-white">
                    Total Goals
                  </h3>
        
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    How many goals will be scored in total?
                  </p>
                </div>
        
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min={0}
                    max={30}
                    inputMode="numeric"
                    value={predictions.totalGoals}
                    onChange={(event) =>
                      updatePrediction(
                        "totalGoals",
                        event.target.value
                      )
                    }
                    placeholder="e.g. 3"
                    className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-4 text-center text-2xl font-bold text-gray-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                  />
        
                  <span className="shrink-0 text-sm font-semibold text-gray-500 dark:text-gray-400">
                    goals
                  </span>
                </div>
              </div>
            )}
        
            {selected.includes("both_teams_score") && (
              <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
                <div className="mb-4">
                  <h3 className="font-semibold text-gray-900 dark:text-white">
                    Both Teams To Score
                  </h3>
        
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Will both teams score at least one goal?
                  </p>
                </div>
        
                <div className="grid grid-cols-2 gap-3">
                  {[
                    {
                      value: "yes" as const,
                      label: "Yes",
                    },
                    {
                      value: "no" as const,
                      label: "No",
                    },
                  ].map((option) => {
                    const active =
                      predictions.bothTeamsScore ===
                      option.value;
        
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() =>
                          updatePrediction(
                            "bothTeamsScore",
                            option.value
                          )
                        }
                        className={`rounded-xl border px-4 py-4 text-sm font-bold transition ${
                          active
                            ? "border-indigo-500 bg-indigo-50 text-indigo-700 ring-2 ring-indigo-500/20 dark:border-indigo-500 dark:bg-indigo-950/40 dark:text-indigo-300"
                            : "border-gray-200 bg-gray-50 text-gray-700 hover:border-indigo-300 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        )}

        {error && (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
            {error}
          </div>
        )}

        {!preview && (
          <button
            type="button"
            disabled={
              !canPreview ||
              previewing ||
              rulesLoading ||
              !rules ||
              validateEntryAmount() !== null
            }
            onClick={() => void handlePreview()}
            className="mt-6 w-full rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-gray-300 dark:disabled:bg-gray-800"
          >
            {previewing
              ? "Calculating..."
              : "Preview Challenge"}
          </button>
        )}


        {preview && (
          <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">

            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              Preview
            </h2>

            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {getTeamName(
                preview.match.home_team
              )}{" "}
              vs{" "}
              {getTeamName(
                preview.match.away_team
              )}
            </p>


            <div className="mt-5 space-y-3">

              {preview.selections.map((item) => {
                const predictionText =
                  getPredictionDisplay(
                    item.type,
                    preview.prediction,
                    getTeamName(
                      preview.match.home_team
                    ),
                    getTeamName(
                      preview.match.away_team
                    )
                  );
              
                return (
                  <div
                    key={item.type}
                    className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-800/60"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                          {item.label}
                        </p>
              
                        <p className="mt-1 text-base font-bold text-gray-900 dark:text-white">
                          {predictionText}
                        </p>
                      </div>
              
                      <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300">
                        {item.points} pts
                      </span>
                    </div>
              
                    {Number(item.bonus_points) > 0 && (
                      <p className="mt-2 text-xs font-medium text-green-600 dark:text-green-400">
                        +{item.bonus_points} bonus points
                      </p>
                    )}
                  </div>
                );
              })}

            </div>


            <div className="my-5 border-t border-gray-200 dark:border-gray-800" />

  
            <div className="my-5 border-t border-gray-200 dark:border-gray-800" />

            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-5 dark:border-indigo-900/60 dark:bg-indigo-950/20">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                Potential TRBC Reward
              </h3>
            
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                Your potential reward is calculated from your entry amount
                and the selected prediction types.
              </p>
            
              <div className="mt-5 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    Your entry
                  </span>
            
                  <span className="font-bold text-gray-900 dark:text-white">
                    {preview.reward_preview.entry_amount} TRBC
                  </span>
                </div>
            
                <div className="flex items-center justify-between gap-4">
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    Combined multiplier
                  </span>
            
                  <span className="font-semibold text-gray-900 dark:text-white">
                    {preview.reward_preview.combined_multiplier}×
                  </span>
                </div>
            
                <div className="rounded-xl bg-white p-4 dark:bg-gray-900">
                  <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                    Potential total reward
                  </p>
            
                  <p className="mt-1 text-3xl font-extrabold text-indigo-600 dark:text-indigo-400">
                    {preview.reward_preview.potential_reward} TRBC
                  </p>
            
                  <p className="mt-2 text-sm font-semibold text-green-700 dark:text-green-400">
                    Potential gain:{" "}
                    {preview.reward_preview.potential_gain} TRBC
                  </p>
                </div>
            
                {preview.reward_preview.reward_was_capped && (
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    The potential reward has been adjusted to comply with
                    the platform's configured reward limits.
                  </p>
                )}
            
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-900/60 dark:bg-amber-950/20">
                  <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
                    Important
                  </p>
            
                  <p className="mt-1 text-sm text-amber-800 dark:text-amber-200">
                    {preview.reward_preview.reward_condition}
                  </p>
            
                  <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">
                    This is a potential reward, not a guaranteed payment.
                  </p>
                </div>
              </div>
            </div>
            
            <div className="my-5 border-t border-gray-200 dark:border-gray-800" />
            
            <div className="flex items-center justify-between gap-4">
              <span className="font-semibold text-gray-900 dark:text-white">
                Maximum score
              </span>
            
              <span className="font-bold text-gray-900 dark:text-white">
                {preview.maximum_points} pts
              </span>
            </div>

            <button
              type="button"
              disabled={creating}
              onClick={() =>
                void handleCreate()
              }
              className="mt-6 w-full rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-gray-300 dark:disabled:bg-gray-800"
            >
              {creating
                ? "Staking ..."
                : "Stake"}
            </button>

          </section>
        )}

      </div>
    </main>
  );
}