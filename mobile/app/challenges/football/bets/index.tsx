import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import AppLink from "@/components/AppLink";
import { ArrowLeft } from "lucide-react-native";

import {
  getMyFootballBets,
  deleteMyFootballBet,
  type FootballBetsPage,
} from "@/lib/challenges/football";

import FootballBetCard from "@/components/challenges/football/FootballBetCard";

export default function FootballBetsPage() {
  const [data, setData] = useState<FootballBetsPage | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadBets = useCallback(async (targetPage: number) => {
    if (targetPage < 1) {
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const result = await getMyFootballBets(targetPage);

      setData(result);
      setPage(targetPage);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your football bet history."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const handleDeleteBet = useCallback((challengeId: number) => {
    Alert.alert(
      "Delete football bet",
      "Permanently delete this completed football bet from your history? This action cannot be undone.",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              setDeletingId(challengeId);
              setDeleteError(null);

              await deleteMyFootballBet(challengeId);

              // Remove the deleted bet immediately from the frontend.
              setData((current) => {
                if (!current) {
                  return current;
                }

                return {
                  ...current,
                  count: Math.max(0, current.count - 1),
                  bets: current.bets.filter(
                    (bet) => bet.challenge_id !== challengeId
                  ),
                };
              });
            } catch (err: unknown) {
              setDeleteError(
                err instanceof Error
                  ? err.message
                  : "Unable to delete this football bet."
              );
            } finally {
              setDeletingId(null);
            }
          },
        },
      ]
    );
  }, []);

  useEffect(() => {
    void loadBets(1);
  }, [loadBets]);

  const hasPrevious = Boolean(data?.previous);
  const hasNext = Boolean(data?.next);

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
          href="/challenges/football"
          className="text-sm font-medium text-gray-500 dark:text-gray-400 py-2 flex flex-row items-center gap-3"
        >
           <ArrowLeft
            size={20}
            color="#6B7280"
            strokeWidth={2}
          />
          <Text className="text-sm font-medium text-gray-500 dark:text-gray-400">
            Football
          </Text>
        </AppLink>

        {/* Page heading */}
        <View className="mt-6">
          <Text className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Football
          </Text>

          <Text className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
            Bet History
          </Text>

          <Text className="mt-2 text-sm leading-6 text-gray-500 dark:text-gray-400">
            View the football challenges you have entered, your predictions,
            stakes and results.
          </Text>

          {data && data.count > 0 ? (
            <Text className="mt-2 text-xs text-gray-400 dark:text-gray-500">
              {data.count} football bet{data.count === 1 ? "" : "s"} total
            </Text>
          ) : null}
        </View>

        {/* Loading error */}
        {error ? (
          <View className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/30">
            <Text className="text-sm leading-6 text-red-700 dark:text-red-400">
              {error}
            </Text>

            <Pressable
              onPress={() => void loadBets(page)}
              disabled={loading}
              className="mt-3 self-start rounded-lg bg-red-100 px-4 py-2 dark:bg-red-900/40"
            >
              <Text className="text-sm font-semibold text-red-700 dark:text-red-400">
                Try again
              </Text>
            </Pressable>
          </View>
        ) : null}

        {/* Delete error */}
        {deleteError ? (
          <View className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/30">
            <Text className="text-sm leading-6 text-red-700 dark:text-red-400">
              {deleteError}
            </Text>
          </View>
        ) : null}

        {/* Loading skeleton */}
        {loading ? (
          <View className="mt-6 gap-4">
            {[1, 2, 3].map((item) => (
              <View
                key={item}
                className="h-64 rounded-2xl bg-white dark:bg-gray-800"
              />
            ))}

            <View className="items-center py-3">
              <ActivityIndicator size="small" color="#4F46E5" />
              <Text className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                Loading your football bets...
              </Text>
            </View>
          </View>
        ) : null}

        {/* Empty state */}
        {!loading && data && data.bets.length === 0 ? (
          <View className="mt-8 items-center rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-12 dark:border-gray-700 dark:bg-gray-900">
            <Text className="text-4xl">⚽</Text>

            <Text className="mt-4 text-center text-lg font-bold text-gray-900 dark:text-white">
              No football bets yet
            </Text>

            <Text className="mt-2 max-w-md text-center text-sm leading-6 text-gray-500 dark:text-gray-400">
              Your football challenges will appear here after you place your
              first prediction.
            </Text>

            <AppLink
              href="/challenges/football"
              className="mt-5 rounded-xl bg-indigo-600 px-5 py-3"
            >
              <Text className="text-sm font-semibold text-white">
                Find a Match
              </Text>
            </AppLink>
          </View>
        ) : null}

        {/* Bet list */}
        {!loading && data && data.bets.length > 0 ? (
          <>
            <View className="mt-6 gap-4">
              {data.bets.map((bet) => (
                <FootballBetCard
                  key={bet.id}
                  bet={bet}
                  onDelete={handleDeleteBet}
                  deleting={deletingId === bet.challenge_id}
                />
              ))}
            </View>

            {/* Pagination */}
            {(hasPrevious || hasNext) ? (
              <View className="mt-6 flex-row items-center justify-between gap-3">
                <Pressable
                  disabled={!hasPrevious || loading}
                  onPress={() => void loadBets(page - 1)}
                  className={`rounded-xl border border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900 ${
                    !hasPrevious || loading ? "opacity-40" : "active:bg-gray-100 dark:active:bg-gray-800"
                  }`}
                >
                  <Text className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                    Previous
                  </Text>
                </Pressable>

                <Text className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  Page {page}
                </Text>

                <Pressable
                  disabled={!hasNext || loading}
                  onPress={() => void loadBets(page + 1)}
                  className={`rounded-xl border border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900 ${
                    !hasNext || loading ? "opacity-40" : "active:bg-gray-100 dark:active:bg-gray-800"
                  }`}
                >
                  <Text className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                    Next
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </>
        ) : null}
      </View>
    </ScrollView>
  );
}