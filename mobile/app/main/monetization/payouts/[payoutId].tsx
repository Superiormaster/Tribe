import React, {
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
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  RefreshCw,
  Wallet,
  XCircle,
} from "lucide-react-native";

import { useLocalSearchParams } from "expo-router";

import { useNavigation } from "@/utils/useNavigation";

import { getPayoutById } from "@/utils/monetization/services/monetization";

import type {
  Payout,
  PayoutStatus,
} from "@/utils/monetization/types/monetization";

const statusStyles: Record<
  PayoutStatus,
  {
    label: string;
    color: string;
    background: string;
  }
> = {
  pending: {
    label: "Pending",
    color: "text-amber-400",
    background: "bg-amber-500/10 border-amber-500/20",
  },
  processing: {
    label: "Processing",
    color: "text-blue-400",
    background: "bg-blue-500/10 border-blue-500/20",
  },
  completed: {
    label: "Completed",
    color: "text-emerald-400",
    background: "bg-emerald-500/10 border-emerald-500/20",
  },
  failed: {
    label: "Failed",
    color: "text-red-400",
    background: "bg-red-500/10 border-red-500/20",
  },
};

function formatMoney(
  amount: number | null | undefined,
  currency?: string
) {
  if (amount == null || !Number.isFinite(Number(amount))) {
    return "—";
  }

  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency: currency || "NGN",
      maximumFractionDigits: 2,
    }).format(Number(amount));
  } catch {
    return `${Number(amount).toFixed(2)} ${currency ?? ""}`.trim();
  }
}

function formatDate(value?: string | null) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <View className="flex-row items-start justify-between gap-4 border-b border-white/[0.06] py-3">
      <Text className="flex-1 text-sm text-white/45">
        {label}
      </Text>

      <Text className="max-w-[60%] text-right text-sm font-medium text-white">
        {value || "—"}
      </Text>
    </View>
  );
}

function SectionCard({
  title,
  children,
  icon,
}: {
  title: string;
  children: React.ReactNode;
  icon: React.ReactNode;
}) {
  return (
    <View className="mb-5 rounded-2xl border border-white/[0.08] bg-[#121212] p-4">
      <View className="mb-2 flex-row items-center gap-2">
        {icon}

        <Text className="text-sm font-semibold text-white">
          {title}
        </Text>
      </View>

      {children}
    </View>
  );
}

export default function PayoutDetailScreen() {
  const { push, back } = useNavigation();

  const params = useLocalSearchParams<{
    payoutId?: string | string[];
  }>();

  const payoutId = Array.isArray(params.payoutId)
    ? params.payoutId[0]
    : params.payoutId;

  const [payout, setPayout] = useState<Payout | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!payoutId) {
      setPayout(null);
      setError("Payout ID is missing.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await getPayoutById(payoutId);
      setPayout(result);
    } catch (err: unknown) {
      setPayout(null);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load payout details."
      );
    } finally {
      setLoading(false);
    }
  }, [payoutId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const bankAccount =
    payout?.bankAccount ??
    payout?.withdrawal?.bankAccount ??
    null;

  const status =
    payout?.status && statusStyles[payout.status]
      ? statusStyles[payout.status]
      : statusStyles.pending;

  const StatusIcon =
    payout?.status === "completed"
      ? CheckCircle2
      : payout?.status === "failed"
        ? XCircle
        : payout?.status === "processing"
          ? RefreshCw
          : Clock3;

  const statusIconColor =
    payout?.status === "completed"
      ? "#34D399"
      : payout?.status === "failed"
        ? "#F87171"
        : payout?.status === "processing"
          ? "#60A5FA"
          : "#FBBF24";

  return (
    <View className="flex-1 bg-gray-200 dark:bg-[#0D0D0D]">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 20,
          paddingBottom: 36,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View className="mb-6 flex-row items-center justify-between gap-3">
          <View className="flex-1 flex-row items-center gap-3">
            <Pressable
              onPress={back}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              className="h-10 w-10 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] active:bg-white/[0.10]"
            >
              <ArrowLeft size={18} color="#A1A1AA" />
            </Pressable>

            <View className="flex-1">
              <Text className="text-lg font-bold text-gray-900 dark:text-white">
                Payout details
              </Text>

              <Text className="mt-0.5 text-xs text-gray-600 dark:text-white/40">
                View the status and details of this payout.
              </Text>
            </View>
          </View>

          <Pressable
            onPress={() => void refresh()}
            disabled={loading}
            accessibilityRole="button"
            accessibilityLabel="Refresh payout details"
            className="h-10 w-10 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] active:bg-white/[0.10] disabled:opacity-40"
          >
            {loading ? (
              <ActivityIndicator
                size="small"
                color="#FFD84D"
              />
            ) : (
              <RefreshCw size={16} color="#A1A1AA" />
            )}
          </Pressable>
        </View>

        {/* Loading */}
        {loading && (
          <View className="items-center rounded-2xl border border-white/[0.08] bg-[#121212] p-8">
            <ActivityIndicator
              size="large"
              color="#FFD84D"
            />

            <Text className="mt-3 text-sm text-white/55">
              Loading payout details...
            </Text>
          </View>
        )}

        {/* Error */}
        {!loading && error && (
          <View className="rounded-2xl border border-red-500/20 bg-red-500/[0.06] p-5">
            <Text className="text-sm font-medium text-red-400">
              {error}
            </Text>

            <Pressable
              onPress={() => void refresh()}
              accessibilityRole="button"
              className="mt-4 self-start rounded-lg bg-white/[0.08] px-4 py-3 active:bg-white/[0.12]"
            >
              <Text className="text-sm font-medium text-white">
                Try again
              </Text>
            </Pressable>
          </View>
        )}

        {/* Payout details */}
        {!loading && !error && payout && (
          <>
            {/* Amount and status */}
            <View className="mb-5 rounded-2xl border border-white/[0.08] bg-[#121212] p-5">
              <View className="flex-row flex-wrap items-start justify-between gap-4">
                <View className="flex-1">
                  <Text className="text-xs text-white/40">
                    Payout amount
                  </Text>

                  <Text className="mt-2 text-3xl font-bold tracking-tight text-white">
                    {formatMoney(
                      payout.amount,
                      payout.currency
                    )}
                  </Text>

                  <Text className="mt-2 text-xs text-white/35">
                    Reference: {payout.reference || "—"}
                  </Text>
                </View>

                <View
                  className={`flex-row items-center gap-1.5 rounded-full border px-3 py-2 ${status.background}`}
                >
                  <StatusIcon
                    size={14}
                    color={statusIconColor}
                  />

                  <Text
                    className={`text-xs font-semibold ${status.color}`}
                  >
                    {status.label}
                  </Text>
                </View>
              </View>

              <View className="mt-5 rounded-xl bg-white/[0.03] p-4">
                <Text className="text-xs leading-5 text-white/45">
                  {payout.status === "completed"
                    ? "This payout has been marked as completed."
                    : payout.status === "failed"
                      ? "This payout failed. Check the reason below for more information."
                      : payout.status === "processing"
                        ? "This payout is being processed. The funds may not have reached your bank account yet."
                        : "This payout is awaiting review or processing. A pending status does not mean the funds have been sent."}
                </Text>
              </View>
            </View>

            {/* Transaction information */}
            <SectionCard
              title="Transaction information"
              icon={
                <Wallet size={17} color="#FFD84D" />
              }
            >
              <DetailRow
                label="Payout reference"
                value={payout.reference}
              />

              <DetailRow
                label="Payout status"
                value={status.label}
              />

              <DetailRow
                label="Payout amount"
                value={formatMoney(
                  payout.amount,
                  payout.currency
                )}
              />

              {payout.sourceAmount != null && (
                <DetailRow
                  label="Original amount"
                  value={formatMoney(
                    payout.sourceAmount,
                    payout.sourceCurrency
                  )}
                />
              )}

              {payout.exchangeRate != null && (
                <DetailRow
                  label="Exchange rate"
                  value={`1 ${payout.sourceCurrency ?? ""} = ${Number(
                    payout.exchangeRate
                  )} ${payout.currency}`}
                />
              )}

              {payout.fee != null && (
                <DetailRow
                  label="Payout fee"
                  value={formatMoney(
                    payout.fee,
                    payout.currency
                  )}
                />
              )}

              {payout.netAmount != null && (
                <DetailRow
                  label="Net amount"
                  value={formatMoney(
                    payout.netAmount,
                    payout.currency
                  )}
                />
              )}

              <DetailRow
                label="Created"
                value={formatDate(payout.createdAt)}
              />

              <DetailRow
                label="Processed"
                value={formatDate(payout.processedAt)}
              />

              <DetailRow
                label="Completed"
                value={formatDate(payout.completedAt)}
              />

              {payout.provider && (
                <DetailRow
                  label="Payment provider"
                  value={payout.provider}
                />
              )}

              {payout.providerReference && (
                <DetailRow
                  label="Provider reference"
                  value={payout.providerReference}
                />
              )}
            </SectionCard>

            {/* Destination bank account */}
            <SectionCard
              title="Destination bank account"
              icon={
                <Building2 size={17} color="#FFD84D" />
              }
            >
              {bankAccount ? (
                <>
                  <DetailRow
                    label="Bank"
                    value={bankAccount.bank_name}
                  />

                  <DetailRow
                    label="Account name"
                    value={bankAccount.account_name}
                  />

                  <DetailRow
                    label="Account number"
                    value={
                      bankAccount.account_number || "Hidden"
                    }
                  />

                  <DetailRow
                    label="Account verification"
                    value={
                      bankAccount.is_verified
                        ? "Verified"
                        : "Not verified"
                    }
                  />
                </>
              ) : (
                <Text className="text-sm leading-6 text-white/45">
                  Bank account information was not included with this payout.
                </Text>
              )}
            </SectionCard>

            {/* Failure information */}
            {payout.status === "failed" &&
              payout.failureReason && (
                <View className="mb-5 rounded-2xl border border-red-500/20 bg-red-500/[0.05] p-4">
                  <View className="mb-2 flex-row items-center gap-2">
                    <XCircle
                      size={17}
                      color="#F87171"
                    />

                    <Text className="text-sm font-semibold text-red-300">
                      Failure reason
                    </Text>
                  </View>

                  <Text className="text-sm leading-6 text-white/65">
                    {payout.failureReason}
                  </Text>
                </View>
              )}

            {/* Timeline */}
            <SectionCard
              title="Payout timeline"
              icon={
                <CalendarDays
                  size={17}
                  color="#FFD84D"
                />
              }
            >
              <View className="gap-5">
                <View className="flex-row gap-3">
                  <View className="mt-0.5 h-7 w-7 items-center justify-center rounded-full bg-white/[0.06]">
                    <CalendarDays
                      size={14}
                      color="#A1A1AA"
                    />
                  </View>

                  <View className="flex-1">
                    <Text className="text-sm font-medium text-white">
                      Withdrawal requested
                    </Text>

                    <Text className="mt-1 text-xs text-white/40">
                      {formatDate(
                        payout.withdrawal?.requestedAt ??
                          payout.createdAt
                      )}
                    </Text>
                  </View>
                </View>

                {payout.processedAt && (
                  <View className="flex-row gap-3">
                    <View className="mt-0.5 h-7 w-7 items-center justify-center rounded-full bg-blue-500/10">
                      <Clock3
                        size={14}
                        color="#60A5FA"
                      />
                    </View>

                    <View className="flex-1">
                      <Text className="text-sm font-medium text-white">
                        Processing started
                      </Text>

                      <Text className="mt-1 text-xs text-white/40">
                        {formatDate(payout.processedAt)}
                      </Text>
                    </View>
                  </View>
                )}

                {payout.completedAt && (
                  <View className="flex-row gap-3">
                    <View className="mt-0.5 h-7 w-7 items-center justify-center rounded-full bg-emerald-500/10">
                      <CheckCircle2
                        size={14}
                        color="#34D399"
                      />
                    </View>

                    <View className="flex-1">
                      <Text className="text-sm font-medium text-white">
                        Payout completed
                      </Text>

                      <Text className="mt-1 text-xs text-white/40">
                        {formatDate(payout.completedAt)}
                      </Text>
                    </View>
                  </View>
                )}
              </View>
            </SectionCard>

            {/* Back to payouts */}
            <Pressable
              onPress={() =>
                push("/main/monetization/withdraw")
              }
              accessibilityRole="button"
              className="w-full items-center rounded-xl border border-white/[0.08] bg-white/[0.04] px-4 py-4 active:bg-white/[0.08]"
            >
              <Text className="text-sm font-medium text-white/70">
                Back to payouts
              </Text>
            </Pressable>
          </>
        )}
      </ScrollView>
    </View>
  );
}