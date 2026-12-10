import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import { ArrowLeft } from "lucide-react-native";

import AppLink from "@/components/AppLink";
import {
  getMyFootballBetDetail,
  type FootballMyBetDetail,
} from "@/lib/challenges/football";


function getSelectionLabel(type: string) {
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
      return type
        .replaceAll("_", " ")
        .replace(/\b\w/g, (char) => char.toUpperCase());
  }
}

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

    case "won":
      return "Won";

    case "lost":
      return "Lost";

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
  const styles = {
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
    <View className={`rounded-full px-3 py-1.5 ${styles[variant]}`}>
      <Text className={`text-xs font-semibold ${textStyles[variant]}`}>
        {label}
      </Text>
    </View>
  );
}

function BackToBetsLink() {
  return (
    <AppLink
      href="/challenges/football/bets"
      className="text-sm font-medium text-gray-500 dark:text-gray-400"
    >
      <ArrowLeft
        size={20}
        color="#6B7280"
        strokeWidth={2}
      />

      <Text className="text-sm font-medium text-gray-500 dark:text-gray-400">
        My Bets
      </Text>
    </AppLink>
  );
}

export default function FootballBetDetailPage() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();

  const routeId = Array.isArray(id) ? id[0] : id;
  const challengeId = Number(routeId);

  const validChallengeId =
    Number.isSafeInteger(challengeId) && challengeId > 0;

  const [bet, setBet] = useState<FootballMyBetDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
  
    if (!validChallengeId) {
      setBet(null);
      setError("Invalid football challenge.");
      setLoading(false);
  
      return () => {
        mounted = false;
      };
    }
  
    async function load() {
      try {
        setLoading(true);
        setError(null);
  
        const result = await getMyFootballBetDetail(challengeId);
  
        if (mounted) {
          setBet(result);
        }
      } catch (err: unknown) {
        if (mounted) {
          setBet(null);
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

  const challenge = bet?.challenge;
  const match = bet?.match;

  if (loading) {
    return (
      <ScrollView
        className="flex-1 bg-gray-50 dark:bg-gray-900"
        contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 24 }}
      >
        <View className="mx-auto w-full max-w-3xl">
          <View className="h-5 w-24 rounded bg-gray-200 dark:bg-gray-800" />

          <View className="mt-6 h-48 rounded-2xl bg-white dark:bg-gray-800" />

          <View className="mt-4 h-40 rounded-2xl bg-white dark:bg-gray-800" />

          <View className="mt-4 h-40 rounded-2xl bg-white dark:bg-gray-800" />

          <View className="mt-8 items-center">
            <ActivityIndicator size="small" color="#4F46E5" />
            <Text className="mt-3 text-sm text-gray-500 dark:text-gray-400">
              Loading football bet...
            </Text>
          </View>
        </View>
      </ScrollView>
    );
  }

  if (error) {
    return (
      <ScrollView className="flex-1 bg-gray-50 dark:bg-gray-900">
        <View className="mx-auto w-full max-w-3xl px-4 py-6">
          <BackToBetsLink />

          <View className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-950/30">
            <Text className="text-sm leading-6 text-red-700 dark:text-red-400">
              {error}
            </Text>
          </View>
        </View>
      </ScrollView>
    );
  }

  if (!bet) {
    return (
      <ScrollView className="flex-1 bg-gray-50 dark:bg-gray-900">
        <View className="mx-auto w-full max-w-3xl px-4 py-6">
          <BackToBetsLink />

          <View className="mt-6 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
            <Text className="text-sm text-gray-600 dark:text-gray-400">
              Football bet not found.
            </Text>
          </View>
        </View>
      </ScrollView>
    );
  }

  const homeTeam = match?.home_team?.name ?? "Home";
  const awayTeam = match?.away_team?.name ?? "Away";

  const matchStatus = match?.status ?? challenge?.status ?? "unknown";
  const competition = match?.competition?.name;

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
        <BackToBetsLink />

        {/* Match header */}
        <View className="mt-6 overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
          <View className="border-b border-gray-200 px-5 py-5 dark:border-gray-800">
            <View className="flex-row items-center justify-between gap-3">
              <Text className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Football Bet
              </Text>

              <StatusBadge label={getStatusLabel(matchStatus)} />
            </View>

            {competition ? (
              <Text className="mt-3 text-xs font-medium text-gray-500 dark:text-gray-400">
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
                  {match?.is_live || match?.is_finished ? (
                    <View className="flex-row items-center">
                      <Text className="text-3xl font-black text-gray-900 dark:text-white">
                        {match?.home_score ?? 0}
                      </Text>

                      <Text className="mx-2 text-2xl text-gray-400">
                        -
                      </Text>

                      <Text className="text-3xl font-black text-gray-900 dark:text-white">
                        {match?.away_score ?? 0}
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
                {formatKickoff(match?.kickoff_at)}
              </Text>
            </View>
          </View>

          <View className="flex-row">
            <View className="flex-1 items-center border-r border-gray-200 p-4 dark:border-gray-800">
              <Text className="text-xs text-gray-500 dark:text-gray-400">
                Stake
              </Text>

              <Text className="mt-1 font-bold text-gray-900 dark:text-white">
                {challenge?.entry_fee ?? "—"} TRBC
              </Text>
            </View>

            <View className="flex-1 items-center p-4">
              <Text className="text-xs text-gray-500 dark:text-gray-400">
                Bet status
              </Text>

              <Text className="mt-1 font-bold text-indigo-600 dark:text-indigo-400">
                {getStatusLabel(matchStatus)}
              </Text>
            </View>
          </View>
        </View>

        {/* Predictions heading */}
        <View className="mb-3 mt-6">
          <Text className="text-lg font-bold text-gray-900 dark:text-white">
            Your Predictions
          </Text>

          <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Predictions submitted for this match.
          </Text>
        </View>

        {/* User predictions */}
        {bet.user_prediction ? (
          <View className="mt-3 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
            <View className="flex-row items-center justify-between gap-3">
              <View className="min-w-0 flex-1">
                <Text className="text-lg font-bold text-gray-900 dark:text-white">
                  Your Prediction
                </Text>

                <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Your submitted predictions and results.
                </Text>
              </View>

              {match?.is_finished ? (
                <View className="rounded-full bg-indigo-50 px-3 py-1.5 dark:bg-indigo-950/30">
                  <Text className="text-xs font-semibold text-indigo-700 dark:text-indigo-400">
                    {bet.user_prediction.points_awarded} pts
                  </Text>
                </View>
              ) : null}
            </View>

            <View className="mt-5 gap-3">
              {bet.user_prediction.selection_types.map((type) => {
                const result = bet.user_prediction?.result;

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

                let predictionText = "—";

                if (type === "result") {
                  switch (bet.user_prediction?.predicted_result) {
                    case "home":
                      predictionText = `${homeTeam} Win`;
                      break;

                    case "draw":
                      predictionText = "Draw";
                      break;

                    case "away":
                      predictionText = `${awayTeam} Win`;
                      break;

                    default:
                      predictionText = "—";
                  }
                }

                if (type === "exact_score") {
                  predictionText = `${bet.user_prediction?.predicted_home_score ?? "—"} - ${bet.user_prediction?.predicted_away_score ?? "—"}`;
                }

                if (type === "total_goals") {
                  predictionText = `${bet.user_prediction?.predicted_total_goals ?? "—"} goals`;
                }

                if (type === "both_teams_score") {
                  predictionText = bet.user_prediction?.predicted_both_teams_score
                    ? "Yes"
                    : "No";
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

                      <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        Your pick: {predictionText}
                      </Text>
                    </View>

                    {!match?.is_finished ? (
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
            <View className="flex-row items-center justify-between gap-4">
              <Text className="text-sm text-gray-500 dark:text-gray-400">
                Challenge ID
              </Text>

              <Text className="text-sm font-semibold text-gray-900 dark:text-white">
                #{challengeId}
              </Text>
            </View>

            <View className="flex-row items-center justify-between gap-4">
              <Text className="text-sm text-gray-500 dark:text-gray-400">
                Entry Fee
              </Text>

              <Text className="text-sm font-semibold text-gray-900 dark:text-white">
                {challenge?.entry_fee ?? "—"} TRBC
              </Text>
            </View>

            <View className="flex-row items-center justify-between gap-4">
              <Text className="text-sm text-gray-500 dark:text-gray-400">
                Maximum Points
              </Text>

              <Text className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
                {bet.prediction?.maximum_points ?? "—"}
              </Text>
            </View>

            <View className="flex-row items-center justify-between gap-4">
              <Text className="text-sm text-gray-500 dark:text-gray-400">
                Ends
              </Text>

              <Text className="max-w-[60%] text-right text-sm font-semibold text-gray-900 dark:text-white">
                {formatKickoff(challenge?.ends_at)}
              </Text>
            </View>
          </View>
        </View>

        {/* Back button */}
        <View className="mt-6 pb-8">
          <AppLink
            href="/challenges/football/bets"
            className="w-full items-center justify-center rounded-xl border border-gray-200 bg-white px-5 py-3 dark:border-gray-800 dark:bg-gray-900"
          >
            <Text className="text-sm font-semibold text-gray-700 dark:text-gray-300">
              Back to My Bets
            </Text>
          </AppLink>
        </View>
      </View>
    </ScrollView>
  );
}