import { useEffect, useState } from "react";

import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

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

        const response = await getFootballRules();

        if (!cancelled) {
          setRules(response);
        }
      } catch (err: unknown) {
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
    <Modal
      visible={open}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-black/60">
        {/* Modal container */}
          {/* Header */}
        <View className="max-h-[90%] w-full overflow-hidden rounded-t-3xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
          <View className="flex-row items-start justify-between gap-4 border-b border-gray-200 px-5 py-5 dark:border-gray-800">
            <View className="min-w-0 flex-1 flex-row items-start gap-3">
              <View className="h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 dark:bg-indigo-500">
                <Text className="text-2xl">
                  ⚽
                </Text>
              </View>

              <View className="min-w-0 flex-1">
                <Text className="text-xl font-bold text-gray-900 dark:text-white">
                  How Football Challenges Work
                </Text>

                <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Learn how to predict matches, earn points,
                  and participate with TRBC.
                </Text>
              </View>
            </View>

            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close instructions"
              className="h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-100 active:bg-gray-200 dark:bg-gray-800 dark:active:bg-gray-700"
            >
              <Text className="text-xl text-gray-600 dark:text-gray-300">
                ×
              </Text>
            </Pressable>
          </View>

          {/* Scrollable instructions */}
          <ScrollView
            className="px-5"
            contentContainerStyle={{
              paddingTop: 20,
              paddingBottom: 24,
            }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Loading */}
            {loading && !rules && (
              <View className="items-center gap-4 py-10">
                <ActivityIndicator
                  size="large"
                  color="#4F46E5"
                />

                <Text className="text-sm text-gray-500 dark:text-gray-400">
                  Loading football instructions...
                </Text>
              </View>
            )}

            {/* Error */}
            {error && !rules && (
              <View className="rounded-2xl border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950">
                <Text className="text-sm text-red-700 dark:text-red-400">
                  {error}
                </Text>

                <Pressable
                  onPress={() => {
                    setRules(null);
                    setError(null);
                  }}
                  className="mt-3 self-start"
                >
                  <Text className="text-sm font-semibold text-red-700 underline dark:text-red-400">
                    Try again
                  </Text>
                </Pressable>
              </View>
            )}

            {rules && (
              <View className="gap-6">
                {/* Introduction */}
                <View>
                  <Text className="text-base font-bold text-gray-900 dark:text-white">
                    1. Choose a football match
                  </Text>

                  <Text className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-400">
                    Select an available match from the list.
                    Choose the predictions you want to make,
                    enter your answers, review your challenge,
                    and create it.
                  </Text>
                </View>

                {/* Participation modes */}
                <View>
                  <Text className="text-base font-bold text-gray-900 dark:text-white">
                    2. Choose your participation mode
                  </Text>

                  <View className="mt-3 gap-3">
                    {/* Free mode */}
                    <View className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900 dark:bg-emerald-950">
                      <View className="flex-row items-center gap-2">
                        <View className="h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-900">
                          <Text className="text-lg">
                            🎯
                          </Text>
                        </View>

                        <Text className="flex-1 font-bold text-emerald-900 dark:text-emerald-300">
                          {rules.participation_modes.free.label}
                        </Text>
                      </View>

                      <Text className="mt-3 text-sm leading-6 text-emerald-900 dark:text-emerald-200">
                        {rules.participation_modes.free.description}
                      </Text>

                      <Text className="mt-3 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                        No TRBC entry amount required.
                      </Text>
                    </View>

                    {/* TRBC mode */}
                    <View className="rounded-2xl border border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-900 dark:bg-indigo-950">
                      <View className="flex-row items-center gap-2">
                        <View className="h-8 w-8 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-900">
                          <Text className="text-lg">
                            🪙
                          </Text>
                        </View>

                        <Text className="flex-1 font-bold text-indigo-900 dark:text-indigo-300">
                          {rules.participation_modes.trbc.label}
                        </Text>
                      </View>

                      <Text className="mt-3 text-sm leading-6 text-indigo-900 dark:text-indigo-200">
                        {rules.participation_modes.trbc.description}
                      </Text>

                      <Text className="mt-3 text-xs font-semibold text-indigo-800 dark:text-indigo-300">
                        Minimum entry: {rules.limits.min_entry} TRBC
                      </Text>
                    </View>
                  </View>

                  <Text className="mt-3 text-xs leading-5 text-gray-500 dark:text-gray-400">
                    Free participation is for points. TRBC
                    participation uses one total entry amount
                    for your selected predictions. Your actual
                    reward depends on the configured reward
                    rules and the outcome of your predictions.
                  </Text>
                </View>

                {/* Prediction types */}
                <View>
                  <Text className="text-base font-bold text-gray-900 dark:text-white">
                    3. Understand the prediction types
                  </Text>

                  <View className="mt-3 gap-3">
                    {selectionOrder.map((selectionType) => {
                      const selection =
                        rules.selections[
                          selectionType as keyof typeof rules.selections
                        ];

                      if (!selection) {
                        return null;
                      }

                      return (
                        <View
                          key={selectionType}
                          className="rounded-2xl border border-gray-200 p-4 dark:border-gray-800"
                        >
                          <View className="flex-row items-start justify-between gap-3">
                            <Text className="flex-1 font-semibold text-gray-900 dark:text-white">
                              {selection.label}
                            </Text>

                            <View className="shrink-0 rounded-lg bg-indigo-50 px-2 py-1 dark:bg-indigo-500">
                              <Text className="text-xs font-bold text-indigo-700 dark:text-white">
                                {selection.points} points
                              </Text>
                            </View>
                          </View>

                          <Text className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-400">
                            {selection.description}
                          </Text>

                          {Number(selection.bonus_points) > 0 && (
                            <Text className="mt-2 text-xs font-semibold text-amber-700 dark:text-amber-400">
                              Bonus: {selection.bonus_points} points
                            </Text>
                          )}
                        </View>
                      );
                    })}
                  </View>
                </View>

                {/* Points */}
                <View>
                  <Text className="text-base font-bold text-gray-900 dark:text-white">
                    4. How points work
                  </Text>

                  <Text className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-400">
                    Each selected prediction has a configured
                    points value. Your maximum possible points
                    are calculated from the predictions you
                    select. Your actual points depend on which
                    predictions are correct and the scoring
                    rules applied when the match is settled.
                  </Text>

                  <View className="mt-3 rounded-2xl bg-gray-50 p-4 dark:bg-gray-900">
                    <Text className="text-sm font-semibold text-gray-900 dark:text-white">
                      Important distinction
                    </Text>

                    <Text className="mt-1 text-sm leading-6 text-gray-600 dark:text-gray-400">
                      Points and TRBC rewards are different.
                      Earning points does not automatically
                      mean you have earned a TRBC reward.
                    </Text>
                  </View>
                </View>

                {/* TRBC reward */}
                <View>
                  <Text className="text-base font-bold text-gray-900 dark:text-white">
                    5. How TRBC rewards work
                  </Text>

                  <View className="mt-3 gap-3">
                    <Text className="text-sm leading-6 text-gray-600 dark:text-gray-400">
                      In TRBC mode, you enter one total amount
                      for the challenge. The system calculates
                      a potential reward using your entry amount
                      and the selected prediction types.
                    </Text>

                    <Text className="text-sm leading-6 text-gray-600 dark:text-gray-400">
                      Selecting additional prediction types
                      can change the combined reward multiplier,
                      subject to the platform's configured limit.
                      This is a platform reward formula, not
                      real-world football betting odds.
                    </Text>

                    <Text className="text-sm font-bold leading-6 text-gray-900 dark:text-white">
                      Every selected prediction must be
                      correct to qualify for the combined
                      TRBC reward.
                    </Text>

                    <Text className="text-sm leading-6 text-gray-600 dark:text-gray-400">
                      A displayed potential reward is not a
                      guaranteed reward. The result must be
                      verified and the challenge must be
                      settled under the platform's rules.
                    </Text>
                  </View>

                  {/* Before confirmation */}
                  <View className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950">
                    <Text className="text-sm font-bold text-amber-900 dark:text-amber-300">
                      Before you confirm
                    </Text>

                    <View className="mt-2 gap-2">
                      {[
                        "Check your participation mode.",
                        "Confirm your entry amount if using TRBC.",
                        "Review every selected prediction.",
                        "Understand that the displayed reward is conditional, not guaranteed.",
                      ].map((item, index) => (
                        <View
                          key={index}
                          className="flex-row items-start gap-2"
                        >
                          <Text className="text-sm text-amber-900 dark:text-amber-200">
                            •
                          </Text>

                          <Text className="flex-1 text-sm leading-6 text-amber-900 dark:text-amber-200">
                            {item}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                </View>

                {/* Final steps */}
                <View>
                  <Text className="text-base font-bold text-gray-900 dark:text-white">
                    6. Create your challenge
                  </Text>

                  <Text className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-400">
                    Once your selections and predictions are
                    ready, review the preview and create your
                    challenge. Make sure your answers and
                    participation mode are correct before
                    confirming.
                  </Text>
                </View>

                {/* Limits */}
                <View className="rounded-2xl border border-gray-200 p-4 dark:border-gray-800">
                  <Text className="font-bold text-gray-900 dark:text-white">
                    Current platform limits
                  </Text>

                  <View className="mt-3 flex-row items-center justify-between gap-4">
                    <Text className="flex-1 text-sm text-gray-600 dark:text-gray-400">
                      Minimum TRBC entry
                    </Text>

                    <Text className="font-semibold text-gray-900 dark:text-white">
                      {rules.limits.min_entry} TRBC
                    </Text>
                  </View>

                  <View className="mt-2 flex-row items-center justify-between gap-4">
                    <Text className="flex-1 text-sm text-gray-600 dark:text-gray-400">
                      Maximum potential reward
                    </Text>

                    <Text className="font-semibold text-gray-900 dark:text-white">
                      {rules.limits.max_reward} TRBC
                    </Text>
                  </View>

                  <Text className="mt-3 text-xs leading-5 text-gray-500 dark:text-gray-400">
                    Reward limits and scoring values are
                    controlled by the platform configuration.
                  </Text>
                </View>
              </View>
            )}
          </ScrollView>

          {/* Footer */}
          <View className="border-t border-gray-200 bg-white px-5 py-4 dark:border-gray-800 dark:bg-gray-900">
            <Pressable
              onPress={onClose}
              className="w-full items-center rounded-xl bg-indigo-600 px-4 py-3 active:bg-indigo-700"
            >
              <Text className="text-sm font-bold text-white">
                Got it — choose a match
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}