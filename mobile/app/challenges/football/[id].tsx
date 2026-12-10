import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  Text,
  View,
} from "react-native";

import AppLink from "@/components/AppLink";
import { useLocalSearchParams } from "expo-router";

import {
  getFootballBetPredictionPage,
  type FootballBetPredictionPage,
} from "@/lib/challenges/football";

function formatKickoff(value?: string | null) {
  if (!value) {
    return "Kickoff unavailable";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Kickoff unavailable";
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "full",
    timeStyle: "short",
  }).format(date);
}

function getSelectionLabel(type: string): string {
  switch (type) {
    case "result":
      return "Match Result";

    case "exact_score":
      return "Exact Score";

    case "total_goals":
      return "Total Goals";

    case "both_teams_score":
      return "Both Teams to Score";

    default:
      return type.replaceAll("_", " ");
  }
}

function getStatusLabel(status?: string) {
  switch (status) {
    case "upcoming":
    case "not_started":
      return "Upcoming";

    case "live":
      return "Live";

    case "completed":
    case "finished":
      return "Completed";

    case "cancelled":
      return "Cancelled";

    default:
      return status ? status.replaceAll("_", " ") : "Unknown";
  }
}

function StatusBadge({
  label,
  variant = "default",
}: {
  label: string;
  variant?: "default" | "success" | "danger" | "primary";
}) {
  const backgroundStyles = {
    default: "bg-gray-100 dark:bg-gray-800",
    success: "bg-green-50 dark:bg-green-950/30",
    danger: "bg-red-50 dark:bg-red-950/30",
    primary: "bg-indigo-50 dark:bg-indigo-950/30",
  };

  const textStyles = {
    default: "text-gray-600 dark:text-gray-400",
    success: "text-green-700 dark:text-green-400",
    danger: "text-red-700 dark:text-red-400",
    primary: "text-indigo-700 dark:text-indigo-400",
  };

  return (
    <View
      className={`shrink-0 rounded-full px-3 py-1.5 ${backgroundStyles[variant]}`}
    >
      <Text className={`text-xs font-semibold ${textStyles[variant]}`}>
        {label}
      </Text>
    </View>
  );
}

function DetailRow({
  label,
  value,
  valueClassName = "text-gray-900 dark:text-white",
}: {
  label: string;
  value: string;
  valueClassName?: string;
}) {
  return (
    <View className="flex-row items-center justify-between gap-4">
      <Text className="text-sm text-gray-500 dark:text-gray-400">
        {label}
      </Text>

      <Text
        className={`max-w-[60%] text-right text-sm font-semibold ${valueClassName}`}
      >
        {value}
      </Text>
    </View>
  );
}

export default function FootballChallengeDetailPage() {
  const { id } = useLocalSearchParams<{
    id?: string | string[];
  }>();

  const routeId = Array.isArray(id) ? id[0] : id;

  const challengeId = Number(routeId);

  const validChallengeId =
    Number.isSafeInteger(challengeId) && challengeId > 0;

  const [data, setData] = useState<FootballBetPredictionPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
  
    if (!validChallengeId) {
      setData(null);
      setError("Invalid football challenge.");
      setLoading(false);
      return;
    }
  
    async function load() {
      try {
        setLoading(true);
        setError(null);
  
        const result =
          await getFootballBetPredictionPage(challengeId);
  
        if (mounted) {
          setData(result);
        }
      } catch (err: unknown) {
        if (mounted) {
          setData(null);
  
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load this football challenge."
          );
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }
  
    void load();
  
    return () => {
      mounted = false;
    };
  }, [challengeId, validChallengeId]);

  if (loading) {
    return (
      <ScrollView
        className="flex-1 bg-gray-50 dark:bg-gray-900"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingVertical: 24,
        }}
      >
        <View className="mx-auto w-full max-w-3xl">
          <View className="h-5 w-32 rounded bg-gray-200 dark:bg-gray-800" />

          <View className="mt-6 h-56 rounded-2xl bg-white dark:bg-gray-800" />

          <View className="mt-4 h-40 rounded-2xl bg-white dark:bg-gray-800" />

          <View className="mt-4 h-48 rounded-2xl bg-white dark:bg-gray-800" />

          <View className="mt-6 items-center">
            <ActivityIndicator size="small" color="#4F46E5" />
            <Text className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              Loading football challenge...
            </Text>
          </View>
        </View>
      </ScrollView>
    );
  }

  if (error || !data) {
    return (
      <ScrollView className="flex-1 bg-gray-50 dark:bg-gray-900">
        <View className="mx-auto w-full max-w-3xl px-4 py-6">
          <AppLink
            href="/challenges"
            className="text-sm font-medium text-gray-500 dark:text-gray-400"
          >
            ← All Challenges
          </AppLink>

          <View className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-950/30">
            <Text className="text-sm leading-6 text-red-700 dark:text-red-400">
              {error ?? "Football challenge not found."}
            </Text>
          </View>
        </View>
      </ScrollView>
    );
  }

  const {
    challenge,
    match,
    prediction,
  } = data;

  const homeTeam = match.home_team?.name ?? "Home";
  const awayTeam = match.away_team?.name ?? "Away";
  const competition = match.competition?.name;

  const isLive = Boolean(match.is_live);
  const isFinished = Boolean(match.is_finished);

  return (
    <ScrollView
      className="flex-1 bg-gray-50 dark:bg-gray-900"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingTop: 24,
        paddingBottom: 40,
      }}
    >
      <View className="mx-auto w-full max-w-3xl">
        <AppLink
          href="/challenges"
          className="text-sm font-medium text-gray-500 dark:text-gray-400"
        >
          ← All Challenges
        </AppLink>

        {/* Match header */}
        <View className="mt-6 overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
          <View className="border-b border-gray-200 px-5 py-5 dark:border-gray-800">
            <View className="flex-row items-center justify-between gap-3">
              <Text className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Football Challenge
              </Text>

              <StatusBadge label={getStatusLabel(challenge.status)} />
            </View>

            <Text className="mt-4 text-center text-lg font-bold text-gray-900 dark:text-white">
              {challenge.title}
            </Text>

            {competition ? (
              <Text className="mt-2 text-center text-xs font-medium text-gray-500 dark:text-gray-400">
                {competition}
              </Text>
            ) : null}

            <View className="mt-5">
              <View className="flex-row items-center justify-center gap-3">
                <View className="min-w-0 flex-1">
                  <Text
                    numberOfLines={2}
                    className="text-right text-xl font-bold text-gray-900 dark:text-white"
                  >
                    {homeTeam}
                  </Text>
                </View>

                <View className="shrink-0 items-center">
                  {isLive || isFinished ? (
                    <View className="flex-row items-center">
                      <Text className="text-3xl font-black text-gray-900 dark:text-white">
                        {match.home_score ?? 0}
                      </Text>

                      <Text className="mx-2 text-2xl text-gray-400">
                        -
                      </Text>

                      <Text className="text-3xl font-black text-gray-900 dark:text-white">
                        {match.away_score ?? 0}
                      </Text>
                    </View>
                  ) : (
                    <Text className="text-sm font-semibold text-gray-400">
                      VS
                    </Text>
                  )}
                </View>

                <View className="min-w-0 flex-1">
                  <Text
                    numberOfLines={2}
                    className="text-left text-xl font-bold text-gray-900 dark:text-white"
                  >
                    {awayTeam}
                  </Text>
                </View>
              </View>

              <Text className="mt-4 text-center text-sm text-gray-500 dark:text-gray-400">
                {formatKickoff(match.kickoff_at)}
              </Text>
            </View>
          </View>

          <View className="flex-row">
            <View className="flex-1 items-center border-r border-gray-200 p-4 dark:border-gray-800">
              <Text className="text-xs text-gray-500 dark:text-gray-400">
                Stake
              </Text>

              <Text className="mt-1 font-bold text-gray-900 dark:text-white">
                {challenge.entry_fee} TRBC
              </Text>
            </View>

            <View className="flex-1 items-center p-4">
              <Text className="text-xs text-gray-500 dark:text-gray-400">
                Status
              </Text>

              <Text className="mt-1 text-center font-bold text-indigo-600 dark:text-indigo-400">
                {isLive
                  ? "Live"
                  : isFinished
                    ? "Finished"
                    : getStatusLabel(challenge.status)}
              </Text>
            </View>
          </View>
        </View>

        {/* Your stake */}
        <View className="mt-6 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <Text className="text-lg font-bold text-gray-900 dark:text-white">
            Your Stake
          </Text>

          <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            The prediction types and selections you staked on.
          </Text>

          {data.user_prediction ? (
            <View className="mt-5 gap-3">
              {data.user_prediction.selection_types.map((type) => {
                let predictionText = "—";

                if (type === "result") {
                  if (data.user_prediction?.predicted_result === "home") {
                    predictionText = `${homeTeam} to win`;
                  } else if (
                    data.user_prediction?.predicted_result === "away"
                  ) {
                    predictionText = `${awayTeam} to win`;
                  } else if (
                    data.user_prediction?.predicted_result === "draw"
                  ) {
                    predictionText = "Draw";
                  }
                }

                if (type === "exact_score") {
                  predictionText = `${data.user_prediction?.predicted_home_score ?? "—"} — ${data.user_prediction?.predicted_away_score ?? "—"}`;
                }

                if (type === "total_goals") {
                  predictionText = `${data.user_prediction?.predicted_total_goals ?? "—"} goals`;
                }

                if (type === "both_teams_score") {
                  predictionText = data.user_prediction?.predicted_both_teams_score
                    ? "Yes"
                    : "No";
                }

                return (
                  <View
                    key={type}
                    className="flex-row items-center justify-between gap-3 rounded-xl border border-gray-200 p-4 dark:border-gray-800"
                  >
                    <View className="min-w-0 flex-1">
                      <Text className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                        {getSelectionLabel(type)}
                      </Text>

                      <Text className="mt-1 text-base font-bold text-gray-900 dark:text-white">
                        {predictionText}
                      </Text>
                    </View>

                    <StatusBadge label="Staked" variant="primary" />
                  </View>
                );
              })}
            </View>
          ) : (
            <View className="mt-5 rounded-xl bg-gray-50 p-4 dark:bg-gray-800">
              <Text className="text-center text-sm font-medium text-gray-500 dark:text-gray-400">
                No prediction has been submitted for this challenge.
              </Text>
            </View>
          )}
        </View>

        {/* Prediction results */}
        {data.user_prediction ? (
          <View className="mt-6 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
            <View className="flex-row items-center justify-between gap-3">
              <View className="min-w-0 flex-1">
                <Text className="text-lg font-bold text-gray-900 dark:text-white">
                  Your Prediction
                </Text>

                <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Your submitted predictions and results.
                </Text>
              </View>

              {isFinished ? (
                <StatusBadge
                  label={`${data.user_prediction.points_awarded} pts`}
                  variant="primary"
                />
              ) : null}
            </View>

            <View className="mt-5 gap-3">
              {data.user_prediction.selection_types.map((type) => {
                const result = data.user_prediction?.result;

                let won: boolean | null = null;

                if (type === "result") {
                  won = result?.result ?? null;
                }

                if (type === "exact_score") {
                  won = result?.exact_score ?? null;
                }

                if (type === "total_goals") {
                  won = result?.total_goals ?? null;
                }

                if (type === "both_teams_score") {
                  won = result?.both_teams_score ?? null;
                }

                return (
                  <View
                    key={type}
                    className="flex-row items-center justify-between gap-3 rounded-xl border border-gray-200 p-4 dark:border-gray-800"
                  >
                    <View className="min-w-0 flex-1">
                      <Text className="text-sm font-semibold text-gray-900 dark:text-white">
                        {getSelectionLabel(type)}
                      </Text>

                      {type === "result" ? (
                        <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                          Your pick: {data.user_prediction?.predicted_result}
                        </Text>
                      ) : null}

                      {type === "exact_score" ? (
                        <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                          Your pick:{" "}
                          {data.user_prediction?.predicted_home_score}
                          {" - "}
                          {data.user_prediction?.predicted_away_score}
                        </Text>
                      ) : null}

                      {type === "total_goals" ? (
                        <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                          Your pick:{" "}
                          {data.user_prediction?.predicted_total_goals}
                          {" goals"}
                        </Text>
                      ) : null}

                      {type === "both_teams_score" ? (
                        <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                          Your pick:{" "}
                          {data.user_prediction?.predicted_both_teams_score
                            ? "Yes"
                            : "No"}
                        </Text>
                      ) : null}
                    </View>

                    {!isFinished ? (
                      <StatusBadge label="Pending" />
                    ) : won === true ? (
                      <StatusBadge label="Won" variant="success" />
                    ) : won === false ? (
                      <StatusBadge label="Lost" variant="danger" />
                    ) : (
                      <StatusBadge label="Not scored" />
                    )}
                  </View>
                );
              })}
            </View>
          </View>
        ) : null}

        {/* Challenge information */}
        <View className="mt-6 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <Text className="text-base font-bold text-gray-900 dark:text-white">
            Challenge Information
          </Text>

          <View className="mt-4 gap-4">
            <DetailRow
              label="Challenge ID"
              value={`#${challenge.id}`}
            />

            <DetailRow
              label="Entry Fee"
              value={`${challenge.entry_fee} TRBC`}
            />

            <DetailRow
              label="Maximum Points"
              value={
                prediction.maximum_points
                  ? `${prediction.maximum_points} pts`
                  : "—"
              }
              valueClassName="text-indigo-600 dark:text-indigo-400"
            />

            <DetailRow
              label="Ends"
              value={formatKickoff(challenge.ends_at)}
            />
          </View>
        </View>
      </View>
    </ScrollView>
  );
}