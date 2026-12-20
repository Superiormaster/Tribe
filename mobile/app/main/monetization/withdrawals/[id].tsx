import {
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams } from "expo-router";

import {
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  Clock3,
  RefreshCw,
  ShieldCheck,
  Building2,
  CalendarDays,
  ReceiptText,
  CircleHelp,
  XCircle,
  History,
} from "lucide-react-native";

import AppLink from "@/components/AppLink";

import { useNavigation } from "@/utils/useNavigation";

import {
  getWithdrawalById,
} from "@/utils/monetization/services/monetization";

import type {
  WithdrawalDetails,
  WithdrawalStatus,
} from "@/utils/monetization/types/monetization";

import WithdrawalStatusBadge from "@/components/monetization/WithdrawalStatusBadge";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function formatAmount(
  amount: string | number,
  currency: string
): string {
  const value = Number(amount);

  if (!Number.isFinite(value)) {
    return `${amount} ${currency}`;
  }

  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
}

function formatDate(value?: string | null): string {
  if (!value) {
    return "Not available";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatStatusLabel(status: string): string {
  return status
    .replace(/_/g, " ")
    .replace(/\b\w/g, (character) =>
      character.toUpperCase()
    );
}

function isTerminalStatus(
  status: WithdrawalStatus
): boolean {
  return [
    "completed",
    "rejected",
    "failed",
    "cancelled",
  ].includes(status);
}

function getStatusMessage(
  status: WithdrawalStatus
): string {
  switch (status) {
    case "pending":
      return "Your withdrawal request has been submitted and is awaiting review.";

    case "under_review":
      return "Your withdrawal request is being reviewed by the Tribe team.";

    case "approved":
      return "Your withdrawal request has been approved. Payment may still need to be processed.";

    case "processing":
      return "Your withdrawal is being processed. Check this page for updates.";

    case "completed":
      return "This withdrawal has been marked as completed.";

    case "rejected":
      return "This withdrawal request was rejected. Check the reason below if one was provided.";

    case "failed":
      return "The withdrawal could not be completed. Check the reason below if one was provided.";

    case "cancelled":
      return "This withdrawal request has been cancelled.";

    default:
      return "Check this page for the latest withdrawal information.";
  }
}

/* -------------------------------------------------------------------------- */
/* Countdown                                                                  */
/* -------------------------------------------------------------------------- */

interface CountdownValue {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  expired: boolean;
}

function calculateCountdown(
  deadline: string,
  now: number
): CountdownValue | null {
  const deadlineTime = new Date(deadline).getTime();

  if (!Number.isFinite(deadlineTime)) {
    return null;
  }

  const difference = Math.max(
    0,
    deadlineTime - now
  );

  const totalSeconds = Math.floor(
    difference / 1000
  );

  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor(
      (totalSeconds % 86400) / 3600
    ),
    minutes: Math.floor(
      (totalSeconds % 3600) / 60
    ),
    seconds: totalSeconds % 60,
    expired: difference === 0,
  };
}

function CountdownUnit({
  value,
  label,
}: {
  value: number;
  label: string;
}) {
  return (
    <View className="min-w-0 flex-1 rounded-xl border border-indigo-200 bg-white px-2 py-3 dark:border-indigo-500/20 dark:bg-black/20">
      <Text className="text-center text-2xl font-bold tabular-nums text-indigo-700 dark:text-indigo-300">
        {String(value).padStart(2, "0")}
      </Text>

      <Text className="mt-1 text-center text-[10px] font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
        {label}
      </Text>
    </View>
  );
}

function WithdrawalCountdown({
  deadline,
  status,
}: {
  deadline: string | null;
  status: WithdrawalStatus;
}) {
  const [now, setNow] = useState<number | null>(
    null
  );

  useEffect(() => {
    setNow(Date.now());

    if (isTerminalStatus(status)) {
      return;
    }

    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => clearInterval(timer);
  }, [status]);

  if (isTerminalStatus(status)) {
    return (
      <View className="rounded-2xl border border-gray-200 bg-gray-50 p-5 dark:border-white/10 dark:bg-white/[0.03]">
        <View className="flex-row items-start gap-3">
          <CheckCircle2
            size={21}
            color="#6b7280"
            style={{ marginTop: 2 }}
          />

          <View className="flex-1">
            <Text className="font-semibold text-gray-900 dark:text-white">
              Withdrawal request closed
            </Text>

            <Text className="mt-1 text-sm leading-6 text-gray-600 dark:text-gray-400">
              This request has reached a final status. The review
              countdown is no longer active.
            </Text>
          </View>
        </View>
      </View>
    );
  }

  if (!deadline) {
    return (
      <View className="rounded-2xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-500/20 dark:bg-amber-500/5">
        <View className="flex-row items-start gap-3">
          <CircleHelp
            size={21}
            color="#b45309"
            style={{ marginTop: 2 }}
          />

          <View className="flex-1">
            <Text className="font-semibold text-amber-900 dark:text-amber-300">
              Deadline unavailable
            </Text>

            <Text className="mt-1 text-sm leading-6 text-amber-800 dark:text-amber-200/80">
              Tribe has not provided a response deadline for this
              request. The countdown cannot be calculated yet.
            </Text>
          </View>
        </View>
      </View>
    );
  }

  if (now === null) {
    return (
      <View className="rounded-2xl border border-indigo-200 bg-indigo-50 p-5 dark:border-indigo-500/20 dark:bg-indigo-500/5">
        <ActivityIndicator
          color="#6366f1"
          size="small"
        />

        <Text className="mt-3 text-sm text-indigo-700 dark:text-indigo-300">
          Calculating response countdown...
        </Text>
      </View>
    );
  }

  const countdown = calculateCountdown(
    deadline,
    now
  );

  if (!countdown) {
    return (
      <View className="rounded-2xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-500/20 dark:bg-amber-500/5">
        <Text className="font-semibold text-amber-900 dark:text-amber-300">
          Invalid response deadline
        </Text>

        <Text className="mt-1 text-sm text-amber-800 dark:text-amber-200/80">
          The response deadline returned by the server could not
          be read.
        </Text>
      </View>
    );
  }

  if (countdown.expired) {
    return (
      <View className="rounded-2xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-500/20 dark:bg-amber-500/5">
        <View className="flex-row items-start gap-3">
          <Clock3
            size={22}
            color="#b45309"
            style={{ marginTop: 2 }}
          />

          <View className="flex-1">
            <Text className="font-semibold text-amber-900 dark:text-amber-300">
              Response deadline reached
            </Text>

            <Text className="mt-1 text-sm leading-6 text-amber-800 dark:text-amber-200/80">
              The response deadline has passed. This does not
              automatically mean your withdrawal has been rejected
              or paid. Contact Tribe support if your request still
              needs attention.
            </Text>

            <Text className="mt-2 text-xs text-amber-800 dark:text-amber-200/80">
              Deadline: {formatDate(deadline)}
            </Text>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View className="rounded-2xl border border-indigo-200 bg-indigo-50 p-5 dark:border-indigo-500/20 dark:bg-indigo-500/5">
      <View className="flex-row items-start gap-3">
        <View className="h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-500/15">
          <Clock3
            size={21}
            color="#4338ca"
          />
        </View>

        <View className="min-w-0 flex-1">
          <Text className="font-bold text-indigo-950 dark:text-indigo-200">
            Response countdown
          </Text>

          <Text className="mt-1 text-sm leading-6 text-indigo-900/80 dark:text-indigo-200/75">
            Tribe aims to respond to your request by the deadline
            below.
          </Text>
        </View>
      </View>

      <View className="mt-5 flex-row gap-2">
        <CountdownUnit
          value={countdown.days}
          label="Days"
        />

        <CountdownUnit
          value={countdown.hours}
          label="Hours"
        />

        <CountdownUnit
          value={countdown.minutes}
          label="Minutes"
        />

        <CountdownUnit
          value={countdown.seconds}
          label="Seconds"
        />
      </View>

      <Text className="mt-4 text-xs leading-5 text-indigo-900/75 dark:text-indigo-200/75">
        Response deadline: {formatDate(deadline)}
      </Text>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* Detail sections                                                            */
/* -------------------------------------------------------------------------- */

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <View className="flex-col gap-1 py-3">
      <Text className="text-sm text-gray-500 dark:text-gray-400">
        {label}
      </Text>

      <Text className="break-all text-sm font-medium text-gray-900 dark:text-white">
        {value || "Not available"}
      </Text>
    </View>
  );
}

function SectionCard({
  title,
  icon,
  children,
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <View className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/10 dark:bg-white/[0.03]">
      <View className="mb-4 flex-row items-center gap-3">
        <View className="h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-100 dark:bg-white/5">
          {icon}
        </View>

        <Text className="text-lg font-bold text-gray-900 dark:text-white">
          {title}
        </Text>
      </View>

      {children}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function WithdrawalDetailsPage() {
  const params = useLocalSearchParams<{
    id?: string | string[];
  }>();

  const withdrawalId = Array.isArray(params.id)
    ? params.id[0]
    : params.id;
  
  const [withdrawal, setWithdrawal] =
    useState<WithdrawalDetails | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const { back } = useNavigation();

  const loadWithdrawal = useCallback(
    async (isRefresh = false) => {
      if (!withdrawalId) {
        setError(
          "A withdrawal ID was not provided."
        );
        setLoading(false);
        return;
      }

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError(null);

      try {
        const result =
          await getWithdrawalById(withdrawalId);

        setWithdrawal(result);
      } catch (err: unknown) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load this withdrawal."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [withdrawalId]
  );

  useEffect(() => {
    void loadWithdrawal();
  }, [loadWithdrawal]);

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
            onPress={back}
            className="mb-6 flex-row items-center gap-2 self-start"
          >
            <ArrowLeft
              size={18}
              color="#6b7280"
            />

            <Text className="text-sm font-medium text-gray-600 dark:text-gray-400">
              Back to withdrawals
            </Text>
          </Pressable>

          {/* Header */}
          <View className="mb-7 flex-col gap-4">
            <View className="flex-1">
              <Text className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                Withdrawal details
              </Text>

              <Text className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-400">
                Review your request, payment destination, and status
                history.
              </Text>
            </View>

            <Pressable
              onPress={() =>
                void loadWithdrawal(true)
              }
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
                {refreshing
                  ? "Refreshing..."
                  : "Refresh"}
              </Text>
            </Pressable>
          </View>

          {/* Loading */}
          {loading && (
            <View className="items-center rounded-2xl border border-gray-200 bg-white py-16 dark:border-white/10 dark:bg-white/[0.03]">
              <ActivityIndicator
                size="large"
                color="#6366f1"
              />

              <Text className="mt-4 text-sm text-gray-500 dark:text-gray-400">
                Loading withdrawal details...
              </Text>
            </View>
          )}

          {/* Error */}
          {!loading && error && (
            <View
              className="rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-500/20 dark:bg-red-500/5"
              accessibilityRole="alert"
            >
              <View className="flex-row items-start gap-3">
                <AlertCircle
                  size={21}
                  color="#dc2626"
                  style={{ marginTop: 2 }}
                />

                <View className="flex-1">
                  <Text className="font-bold text-red-800 dark:text-red-400">
                    Unable to load withdrawal
                  </Text>

                  <Text className="mt-2 text-sm leading-6 text-red-700 dark:text-red-300">
                    {error}
                  </Text>

                  <Pressable
                    onPress={() =>
                      void loadWithdrawal()
                    }
                    className="mt-4 self-start rounded-lg bg-red-600 px-4 py-2"
                  >
                    <Text className="text-sm font-semibold text-white">
                      Try again
                    </Text>
                  </Pressable>
                </View>
              </View>
            </View>
          )}

          {/* Withdrawal details */}
          {!loading && !error && withdrawal && (
            <View className="gap-5">
              {/* Main summary */}
              <View className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/10 dark:bg-white/[0.03]">
                <View className="flex-col gap-5">
                  <View className="flex-1">
                    <Text className="text-sm text-gray-500 dark:text-gray-400">
                      Withdrawal amount
                    </Text>

                    <Text className="mt-2 text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
                      {formatAmount(
                        withdrawal.requested_amount,
                        withdrawal.payout_currency
                      )}
                    </Text>

                    <Text className="mt-3 text-sm text-gray-500 dark:text-gray-400">
                      Reference: {withdrawal.reference}
                    </Text>

                    <Text className="mt-1 text-xs text-gray-500 dark:text-gray-500">
                      Withdrawal ID: {withdrawal.id}
                    </Text>
                  </View>

                  <View className="self-start">
                    <WithdrawalStatusBadge
                      status={withdrawal.status}
                    />
                  </View>
                </View>

                <View className="mt-6 rounded-xl bg-gray-50 p-4 dark:bg-white/[0.04]">
                  <Text className="text-sm leading-6 text-gray-700 dark:text-gray-300">
                    {getStatusMessage(withdrawal.status)}
                  </Text>
                </View>

                {withdrawal.failure_reason && (
                  <View className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-500/20 dark:bg-red-500/5">
                    <Text className="text-sm font-semibold text-red-800 dark:text-red-400">
                      Reason provided
                    </Text>

                    <Text className="mt-1 text-sm leading-6 text-red-700 dark:text-red-300">
                      {withdrawal.failure_reason}
                    </Text>
                  </View>
                )}
              </View>

              {/* Countdown */}
              <WithdrawalCountdown
                deadline={withdrawal.response_deadline}
                status={withdrawal.status}
              />

              {/* Bank account */}
              <SectionCard
                title="Bank account"
                icon={
                  <Building2
                    size={21}
                    color="#9ca3af"
                  />
                }
              >
                <View className="divide-y divide-gray-100 dark:divide-white/10">
                  <DetailRow
                    label="Account name"
                    value={
                      withdrawal.bank_account.account_name
                    }
                  />

                  <DetailRow
                    label="Bank"
                    value={
                      withdrawal.bank_account.bank_name
                    }
                  />

                  <DetailRow
                    label="Account number"
                    value={
                      withdrawal.bank_account.masked_account_number ??
                      withdrawal.bank_account.account_number
                    }
                  />

                  <DetailRow
                    label="Account currency"
                    value={
                      withdrawal.bank_account.currency ??
                      "Not specified"
                    }
                  />

                  <DetailRow
                    label="Country"
                    value={
                      withdrawal.bank_account.country
                    }
                  />

                  <DetailRow
                    label="Verification"
                    value={
                      withdrawal.bank_account.is_verified
                        ? "Verified"
                        : formatStatusLabel(
                            withdrawal.bank_account.verification_status
                          )
                    }
                  />
                </View>

                <View className="mt-4 flex-row items-start gap-2 rounded-xl bg-gray-50 p-3 dark:bg-white/[0.04]">
                  <ShieldCheck
                    size={18}
                    color="#16a34a"
                    style={{ marginTop: 2 }}
                  />

                  <Text className="flex-1 text-xs leading-5 text-gray-600 dark:text-gray-400">
                    Your withdrawal is associated with the bank account
                    recorded for this request. If the account details
                    look incorrect, contact Tribe support.
                  </Text>
                </View>
              </SectionCard>

              {/* Timeline */}
              <SectionCard
                title="Request timeline"
                icon={
                  <CalendarDays
                    size={21}
                    color="#9ca3af"
                  />
                }
              >
                <View className="divide-y divide-gray-100 dark:divide-white/10">
                  <DetailRow
                    label="Requested"
                    value={formatDate(
                      withdrawal.requested_at
                    )}
                  />

                  <DetailRow
                    label="Approved"
                    value={formatDate(
                      withdrawal.approved_at
                    )}
                  />

                  <DetailRow
                    label="Rejected"
                    value={formatDate(
                      withdrawal.rejected_at
                    )}
                  />

                  <DetailRow
                    label="Processing started"
                    value={formatDate(
                      withdrawal.processed_at
                    )}
                  />

                  <DetailRow
                    label="Completed"
                    value={formatDate(
                      withdrawal.completed_at
                    )}
                  />

                  <DetailRow
                    label="Response deadline"
                    value={formatDate(
                      withdrawal.response_deadline
                    )}
                  />
                </View>
              </SectionCard>

              {/* Ledger transactions */}
              <SectionCard
                title="Wallet transactions"
                icon={
                  <ReceiptText
                    size={21}
                    color="#9ca3af"
                  />
                }
              >
                {withdrawal.transactions.length === 0 ? (
                  <Text className="text-sm leading-6 text-gray-500 dark:text-gray-400">
                    No wallet transactions are attached to this
                    withdrawal yet.
                  </Text>
                ) : (
                  <View className="gap-3">
                    {withdrawal.transactions.map(
                      (transaction) => (
                        <View
                          key={transaction.id}
                          className="rounded-xl border border-gray-200 p-4 dark:border-white/10"
                        >
                          <View className="flex-col gap-3">
                            <View className="flex-1">
                              <Text className="font-semibold text-gray-900 dark:text-white">
                                {formatStatusLabel(
                                  transaction.transaction_type
                                )}
                              </Text>

                              <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                                {transaction.reference}
                              </Text>

                              <Text className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                                {formatDate(
                                  transaction.created_at
                                )}
                              </Text>
                            </View>

                            <View>
                              <Text className="font-bold text-gray-900 dark:text-white">
                                {formatAmount(
                                  transaction.amount,
                                  transaction.currency
                                )}
                              </Text>

                              <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                {formatStatusLabel(
                                  transaction.status
                                )}
                              </Text>
                            </View>
                          </View>

                          {transaction.description && (
                            <Text className="mt-3 text-sm leading-6 text-gray-600 dark:text-gray-400">
                              {transaction.description}
                            </Text>
                          )}
                        </View>
                      )
                    )}
                  </View>
                )}
              </SectionCard>

              {/* Audit history */}
              <SectionCard
                title="Status history"
                icon={
                  <History
                    size={21}
                    color="#9ca3af"
                  />
                }
              >
                {withdrawal.audit_history.length === 0 ? (
                  <Text className="text-sm leading-6 text-gray-500 dark:text-gray-400">
                    No status history is available yet.
                  </Text>
                ) : (
                  <View>
                    {withdrawal.audit_history.map(
                      (entry, index) => (
                        <View
                          key={`${entry.action}-${entry.created_at}-${index}`}
                          className="flex-row gap-3 pb-5"
                        >
                          <View className="items-center">
                            <View className="z-10 h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-500/15">
                              <History
                                size={16}
                                color="#6366f1"
                              />
                            </View>

                            {index <
                              withdrawal.audit_history.length - 1 && (
                              <View className="absolute top-9 bottom-0 w-px bg-gray-200 dark:bg-white/10" />
                            )}
                          </View>

                          <View className="min-w-0 flex-1 pt-1">
                            <Text className="font-semibold text-gray-900 dark:text-white">
                              {formatStatusLabel(
                                entry.action
                              )}
                            </Text>

                            <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                              {formatDate(
                                entry.created_at
                              )}
                            </Text>

                            {(entry.previous_status ||
                              entry.new_status) && (
                              <Text className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                                {entry.previous_status
                                  ? formatStatusLabel(
                                      entry.previous_status
                                    )
                                  : "Initial"}{" "}
                                {"→"}{" "}
                                {formatStatusLabel(
                                  entry.new_status
                                )}
                              </Text>
                            )}

                            {entry.reason && (
                              <Text className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-400">
                                {entry.reason}
                              </Text>
                            )}
                          </View>
                        </View>
                      )
                    )}
                  </View>
                )}
              </SectionCard>

              {/* Final note */}
              <View className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/10 dark:bg-white/[0.03]">
                <View className="flex-row items-start gap-3">
                  {withdrawal.status === "completed" ? (
                    <CheckCircle2
                      size={21}
                      color="#16a34a"
                      style={{ marginTop: 2 }}
                    />
                  ) : withdrawal.status === "rejected" ||
                    withdrawal.status === "failed" ||
                    withdrawal.status === "cancelled" ? (
                    <XCircle
                      size={21}
                      color="#dc2626"
                      style={{ marginTop: 2 }}
                    />
                  ) : (
                    <Clock3
                      size={21}
                      color="#6366f1"
                      style={{ marginTop: 2 }}
                    />
                  )}

                  <View className="flex-1">
                    <Text className="font-semibold text-gray-900 dark:text-white">
                      Need help with this withdrawal?
                    </Text>

                    <Text className="mt-1 text-sm leading-6 text-gray-600 dark:text-gray-400">
                      Keep your withdrawal reference available when
                      contacting Tribe support. A countdown reaching
                      zero does not itself change the request status
                      or trigger a payment.
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}