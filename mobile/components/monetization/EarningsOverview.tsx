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

import {
  Pressable,
  Text,
  View,
} from "react-native";

import {
  formatCurrency,
  type CurrencyCode,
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
    <View className="rounded-xl border border-gray-200 bg-white p-4 dark:border-white/[0.06] dark:bg-white/[0.025]">
      <View className="h-8 w-8 rounded-lg bg-gray-200 dark:bg-white/[0.06]" />

      <View className="mt-4 h-2.5 w-20 rounded bg-gray-200 dark:bg-white/[0.06]" />

      <View className="mt-2 h-5 w-28 rounded bg-gray-200 dark:bg-white/[0.07]" />
    </View>
  );
}

function EarningsStatCard({
  icon,
  iconBackground,
  iconColor,
  label,
  value,
  percentage,
  pendingLabel,
}: {
  icon: React.ReactNode;
  iconBackground: string;
  iconColor?: string;
  label: string;
  value: string;
  percentage?: string;
  pendingLabel?: string;
}) {
  return (
    <View className="rounded-xl border border-gray-200 bg-white p-4 dark:border-white/[0.06] dark:bg-white/[0.025]">
      <View className="flex-row items-center justify-between gap-3">
        <View
          className={`h-8 w-8 items-center justify-center rounded-lg ${iconBackground}`}
        >
          {icon}
        </View>

        {percentage !== undefined && (
          <Text className="text-[10px] font-medium text-gray-500 dark:text-white/25">
            {percentage}
          </Text>
        )}
      </View>

      <Text className="mt-4 text-[10px] font-medium uppercase tracking-wide text-gray-500 dark:text-white/30">
        {label}
      </Text>

      <Text className="mt-1 text-base font-semibold text-gray-900 dark:text-white">
        {value}
      </Text>

      {pendingLabel && (
        <Text className="mt-1 text-[10px] text-amber-600 dark:text-amber-400">
          {pendingLabel}
        </Text>
      )}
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
    hasPreviousPeriod &&
    previousPeriodEarnings !== 0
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

  if (loading) {
    return (
      <View
        className={[
          "w-full overflow-hidden rounded-2xl",
          "border border-gray-200 dark:border-white/[0.08]",
          "bg-gray-100 dark:bg-[#121212]",
          className,
        ].join(" ")}
      >
        <View className="border-b border-gray-200 p-4 dark:border-white/[0.07]">
          <View className="h-4 w-36 rounded bg-gray-200 dark:bg-white/[0.07]" />

          <View className="mt-2 h-3 w-48 rounded bg-gray-200 dark:bg-white/[0.05]" />
        </View>

        <View className="flex-row flex-wrap gap-3 p-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <View key={index} className="w-[48%]">
              <StatSkeleton />
            </View>
          ))}
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View
        className={[
          "w-full overflow-hidden rounded-2xl",
          "border border-gray-200 dark:border-white/[0.08]",
          "bg-gray-100 dark:bg-[#121212]",
          className,
        ].join(" ")}
      >
        <View className="items-center justify-center px-5 py-12">
          <View className="h-12 w-12 items-center justify-center rounded-2xl bg-red-400/10">
            <TrendingDown
              size={20}
              color="#EF4444"
            />
          </View>

          <Text className="mt-4 text-center text-sm font-semibold text-gray-800 dark:text-white">
            Unable to load earnings
          </Text>

          <Text className="mt-1.5 max-w-sm text-center text-xs leading-5 text-gray-600 dark:text-white/40">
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
        "border border-gray-200 dark:border-white/[0.08]",
        "bg-gray-100 dark:bg-[#121212]",
        className,
      ].join(" ")}
    >
      {/* Tribe glow */}
      <View
        pointerEvents="none"
        className="absolute -right-24 -top-24 h-56 w-56 rounded-full bg-[#FFD84D]/[0.07]"
      />

      <View>
        {/* Header */}
        <View className="flex-row flex-wrap items-center justify-between gap-4 border-b border-gray-200 p-4 dark:border-white/[0.07]">
          <View className="flex-row flex-1 items-center gap-2">
            <View className="h-9 w-9 items-center justify-center rounded-xl bg-yellow-600/10 dark:bg-[#FFD84D]/10">
              <Coins
                size={16}
                color="#CA8A04"
              />
            </View>

            <View className="flex-1">
              <Text className="text-base font-semibold text-gray-800 dark:text-white">
                Earnings overview
              </Text>

              <Text className="mt-1 text-xs text-gray-600 dark:text-white/40">
                Track your Tribe monetization performance
              </Text>
            </View>
          </View>

          <View className="flex-row items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 dark:border-white/[0.07] dark:bg-white/[0.025]">
            <CalendarDays
              size={14}
              color="#9CA3AF"
            />

            <Text className="text-xs font-medium text-gray-600 dark:text-white/50">
              {periodLabel}
            </Text>
          </View>
        </View>

        <View className="p-4">
          {/* Main earnings */}
          <View className="rounded-2xl border border-[#FFD84D]/20 bg-yellow-50 p-4 dark:border-[#FFD84D]/10 dark:bg-[#FFD84D]/[0.035]">
            <View className="gap-5">
              <View>
                <Text className="text-xs text-gray-600 dark:text-white/40">
                  Total earnings
                </Text>

                <View className="mt-1.5 flex-row flex-wrap items-center gap-3">
                  <Text className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
                    {formatCurrency(totalEarnings, currency)}
                  </Text>

                  {hasPreviousPeriod && (
                    <View
                      className={[
                        "flex-row items-center gap-1 rounded-lg px-2 py-1",
                        earningsGrowing
                          ? "bg-emerald-600/10 dark:bg-emerald-400/10"
                          : "bg-red-400/10",
                      ].join(" ")}
                    >
                      {earningsGrowing ? (
                        <ArrowUpRight
                          size={12}
                          color="#059669"
                        />
                      ) : (
                        <ArrowDownRight
                          size={12}
                          color="#EF4444"
                        />
                      )}

                      <Text
                        className={[
                          "text-[10px] font-semibold",
                          earningsGrowing
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-red-500 dark:text-red-400",
                        ].join(" ")}
                      >
                        {formatPercentage(earningsChange)}
                      </Text>
                    </View>
                  )}
                </View>

                {hasPreviousPeriod && (
                  <Text className="mt-2 text-[11px] text-gray-600 dark:text-white/30">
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

                <Text className="text-xs text-gray-600 dark:text-white/30">
                  {earningsGrowing
                    ? "Earnings are growing"
                    : "Earnings are down"}
                </Text>
              </View>
            </View>
          </View>

          {/* Stats */}
          <View className="mt-4 flex-row flex-wrap gap-3">
            <View className="w-[48%]">
              <EarningsStatCard
                icon={
                  <Wallet
                    size={16}
                    color="#059669"
                  />
                }
                iconBackground="bg-emerald-600/10 dark:bg-emerald-400/10"
                label="Available"
                value={formatCurrency(
                  availableBalance,
                  currency
                )}
                percentage={`${availablePercentage.toFixed(0)}%`}
              />
            </View>

            <View className="w-[48%]">
              <EarningsStatCard
                icon={
                  <Clock3
                    size={16}
                    color="#D97706"
                  />
                }
                iconBackground="bg-amber-600/10 dark:bg-amber-400/10"
                label="Pending"
                value={formatCurrency(
                  pendingBalance,
                  currency
                )}
                percentage={`${pendingPercentage.toFixed(0)}%`}
              />
            </View>

            <View className="w-[48%]">
              <EarningsStatCard
                icon={
                  <ArrowUpRight
                    size={16}
                    color="#2563EB"
                  />
                }
                iconBackground="bg-blue-600/10 dark:bg-blue-400/10"
                label="Withdrawn"
                value={formatCurrency(
                  withdrawnAmount,
                  currency
                )}
              />
            </View>

            <View className="w-[48%]">
              <EarningsStatCard
                icon={
                  <CheckCircle2
                    size={16}
                    color="#CA8A04"
                  />
                }
                iconBackground="bg-yellow-600/10 dark:bg-[#FFD84D]/10"
                label="Transactions"
                value={String(completedTransactions)}
                pendingLabel={
                  pendingTransactions > 0
                    ? `${pendingTransactions} pending`
                    : undefined
                }
              />
            </View>
          </View>

          {/* Balance distribution */}
          {totalFlow > 0 && (
            <View className="mt-5">
              <View className="flex-row flex-wrap items-center justify-between gap-2">
                <Text className="text-xs font-medium text-gray-600 dark:text-white/50">
                  Earnings distribution
                </Text>

                <Text className="text-[10px] text-gray-500 dark:text-white/25">
                  Available + pending + withdrawn
                </Text>
              </View>

              <View className="mt-3 h-2 flex-row overflow-hidden rounded-full bg-gray-200 dark:bg-white/[0.05]">
                {availablePercentage > 0 && (
                  <View
                    className="h-full bg-emerald-600 dark:bg-emerald-400"
                    style={{
                      width: `${availablePercentage}%`,
                    }}
                  />
                )}

                {pendingPercentage > 0 && (
                  <View
                    className="h-full bg-amber-600 dark:bg-amber-400"
                    style={{
                      width: `${pendingPercentage}%`,
                    }}
                  />
                )}

                {withdrawnAmount > 0 && (
                  <View
                    className="h-full bg-gray-400 dark:bg-white/20"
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

              <View className="mt-3 flex-row flex-wrap gap-x-4 gap-y-2">
                <View className="flex-row items-center gap-1.5">
                  <View className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  <Text className="text-[10px] text-gray-500 dark:text-white/35">
                    Available
                  </Text>
                </View>

                <View className="flex-row items-center gap-1.5">
                  <View className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                  <Text className="text-[10px] text-gray-500 dark:text-white/35">
                    Pending
                  </Text>
                </View>

                <View className="flex-row items-center gap-1.5">
                  <View className="h-1.5 w-1.5 rounded-full bg-gray-400 dark:bg-white/20" />
                  <Text className="text-[10px] text-gray-500 dark:text-white/35">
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
                      ? "bg-yellow-600 active:bg-yellow-500 dark:bg-[#FFD84D] dark:active:bg-[#FFE066]"
                      : "bg-gray-200 dark:bg-white/[0.06] opacity-50",
                  ].join(" ")}
                >
                  <ArrowUpRight
                    size={16}
                    color={availableBalance > 0 ? "#000000" : "#9CA3AF"}
                  />

                  <Text
                    className={[
                      "text-xs font-semibold",
                      availableBalance > 0
                        ? "text-black"
                        : "text-gray-500 dark:text-white/25",
                    ].join(" ")}
                  >
                    Withdraw earnings
                  </Text>
                </Pressable>
              )}

              {onViewTransactions && (
                <Pressable
                  onPress={onViewTransactions}
                  className="h-10 flex-row items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white active:bg-gray-50 dark:border-white/[0.08] dark:bg-white/[0.025] dark:active:bg-white/[0.05]"
                >
                  <Wallet
                    size={16}
                    color="#9CA3AF"
                  />

                  <Text className="text-xs font-semibold text-gray-700 dark:text-white/60">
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