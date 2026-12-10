import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import {
  ArrowLeft,
  ArrowDownToLine,
  ArrowRight,
  Clock3,
  RefreshCw,
  Wallet,
  AlertCircle,
  CalendarDays,
} from "lucide-react-native";

import { useNavigation } from "@/utils/useNavigation";

import {
  getPendingWithdrawals,
} from "@/utils/monetization/services/monetization";

import type {
  WithdrawalDetails,
} from "@/utils/monetization/types/monetization";

import WithdrawalStatusBadge from "@/components/monetization/WithdrawalStatusBadge";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function formatAmount(
  amount: string | number,
  currency: string
): string {
  const numericAmount = Number(amount);

  if (!Number.isFinite(numericAmount)) {
    return `${amount} ${currency}`;
  }

  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(numericAmount);
  } catch {
    return `${numericAmount.toFixed(2)} ${currency}`;
  }
}

function formatDate(dateValue: string): string {
  if (!dateValue) {
    return "Date unavailable";
  }

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function WithdrawalsPage() {
  const [withdrawals, setWithdrawals] = useState<
    WithdrawalDetails[]
  >([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { push, back } = useNavigation();

  const loadWithdrawals = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError(null);

      try {
        const response = await getPendingWithdrawals();

        setWithdrawals(response.results);
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : "Unable to load your withdrawal requests.";

        setError(message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    void loadWithdrawals();
  }, [loadWithdrawals]);

  return (
    <View className="flex-1 bg-gray-50 dark:bg-[#090909]">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 24,
          paddingBottom: 40,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="mx-auto w-full max-w-4xl">
          {/* Back navigation */}
          <Pressable
            onPress={() => back()}
            className="mb-6 flex-row items-center gap-2 self-start"
          >
            <ArrowLeft
              size={18}
              color="#6b7280"
            />

            <Text className="text-sm font-medium text-gray-600 dark:text-gray-400">
              Back to monetization
            </Text>
          </Pressable>

          {/* Page heading */}
          <View className="mb-8 flex-col gap-4">
            <View className="h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 dark:bg-indigo-500/15">
              <ArrowDownToLine
                size={25}
                color="#6366f1"
              />
            </View>

            <View>
              <Text className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                Withdrawal requests
              </Text>

              <Text className="mt-2 max-w-xl text-sm leading-6 text-gray-600 dark:text-gray-400">
                View your withdrawal requests, check their status,
                and open a request to see its full details.
              </Text>
            </View>

            <Pressable
              onPress={() => void loadWithdrawals(true)}
              disabled={loading || refreshing}
              className="min-h-11 flex-row items-center justify-center gap-2 self-start rounded-xl border border-gray-200 bg-white px-4 py-2.5 dark:border-white/10 dark:bg-white/5"
              style={{
                opacity:
                  loading || refreshing ? 0.6 : 1,
              }}
            >
              {refreshing ? (
                <ActivityIndicator
                  size="small"
                  color="#6366f1"
                />
              ) : (
                <RefreshCw
                  size={16}
                  color="#6b7280"
                />
              )}

              <Text className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                {refreshing ? "Refreshing..." : "Refresh"}
              </Text>
            </Pressable>
          </View>

          {/* Summary card */}
          <View className="mb-6 rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/10 dark:bg-white/[0.03]">
            <View className="flex-row items-center gap-4">
              <View className="h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-500/15">
                <Wallet
                  size={22}
                  color="#6366f1"
                />
              </View>

              <View className="min-w-0 flex-1">
                <Text className="text-sm text-gray-500 dark:text-gray-400">
                  Withdrawal requests returned
                </Text>

                <Text className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
                  {loading ? "—" : withdrawals.length}
                </Text>
              </View>
            </View>

            <View className="mt-4 flex-row items-center gap-2 self-start rounded-xl bg-gray-100 px-3 py-2 dark:bg-white/5">
              <Clock3
                size={15}
                color="#9ca3af"
              />

              <Text className="text-xs text-gray-600 dark:text-gray-400">
                Request review: up to 7 days
              </Text>
            </View>
          </View>

          {/* Error state */}
          {error && (
            <View
              className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-500/20 dark:bg-red-500/5"
              accessibilityRole="alert"
            >
              <View className="flex-row items-start gap-3">
                <AlertCircle
                  size={20}
                  color="#dc2626"
                  style={{ marginTop: 2 }}
                />

                <View className="flex-1">
                  <Text className="font-semibold text-red-800 dark:text-red-400">
                    Unable to load withdrawals
                  </Text>

                  <Text className="mt-1 text-sm leading-6 text-red-700 dark:text-red-300">
                    {error}
                  </Text>

                  <Pressable
                    onPress={() => void loadWithdrawals()}
                    className="mt-3 self-start"
                  >
                    <Text className="text-sm font-semibold text-red-800 underline dark:text-red-400">
                      Try again
                    </Text>
                  </Pressable>
                </View>
              </View>
            </View>
          )}

          {/* Loading state */}
          {loading && !error && (
            <View className="items-center rounded-2xl border border-gray-200 bg-white py-16 dark:border-white/10 dark:bg-white/[0.03]">
              <ActivityIndicator
                size="large"
                color="#6366f1"
              />

              <Text className="mt-4 text-sm text-gray-500 dark:text-gray-400">
                Loading withdrawal requests...
              </Text>
            </View>
          )}

          {/* Empty state */}
          {!loading &&
            !error &&
            withdrawals.length === 0 && (
              <View className="items-center rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-12 dark:border-white/15 dark:bg-white/[0.02]">
                <View className="mb-4 h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 dark:bg-white/5">
                  <Wallet
                    size={27}
                    color="#9ca3af"
                  />
                </View>

                <Text className="text-center text-lg font-bold text-gray-900 dark:text-white">
                  No withdrawal requests found
                </Text>

                <Text className="mt-2 max-w-md text-center text-sm leading-6 text-gray-600 dark:text-gray-400">
                  When you submit a withdrawal request, it will appear
                  here so you can follow its progress.
                </Text>

                <Pressable
                  onPress={() =>
                    push("/main/monetization")
                  }
                  className="mt-6 min-h-11 items-center justify-center rounded-xl bg-indigo-600 px-5 py-3"
                >
                  <Text className="text-sm font-semibold text-white">
                    Return to monetization
                  </Text>
                </Pressable>
              </View>
            )}

          {/* Withdrawal list */}
          {!loading &&
            !error &&
            withdrawals.length > 0 && (
              <View>
                <View className="mb-4 flex-row items-center justify-between gap-3">
                  <Text className="text-lg font-bold text-gray-900 dark:text-white">
                    Your requests
                  </Text>

                  <Text className="text-sm text-gray-500 dark:text-gray-400">
                    {withdrawals.length}{" "}
                    {withdrawals.length === 1
                      ? "request"
                      : "requests"}
                  </Text>
                </View>

                <View className="gap-4">
                  {withdrawals.map((withdrawal) => (
                    <View
                      key={withdrawal.id}
                      className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/10 dark:bg-white/[0.03]"
                    >
                      {/* Amount and status */}
                      <View className="flex-col gap-4">
                        <View className="min-w-0 flex-1">
                          <Text className="text-sm text-gray-500 dark:text-gray-400">
                            Requested amount
                          </Text>

                          <Text className="mt-1 text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                            {formatAmount(
                              withdrawal.requested_amount,
                              withdrawal.payout_currency
                            )}
                          </Text>

                          <Text className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                            Reference: {withdrawal.reference}
                          </Text>
                        </View>

                        <View className="self-start">
                          <WithdrawalStatusBadge
                            status={withdrawal.status}
                          />
                        </View>
                      </View>

                      {/* Request information */}
                      <View className="mt-5 gap-4 border-t border-gray-100 pt-5 dark:border-white/10">
                        <View className="flex-row items-start gap-3">
                          <View className="mt-0.5">
                            <CalendarDays
                              size={18}
                              color="#9ca3af"
                            />
                          </View>

                          <View className="flex-1">
                            <Text className="text-xs text-gray-500 dark:text-gray-400">
                              Request date
                            </Text>

                            <Text className="mt-1 text-sm font-medium text-gray-900 dark:text-white">
                              {formatDate(
                                withdrawal.requested_at
                              )}
                            </Text>
                          </View>
                        </View>

                        <View className="flex-row items-start gap-3">
                          <View className="mt-0.5">
                            <Clock3
                              size={18}
                              color="#9ca3af"
                            />
                          </View>

                          <View className="flex-1">
                            <Text className="text-xs text-gray-500 dark:text-gray-400">
                              Response deadline
                            </Text>

                            <Text className="mt-1 text-sm font-medium text-gray-900 dark:text-white">
                              {withdrawal.response_deadline
                                ? formatDate(
                                    withdrawal.response_deadline
                                  )
                                : "Not available"}
                            </Text>
                          </View>
                        </View>
                      </View>

                      {/* Details navigation */}
                      <View className="mt-5 border-t border-gray-100 pt-4 dark:border-white/10">
                        <Pressable
                          onPress={() =>
                            push(
                              `/main/monetization/withdrawals/${withdrawal.id}`
                            )
                          }
                          className="min-h-10 w-full flex-row items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5"
                        >
                          <Text className="text-sm font-semibold text-white">
                            View details
                          </Text>

                          <ArrowRight
                            size={16}
                            color="#ffffff"
                          />
                        </Pressable>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            )}

          {/* Review information */}
          <View className="mt-8 rounded-2xl border border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-500/20 dark:bg-indigo-500/5">
            <View className="flex-row items-start gap-3">
              <Clock3
                size={20}
                color="#6366f1"
                style={{ marginTop: 2 }}
              />

              <View className="flex-1">
                <Text className="text-sm font-semibold text-indigo-900 dark:text-indigo-300">
                  About withdrawal requests
                </Text>

                <Text className="mt-1 text-sm leading-6 text-indigo-800 dark:text-indigo-200/80">
                  Tribe aims to respond to withdrawal requests
                  within seven days. A submitted request does not
                  mean payment has been completed. Check the request
                  details for the latest status.
                </Text>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}