import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import AppLink from "@/components/AppLink";

import {
  createFootballChallenge,
  getFootballMatchOptions,
  getFootballRules,
  previewFootballChallenge,
  type FootballMatchOptions,
  type FootballPreview,
} from "@/lib/challenges/football";

import type { FootballPublicRules } from "@/utils/types/challenges";

import { useNavigation } from "@/utils/useNavigation";

interface CreateFootballChallengePageProps {
  matchId?: string | number;
}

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

type ParticipationMode = "free" | "trbc";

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

function SelectionButton({
  label,
  selected,
  onPress,
  disabled = false,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      className={`rounded-xl border px-3 py-3 ${
        selected
          ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40"
          : "border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800"
      } ${disabled ? "opacity-50" : ""}`}
    >
      <Text
        className={`text-center text-sm font-semibold ${
          selected
            ? "text-indigo-700 dark:text-indigo-300"
            : "text-gray-700 dark:text-gray-300"
        }`}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function SectionCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <View
      className={`rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900 ${className}`}
    >
      {children}
    </View>
  );
}

function PrimaryButton({
  label,
  onPress,
  disabled = false,
  loading = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      className={`mt-6 w-full items-center justify-center rounded-xl px-5 py-4 ${
        disabled || loading
          ? "bg-gray-300 dark:bg-gray-800"
          : "bg-indigo-600"
      }`}
    >
      {loading ? (
        <View className="flex-row items-center gap-2">
          <ActivityIndicator size="small" color="#FFFFFF" />
          <Text className="text-sm font-semibold text-white">
            {label}
          </Text>
        </View>
      ) : (
        <Text className="text-sm font-semibold text-white">
          {label}
        </Text>
      )}
    </Pressable>
  );
}

export default function CreateFootballChallengePage({
  matchId: matchIdProp,
}: CreateFootballChallengePageProps) {
  const { push } = useNavigation();

  const matchId = Number(matchIdProp);

  const [predictions, setPredictions] =
    useState<PredictionValues>(INITIAL_PREDICTIONS);

  const [options, setOptions] =
    useState<FootballMatchOptions | null>(null);

  const [selected, setSelected] =
    useState<string[]>([]);

  const [preview, setPreview] =
    useState<FootballPreview | null>(null);

  const [rules, setRules] =
    useState<FootballPublicRules | null>(null);

  const [entryAmount, setEntryAmount] = useState("");

  const [rulesLoading, setRulesLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [previewing, setPreviewing] = useState(false);
  const [creating, setCreating] = useState(false);

  const [error, setError] = useState<string | null>(null);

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

      if (!Number.isInteger(total) || total < 0) {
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
        setEntryAmount(data.limits.min_entry);
      } catch (err: unknown) {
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
      const home = Number(predictions.homeScore);
      const away = Number(predictions.awayScore);

      if (
        Number.isInteger(home) &&
        Number.isInteger(away)
      ) {
        setPredictions((current) => ({
          ...current,
          totalGoals: String(home + away),
        }));
      }
    }
  }, [
    selected,
    predictions.homeScore,
    predictions.awayScore,
  ]);

  useEffect(() => {
    let active = true;

    if (!Number.isInteger(matchId) || matchId <= 0) {
      setError("Invalid football match.");
      setLoading(false);

      return () => {
        active = false;
      };
    }

    async function load() {
      try {
        setLoading(true);
        setError(null);

        const data = await getFootballMatchOptions(matchId);

        if (active) {
          setOptions(data);
        }
      } catch (err: unknown) {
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
        ? current.filter((item) => item !== type)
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
    } catch (err: unknown) {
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

      push(`/challenges/football/bets/${result.challenge.id}`);
    } catch (err: unknown) {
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
      <ScrollView className="flex-1 bg-gray-50 dark:bg-gray-900">
        <View className="mx-auto w-full max-w-2xl px-4 py-8">
          <View className="h-8 w-56 rounded bg-gray-200 dark:bg-gray-800" />

          <View className="mt-6 h-96 rounded-2xl bg-white dark:bg-gray-800" />

          <View className="mt-6 flex-row items-center justify-center">
            <ActivityIndicator color="#4F46E5" />
            <Text className="ml-2 text-sm text-gray-500 dark:text-gray-400">
              Loading match...
            </Text>
          </View>
        </View>
      </ScrollView>
    );
  }

  if (error && !options) {
    return (
      <ScrollView className="flex-1 bg-gray-50 dark:bg-gray-900">
        <View className="mx-auto w-full max-w-2xl items-center px-4 py-12">
          <Text className="text-xl font-bold text-gray-900 dark:text-white">
            Unable to load match
          </Text>

          <Text className="mt-2 text-center text-sm text-red-600 dark:text-red-400">
            {error}
          </Text>

          <AppLink
            href="/challenges/football"
            className="mt-5 rounded-xl bg-indigo-600 px-5 py-3"
          >
            <Text className="text-sm font-semibold text-white">
              Back to Football
            </Text>
          </AppLink>
        </View>
      </ScrollView>
    );
  }

  const match = options?.match;

  const homeTeamName = getTeamName(match?.home_team);
  const awayTeamName = getTeamName(match?.away_team);

  return (
    <ScrollView
      className="flex-1 bg-gray-50 dark:bg-gray-900"
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingTop: 24,
        paddingBottom: 48,
      }}
    >
      <View className="mx-auto w-full max-w-2xl">
        <AppLink
          href="/challenges/football"
          className="text-sm font-medium text-gray-500 dark:text-gray-400"
        >
          ← Football Matches
        </AppLink>

        <View className="mt-6">
          <Text className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Create Football Challenge
          </Text>

          <Text className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
            {homeTeamName} vs {awayTeamName}
          </Text>

          <Text className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            Choose the predictions participants will make.
          </Text>
        </View>

        {/* Participation mode */}
        <View className="mt-6">
          <Text className="text-lg font-bold text-gray-900 dark:text-white">
            Participation Mode
          </Text>

          <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Choose how you want to participate in this challenge.
          </Text>

          <View className="mt-4 gap-3">
            {(["free", "trbc"] as const).map((mode) => {
              const config = rules?.participation_modes[mode];
              const active = participationMode === mode;

              return (
                <Pressable
                  key={mode}
                  onPress={() => {
                    setParticipationMode(mode);
                    setPreview(null);
                    setError(null);
                  }}
                  className={`rounded-2xl border p-4 ${
                    active
                      ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-950/30"
                      : "border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
                  }`}
                >
                  <View className="flex-row items-center justify-between gap-3">
                    <Text className="flex-1 font-bold text-gray-900 dark:text-white">
                      {config?.label ?? mode}
                    </Text>

                    <View
                      className={`h-5 w-5 items-center justify-center rounded-full border ${
                        active
                          ? "border-indigo-600 bg-indigo-600"
                          : "border-gray-300 dark:border-gray-600"
                      }`}
                    >
                      {active ? (
                        <Text className="text-xs font-bold text-white">
                          ✓
                        </Text>
                      ) : null}
                    </View>
                  </View>

                  {config?.description ? (
                    <Text className="mt-2 text-sm leading-5 text-gray-600 dark:text-gray-400">
                      {config.description}
                    </Text>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* TRBC entry amount */}
        {participationMode === "trbc" ? (
          <SectionCard className="mt-6">
            <Text className="text-lg font-bold text-gray-900 dark:text-white">
              Your Entry Amount
            </Text>

            <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Choose how much TRBC you want to use for this challenge.
            </Text>

            <Text className="mb-2 mt-5 text-sm font-semibold text-gray-700 dark:text-gray-300">
              Amount (TRBC)
            </Text>

            <View className="flex-row items-center gap-3">
              <TextInput
                value={entryAmount}
                onChangeText={(value) => {
                  setEntryAmount(value);
                  setPreview(null);
                  setError(null);
                }}
                keyboardType="decimal-pad"
                editable={!rulesLoading && Boolean(rules)}
                placeholder={
                  rules
                    ? `Minimum ${rules.limits.min_entry}`
                    : "Loading minimum..."
                }
                placeholderTextColor="#9CA3AF"
                className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-lg font-bold text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              />

              <Text className="text-sm font-bold text-indigo-600 dark:text-indigo-400">
                TRBC
              </Text>
            </View>

            {rules ? (
              <Text className="mt-3 text-xs text-gray-500 dark:text-gray-400">
                Minimum entry amount:{" "}
                <Text className="font-semibold text-gray-700 dark:text-gray-300">
                  {rules.limits.min_entry} TRBC
                </Text>
              </Text>
            ) : null}

            {rulesLoading ? (
              <View className="mt-3 flex-row items-center">
                <ActivityIndicator size="small" color="#4F46E5" />
                <Text className="ml-2 text-xs text-gray-500 dark:text-gray-400">
                  Loading football rules...
                </Text>
              </View>
            ) : null}
          </SectionCard>
        ) : (
          <View className="mt-5 rounded-2xl border border-gray-200 bg-gray-50 p-5 dark:border-gray-800 dark:bg-gray-800/50">
            <Text className="font-bold text-gray-900 dark:text-white">
              Free Participation
            </Text>

            <Text className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-400">
              No TRBC entry amount is required. You can earn points for
              correct predictions, but this mode does not provide a TRBC
              reward.
            </Text>
          </View>
        )}

        {/* Prediction selection types */}
        <View className="mt-6 gap-3">
          {options?.selections.map((item) => {
            const isSelected = selected.includes(item.type);

            return (
              <Pressable
                key={item.type}
                disabled={item.available === false}
                onPress={() => toggleSelection(item.type)}
                className={`w-full rounded-2xl border p-5 ${
                  isSelected
                    ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-950/30"
                    : "border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
                } ${item.available === false ? "opacity-50" : ""}`}
              >
                <View className="flex-row items-start justify-between gap-3">
                  <View className="min-w-0 flex-1">
                    <Text className="font-semibold text-gray-900 dark:text-white">
                      {selectionLabels[item.type] ?? item.label}
                    </Text>

                    <View className="mt-3 flex-row flex-wrap gap-2">
                      <View className="rounded-full bg-indigo-50 px-2.5 py-1 dark:bg-indigo-950/40">
                        <Text className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                          +{item.points} points
                        </Text>
                      </View>

                      <View className="max-w-full rounded-full bg-indigo-50 px-2.5 py-1 dark:bg-indigo-950/40">
                        <Text className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                          {item.description}
                        </Text>
                      </View>

                      {Number(item.bonus_points) > 0 ? (
                        <View className="rounded-full bg-green-50 px-2.5 py-1 dark:bg-green-950/30">
                          <Text className="text-xs font-semibold text-green-700 dark:text-green-400">
                            +{item.bonus_points} bonus points
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  </View>

                  <View
                    className={`h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${
                      isSelected
                        ? "border-indigo-600 bg-indigo-600"
                        : "border-gray-300 dark:border-gray-600"
                    }`}
                  >
                    {isSelected ? (
                      <Text className="text-xs font-bold text-white">
                        ✓
                      </Text>
                    ) : null}
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>

        {/* Prediction inputs */}
        {selected.length > 0 ? (
          <View className="mt-6 gap-4">
            <View>
              <Text className="text-lg font-bold text-gray-900 dark:text-white">
                Your Predictions
              </Text>

              <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Enter your predictions for this match.
              </Text>
            </View>

            {/* Match result */}
            {selected.includes("result") ? (
              <SectionCard>
                <Text className="font-semibold text-gray-900 dark:text-white">
                  Match Result
                </Text>

                <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Who will win the match?
                </Text>

                <View className="mt-4 flex-row gap-2">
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
                  ].map((option) => (
                    <View key={option.value} className="min-w-0 flex-1">
                      <SelectionButton
                        label={option.label}
                        selected={predictions.result === option.value}
                        onPress={() =>
                          updatePrediction("result", option.value)
                        }
                      />
                    </View>
                  ))}
                </View>
              </SectionCard>
            ) : null}

            {/* Exact score */}
            {selected.includes("exact_score") ? (
              <SectionCard>
                <Text className="font-semibold text-gray-900 dark:text-white">
                  Exact Score
                </Text>

                <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Predict the final score.
                </Text>

                <View className="mt-4 flex-row items-end gap-3">
                  <View className="min-w-0 flex-1">
                    <Text className="mb-2 text-xs font-semibold text-gray-500 dark:text-gray-400">
                      {homeTeamName}
                    </Text>

                    <TextInput
                      value={predictions.homeScore}
                      onChangeText={(value) =>
                        updatePrediction("homeScore", value)
                      }
                      keyboardType="number-pad"
                      placeholder="0"
                      placeholderTextColor="#9CA3AF"
                      className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-4 text-center text-2xl font-bold text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                    />
                  </View>

                  <Text className="pb-3 text-xl font-bold text-gray-400">
                    —
                  </Text>

                  <View className="min-w-0 flex-1">
                    <Text className="mb-2 text-xs font-semibold text-gray-500 dark:text-gray-400">
                      {awayTeamName}
                    </Text>

                    <TextInput
                      value={predictions.awayScore}
                      onChangeText={(value) =>
                        updatePrediction("awayScore", value)
                      }
                      keyboardType="number-pad"
                      placeholder="0"
                      placeholderTextColor="#9CA3AF"
                      className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-4 text-center text-2xl font-bold text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                    />
                  </View>
                </View>

                {predictions.homeScore !== "" &&
                predictions.awayScore !== "" ? (
                  <View className="mt-4 rounded-xl bg-indigo-50 px-4 py-3 dark:bg-indigo-950/30">
                    <Text className="text-center text-sm font-semibold text-indigo-700 dark:text-indigo-300">
                      Predicted score: {predictions.homeScore} —{" "}
                      {predictions.awayScore}
                    </Text>
                  </View>
                ) : null}
              </SectionCard>
            ) : null}

            {/* Total goals */}
            {selected.includes("total_goals") ? (
              <SectionCard>
                <Text className="font-semibold text-gray-900 dark:text-white">
                  Total Goals
                </Text>

                <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  How many goals will be scored in total?
                </Text>

                <View className="mt-4 flex-row items-center gap-3">
                  <TextInput
                    value={predictions.totalGoals}
                    onChangeText={(value) =>
                      updatePrediction("totalGoals", value)
                    }
                    keyboardType="number-pad"
                    placeholder="e.g. 3"
                    placeholderTextColor="#9CA3AF"
                    className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-gray-50 px-4 py-4 text-center text-2xl font-bold text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                  />

                  <Text className="text-sm font-semibold text-gray-500 dark:text-gray-400">
                    goals
                  </Text>
                </View>
              </SectionCard>
            ) : null}

            {/* Both teams to score */}
            {selected.includes("both_teams_score") ? (
              <SectionCard>
                <Text className="font-semibold text-gray-900 dark:text-white">
                  Both Teams To Score
                </Text>

                <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Will both teams score at least one goal?
                </Text>

                <View className="mt-4 flex-row gap-3">
                  <View className="flex-1">
                    <SelectionButton
                      label="Yes"
                      selected={predictions.bothTeamsScore === "yes"}
                      onPress={() =>
                        updatePrediction("bothTeamsScore", "yes")
                      }
                    />
                  </View>

                  <View className="flex-1">
                    <SelectionButton
                      label="No"
                      selected={predictions.bothTeamsScore === "no"}
                      onPress={() =>
                        updatePrediction("bothTeamsScore", "no")
                      }
                    />
                  </View>
                </View>
              </SectionCard>
            ) : null}
          </View>
        ) : null}

        {/* Error */}
        {error ? (
          <View className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/30">
            <Text className="text-sm leading-5 text-red-700 dark:text-red-400">
              {error}
            </Text>
          </View>
        ) : null}

        {/* Preview button */}
        {!preview ? (
          <PrimaryButton
            label="Calculating..."
            loading={previewing}
            disabled={
              !canPreview ||
              previewing ||
              rulesLoading ||
              !rules ||
              validateEntryAmount() !== null
            }
            onPress={() => void handlePreview()}
          />
        ) : null}

        {/* Preview */}
        {preview ? (
          <SectionCard className="mt-6">
            <Text className="text-lg font-bold text-gray-900 dark:text-white">
              Preview
            </Text>

            <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {getTeamName(preview.match.home_team)} vs{" "}
              {getTeamName(preview.match.away_team)}
            </Text>

            <View className="mt-5 gap-3">
              {preview.selections.map((item) => {
                const predictionText = getPredictionDisplay(
                  item.type,
                  preview.prediction,
                  getTeamName(preview.match.home_team),
                  getTeamName(preview.match.away_team)
                );

                return (
                  <View
                    key={item.type}
                    className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-800/60"
                  >
                    <View className="flex-row items-start justify-between gap-3">
                      <View className="min-w-0 flex-1">
                        <Text className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                          {item.label}
                        </Text>

                        <Text className="mt-1 text-base font-bold text-gray-900 dark:text-white">
                          {predictionText}
                        </Text>
                      </View>

                      <View className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-1 dark:bg-indigo-950/40">
                        <Text className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                          {item.points} pts
                        </Text>
                      </View>
                    </View>

                    {Number(item.bonus_points) > 0 ? (
                      <Text className="mt-2 text-xs font-medium text-green-600 dark:text-green-400">
                        +{item.bonus_points} bonus points
                      </Text>
                    ) : null}
                  </View>
                );
              })}
            </View>

            <View className="my-5 border-t border-gray-200 dark:border-gray-800" />

            {/* Potential TRBC reward */}
            <View className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-5 dark:border-indigo-900/60 dark:bg-indigo-950/20">
              <Text className="text-lg font-bold text-gray-900 dark:text-white">
                Potential TRBC Reward
              </Text>

              <Text className="mt-1 text-sm leading-5 text-gray-600 dark:text-gray-400">
                Your potential reward is calculated from your entry amount
                and the selected prediction types.
              </Text>

              <View className="mt-5 gap-4">
                <View className="flex-row items-center justify-between gap-3">
                  <Text className="flex-1 text-sm text-gray-600 dark:text-gray-400">
                    Your entry
                  </Text>

                  <Text className="font-bold text-gray-900 dark:text-white">
                    {preview.reward_preview.entry_amount} TRBC
                  </Text>
                </View>

                <View className="flex-row items-center justify-between gap-3">
                  <Text className="flex-1 text-sm text-gray-600 dark:text-gray-400">
                    Combined multiplier
                  </Text>

                  <Text className="font-semibold text-gray-900 dark:text-white">
                    {preview.reward_preview.combined_multiplier}×
                  </Text>
                </View>

                <View className="rounded-xl bg-white p-4 dark:bg-gray-900">
                  <Text className="text-sm font-medium text-gray-500 dark:text-gray-400">
                    Potential total reward
                  </Text>

                  <Text className="mt-1 text-3xl font-extrabold text-indigo-600 dark:text-indigo-400">
                    {preview.reward_preview.potential_reward} TRBC
                  </Text>

                  <Text className="mt-2 text-sm font-semibold text-green-700 dark:text-green-400">
                    Potential gain:{" "}
                    {preview.reward_preview.potential_gain} TRBC
                  </Text>
                </View>

                {preview.reward_preview.reward_was_capped ? (
                  <Text className="text-xs leading-5 text-gray-600 dark:text-gray-400">
                    The potential reward has been adjusted to comply with
                    the platform's configured reward limits.
                  </Text>
                ) : null}

                <View className="rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-900/60 dark:bg-amber-950/20">
                  <Text className="text-sm font-semibold text-amber-800 dark:text-amber-300">
                    Important
                  </Text>

                  <Text className="mt-1 text-sm leading-5 text-amber-800 dark:text-amber-200">
                    {preview.reward_preview.reward_condition}
                  </Text>

                  <Text className="mt-2 text-xs text-amber-700 dark:text-amber-300">
                    This is a potential reward, not a guaranteed payment.
                  </Text>
                </View>
              </View>
            </View>

            <View className="my-5 border-t border-gray-200 dark:border-gray-800" />

            <View className="flex-row items-center justify-between gap-4">
              <Text className="font-semibold text-gray-900 dark:text-white">
                Maximum score
              </Text>

              <Text className="font-bold text-gray-900 dark:text-white">
                {preview.maximum_points} pts
              </Text>
            </View>

            <PrimaryButton
              label="Staking..."
              loading={creating}
              disabled={creating}
              onPress={() => void handleCreate()}
            />
          </SectionCard>
        ) : null}
      </View>
    </ScrollView>
  );
}