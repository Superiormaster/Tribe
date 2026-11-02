import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Coins,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react-native";

import { Text, Pressable, View } from "react-native";

import {
  formatCurrency,
  CurrencyCode,
} from "@/utils/monetization/formatCurrency";

interface EarningsOverviewProps {
  totalEarnings: number;
  availableBalance: number;
  pendingBalance?: number;
  withdrawnAmount?: number;

  currency?: CurrencyCode;

  periodLabel?: string;
  previousPeriodEarnings?: number;

  completedTransactions?: number;
  pendingTransactions?: number;

  loading?: boolean;
  error?: string | null;

  onViewTransactions?: () => void;
  onWithdraw?: () => void;

  className?: string;
}

function formatPercentage(value: number) {
  if (!Number.isFinite(value)) {
    return "0.0%";
  }

  return `${Math.abs(value).toFixed(1)}%`;
}

function StatSkeleton() {
  return (
    <View className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-4">
      <View className="h-8 w-8 rounded-lg bg-white/[0.06]" />

      <View className="mt-4 h-2.5 w-20 rounded bg-white/[0.06]" />

      <View className="mt-2 h-5 w-28 rounded bg-white/[0.07]" />
    </View>
  );
}

export default function EarningsOverview({
  totalEarnings,
  availableBalance,
  pendingBalance = 0,
  withdrawnAmount = 0,
  currency = "NGN",
  periodLabel = "This period",
  previousPeriodEarnings,
  completedTransactions = 0,
  pendingTransactions = 0,
  loading = false,
  error = null,
  onViewTransactions,
  onWithdraw,
  className = "",
}: EarningsOverviewProps) {
  const hasPreviousPeriod =
    previousPeriodEarnings !== undefined &&
    previousPeriodEarnings !== null;

  const earningsChange =
    hasPreviousPeriod && previousPeriodEarnings !== 0
      ? ((totalEarnings - previousPeriodEarnings) /
          Math.abs(previousPeriodEarnings)) *
        100
      : hasPreviousPeriod && totalEarnings > 0
        ? 100
        : 0;

  const earningsGrowing = earningsChange >= 0;

  const totalFlow =
    availableBalance +
    pendingBalance +
    withdrawnAmount;

  const availablePercentage =
    totalFlow > 0
      ? (availableBalance / totalFlow) * 100
      : 0;

  const pendingPercentage =
    totalFlow > 0
      ? (pendingBalance / totalFlow) * 100
      : 0;

  /*
   * Loading state
   */
  if (loading) {
    return (
      <View
        className={[
          "w-full overflow-hidden rounded-2xl",
          "border border-white/[0.08]",
          "bg-[#121212]",
          className,
        ].join(" ")}
      >
        <View className="border-b border-white/[0.07] p-4">
          <View className="h-4 w-36 rounded bg-white/[0.07]" />

          <View className="mt-2 h-3 w-48 rounded bg-white/[0.05]" />
        </View>

        <View className="gap-3 p-4">
          {Array.from({ length: 4 }).map(
            (_, index) => (
              <StatSkeleton key={index} />
            )
          )}
        </View>
      </View>
    );
  }

  /*
   * Error state
   */
  if (error) {
    return (
      <View
        className={[
          "w-full overflow-hidden rounded-2xl",
          "border border-white/[0.08]",
          "bg-[#121212]",
          className,
        ].join(" ")}
      >
        <View className="items-center justify-center px-5 py-12">
          <View className="h-12 w-12 items-center justify-center rounded-2xl bg-red-400/10">
            <TrendingDown
              size={20}
              color="#f87171"
            />
          </View>

          <Text className="mt-4 text-center text-sm font-semibold text-white">
            Unable to load earnings
          </Text>

          <Text className="mt-1.5 max-w-sm text-center text-xs leading-5 text-white/40">
            {error}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View
      className={[
        "relative w-full overflow-hidden rounded-2xl",
        "border border-white/[0.08]",
        "bg-[#121212]",
        className,
      ].join(" ")}
    >
      {/* Tribe glow */}
      <View className="absolute -right-24 -top-24 h-56 w-56 rounded-full bg-[#FFD84D]/[0.07]" />

      <View>
        {/* Header */}
        <View className="gap-4 border-b border-white/[0.07] p-4">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <View className="h-9 w-9 items-center justify-center rounded-xl bg-[#FFD84D]/10">
                <Coins
                  size={16}
                  color="#FFD84D"
                />
              </View>

              <View className="flex-1">
                <Text className="text-base font-semibold text-white">
                  Earnings overview
                </Text>

                <Text className="mt-1 text-xs text-white/40">
                  Track your Tribe monetization performance
                </Text>
              </View>
            </View>

            <View className="ml-3 flex-row items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2">
              <CalendarDays
                size={14}
                color="rgba(255,255,255,0.3)"
              />

              <Text className="text-xs font-medium text-white/50">
                {periodLabel}
              </Text>
            </View>
          </View>
        </View>

        <View className="p-4">
          {/* Main earnings */}
          <View className="rounded-2xl border border-[#FFD84D]/10 bg-[#FFD84D]/[0.035] p-4">
            <View className="gap-5">
              <View>
                <Text className="text-xs text-white/40">
                  Total earnings
                </Text>

                <View className="mt-1.5 flex-row flex-wrap items-center gap-3">
                  <Text className="text-3xl font-bold tracking-tight text-white">
                    {formatCurrency(
                      totalEarnings,
                      currency
                    )}
                  </Text>

                  {hasPreviousPeriod && (
                    <View
                      className={[
                        "flex-row items-center gap-1 rounded-lg px-2 py-1",
                        earningsGrowing
                          ? "bg-emerald-400/10"
                          : "bg-red-400/10",
                      ].join(" ")}
                    >
                      {earningsGrowing ? (
                        <ArrowUpRight
                          size={12}
                          color="#34d399"
                        />
                      ) : (
                        <ArrowDownRight
                          size={12}
                          color="#f87171"
                        />
                      )}

                      <Text
                        className={
                          earningsGrowing
                            ? "text-[10px] font-semibold text-emerald-400"
                            : "text-[10px] font-semibold text-red-400"
                        }
                      >
                        {formatPercentage(
                          earningsChange
                        )}
                      </Text>
                    </View>
                  )}
                </View>

                {hasPreviousPeriod && (
                  <Text className="mt-2 text-[11px] text-white/30">
                    Compared with{" "}
                    {formatCurrency(
                      previousPeriodEarnings ?? 0,
                      currency
                    )}{" "}
                    in the previous period
                  </Text>
                )}
              </View>

              <View className="flex-row items-center gap-2">
                <TrendingUp
                  size={16}
                  color="#FFD84D"
                />

                <Text className="text-xs text-white/30">
                  {earningsGrowing
                    ? "Earnings are growing"
                    : "Earnings are down"}
                </Text>
              </View>
            </View>
          </View>

          {/* Stats */}
          <View className="mt-4 gap-3">
            {/* Available */}
            <View className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-4">
              <View className="flex-row items-center justify-between gap-3">
                <View className="h-8 w-8 items-center justify-center rounded-lg bg-emerald-400/10">
                  <Wallet
                    size={16}
                    color="#34d399"
                  />
                </View>

                <Text className="text-[10px] font-medium text-white/25">
                  {availablePercentage.toFixed(0)}%
                </Text>
              </View>

              <Text className="mt-4 text-[10px] font-medium uppercase tracking-wide text-white/30">
                Available
              </Text>

              <Text className="mt-1 text-base font-semibold text-white">
                {formatCurrency(
                  availableBalance,
                  currency
                )}
              </Text>
            </View>

            {/* Pending */}
            <View className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-4">
              <View className="flex-row items-center justify-between gap-3">
                <View className="h-8 w-8 items-center justify-center rounded-lg bg-amber-400/10">
                  <Clock3
                    size={16}
                    color="#fbbf24"
                  />
                </View>

                <Text className="text-[10px] font-medium text-white/25">
                  {pendingPercentage.toFixed(0)}%
                </Text>
              </View>

              <Text className="mt-4 text-[10px] font-medium uppercase tracking-wide text-white/30">
                Pending
              </Text>

              <Text className="mt-1 text-base font-semibold text-white">
                {formatCurrency(
                  pendingBalance,
                  currency
                )}
              </Text>
            </View>

            {/* Withdrawn */}
            <View className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-4">
              <View className="flex-row items-center justify-between gap-3">
                <View className="h-8 w-8 items-center justify-center rounded-lg bg-blue-400/10">
                  <ArrowUpRight
                    size={16}
                    color="#60a5fa"
                  />
                </View>
              </View>

              <Text className="mt-4 text-[10px] font-medium uppercase tracking-wide text-white/30">
                Withdrawn
              </Text>

              <Text className="mt-1 text-base font-semibold text-white">
                {formatCurrency(
                  withdrawnAmount,
                  currency
                )}
              </Text>
            </View>

            {/* Transactions */}
            <View className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-4">
              <View className="flex-row items-center justify-between gap-3">
                <View className="h-8 w-8 items-center justify-center rounded-lg bg-[#FFD84D]/10">
                  <CheckCircle2
                    size={16}
                    color="#FFD84D"
                  />
                </View>
              </View>

              <Text className="mt-4 text-[10px] font-medium uppercase tracking-wide text-white/30">
                Transactions
              </Text>

              <Text className="mt-1 text-base font-semibold text-white">
                {completedTransactions}
              </Text>

              {pendingTransactions > 0 && (
                <Text className="mt-1 text-[10px] text-amber-400">
                  {pendingTransactions} pending
                </Text>
              )}
            </View>
          </View>

          {/* Balance distribution */}
          {totalFlow > 0 && (
            <View className="mt-5">
              <View className="flex-row items-center justify-between gap-3">
                <Text className="text-xs font-medium text-white/50">
                  Earnings distribution
                </Text>

                <Text className="text-[10px] text-white/25">
                  Available + pending + withdrawn
                </Text>
              </View>

              {/* Progress bar */}
              <View className="mt-3 h-2 flex-row overflow-hidden rounded-full bg-white/[0.05]">
                {availablePercentage > 0 && (
                  <View
                    className="h-full bg-emerald-400"
                    style={{
                      width: `${availablePercentage}%`,
                    }}
                  />
                )}

                {pendingPercentage > 0 && (
                  <View
                    className="h-full bg-amber-400"
                    style={{
                      width: `${pendingPercentage}%`,
                    }}
                  />
                )}

                {withdrawnAmount > 0 && (
                  <View
                    className="h-full bg-white/20"
                    style={{
                      width: `${Math.max(
                        0,
                        100 -
                          availablePercentage -
                          pendingPercentage
                      )}%`,
                    }}
                  />
                )}
              </View>

              {/* Legend */}
              <View className="mt-3 flex-row flex-wrap gap-x-4 gap-y-2">
                <View className="flex-row items-center gap-1.5">
                  <View className="h-1.5 w-1.5 rounded-full bg-emerald-400" />

                  <Text className="text-[10px] text-white/35">
                    Available
                  </Text>
                </View>

                <View className="flex-row items-center gap-1.5">
                  <View className="h-1.5 w-1.5 rounded-full bg-amber-400" />

                  <Text className="text-[10px] text-white/35">
                    Pending
                  </Text>
                </View>

                <View className="flex-row items-center gap-1.5">
                  <View className="h-1.5 w-1.5 rounded-full bg-white/20" />

                  <Text className="text-[10px] text-white/35">
                    Withdrawn
                  </Text>
                </View>
              </View>
            </View>
          )}

          {/* Actions */}
          {(onWithdraw || onViewTransactions) && (
            <View className="mt-5 gap-2">
              {onWithdraw && (
                <Pressable
                  onPress={onWithdraw}
                  disabled={availableBalance <= 0}
                  className={[
                    "h-10 flex-row items-center justify-center gap-2 rounded-xl",
                    availableBalance > 0
                      ? "bg-[#FFD84D] active:bg-[#FFE066]"
                      : "bg-white/[0.06] opacity-50",
                  ].join(" ")}
                >
                  <ArrowUpRight
                    size={16}
                    color={
                      availableBalance > 0
                        ? "#000000"
                        : "rgba(255,255,255,0.25)"
                    }
                  />

                  <Text
                    className={
                      availableBalance > 0
                        ? "text-xs font-semibold text-black"
                        : "text-xs font-semibold text-white/25"
                    }
                  >
                    Withdraw earnings
                  </Text>
                </Pressable>
              )}

              {onViewTransactions && (
                <Pressable
                  onPress={onViewTransactions}
                  className="h-10 flex-row items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.025] active:border-[#FFD84D]/25"
                >
                  <Wallet
                    size={16}
                    color="rgba(255,255,255,0.6)"
                  />

                  <Text className="text-xs font-semibold text-white/60">
                    View transactions
                  </Text>
                </Pressable>
              )}
            </View>
          )}
        </View>
      </View>
    </View>
  );
}