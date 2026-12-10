import { useMemo } from "react";
import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
} from "react-native";
import {
  ArrowDownToLine,
  Coins,
  RefreshCw,
  TrendingUp,
  Gift,
  ShoppingBag,
} from "lucide-react-native";

import type {
  TribeCoinBalance,
  CoinConversionRate,
} from "@/utils/monetization/types/monetization";

interface TribeCoinBalanceCardProps {
  balance: TribeCoinBalance | null;
  conversionRates?: CoinConversionRate[];
  loading?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  onSpend?: () => void;
  onWithdraw?: () => void;
}

export default function TribeCoinBalanceCard({
  balance,
  conversionRates = [],
  loading = false,
  refreshing = false,
  onRefresh,
  onSpend,
  onWithdraw,
}: TribeCoinBalanceCardProps) {
  const totalBalance = balance?.total_balance ?? "0";
  const earningsBalance = balance?.earnings_balance ?? "0";
  const rewardBalance = balance?.reward_balance ?? "0";
  const purchasedBalance = balance?.purchased_balance ?? "0";
  const withdrawableBalance = balance?.withdrawable_balance ?? "0";

  const conversion = useMemo(
    () =>
      conversionRates.find(
        (rate) =>
          rate.currency === "USD" &&
          rate.is_active
      ),
    [conversionRates]
  );

  const approximateUsd = useMemo(() => {
    if (!conversion) return null;

    const coins = Number(totalBalance);
    const rateCoins = Number(conversion.coins);
    const fiatAmount = Number(conversion.fiat_amount);

    if (
      !Number.isFinite(coins) ||
      !Number.isFinite(rateCoins) ||
      !Number.isFinite(fiatAmount) ||
      rateCoins <= 0
    ) {
      return null;
    }

    return (coins / rateCoins) * fiatAmount;
  }, [conversion, totalBalance]);

  const formatCoins = (value: string) => {
    const number = Number(value);

    if (!Number.isFinite(number)) {
      return "0";
    }

    return number.toLocaleString("en-US", {
      maximumFractionDigits: 2,
    });
  };

  const formatUsd = (value: number | null) => {
    if (value === null) return null;

    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 2,
    }).format(value);
  };

  const balanceCards = [
    {
      label: "Earnings",
      amount: earningsBalance,
      description: "Earned TRBC",
      icon: TrendingUp,
      iconColor: "#10b981",
      iconBackground: "bg-emerald-500/10",
      valueClass: "text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "Rewards",
      amount: rewardBalance,
      description: "Reward TRBC",
      icon: Gift,
      iconColor: "#f59e0b",
      iconBackground: "bg-amber-500/10",
      valueClass: "text-amber-600 dark:text-amber-400",
    },
    {
      label: "Purchased",
      amount: purchasedBalance,
      description: "Bought TRBC",
      icon: ShoppingBag,
      iconColor: "#6366f1",
      iconBackground: "bg-indigo-500/10",
      valueClass: "text-indigo-600 dark:text-indigo-400",
    },
  ];

  const canWithdraw =
    Number.isFinite(Number(withdrawableBalance)) &&
    Number(withdrawableBalance) > 0;

  return (
    <View className="overflow-hidden rounded-2xl border border-gray-300 bg-white dark:border-white/[0.08] dark:bg-[#111111]">
      <View className="relative p-5">
        <View className="absolute right-0 top-0 h-40 w-40 rounded-full bg-indigo-500/[0.08]" />

        <View className="relative">
          {/* HEADER */}

          <View className="flex-row items-start justify-between gap-4">
            <View className="flex-1 flex-row items-center gap-3">
              <View className="h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/10">
                <Coins size={22} color="#818cf8" />
              </View>

              <View className="flex-1">
                <Text className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-white/35">
                  Tribe Economy
                </Text>

                <Text className="mt-0.5 text-base font-semibold text-gray-800 dark:text-white">
                  Your TRBC balance
                </Text>
              </View>
            </View>

            {onRefresh ? (
              <Pressable
                onPress={onRefresh}
                disabled={loading || refreshing}
                accessibilityRole="button"
                accessibilityLabel="Refresh Tribe Coin balance"
                className="h-9 w-9 items-center justify-center rounded-lg active:bg-gray-100 dark:active:bg-white/[0.05]"
                style={{
                  opacity: loading || refreshing ? 0.4 : 1,
                }}
              >
                {refreshing ? (
                  <ActivityIndicator
                    size="small"
                    color="#9ca3af"
                  />
                ) : (
                  <RefreshCw
                    size={15}
                    color="#9ca3af"
                  />
                )}
              </Pressable>
            ) : null}
          </View>

          {/* TOTAL BALANCE */}

          <View className="mt-7">
            <Text className="text-xs text-gray-500 dark:text-white/35">
              Total balance
            </Text>

            <View className="mt-1 flex-row flex-wrap items-end gap-2">
              {loading ? (
                <View className="h-10 w-48 rounded-lg bg-gray-200 dark:bg-white/[0.06]" />
              ) : (
                <Text className="text-4xl font-bold tracking-tight text-gray-900 dark:text-white">
                  {formatCoins(totalBalance)}
                </Text>
              )}

              {!loading ? (
                <Text className="mb-1 text-sm font-semibold text-indigo-500">
                  TRBC
                </Text>
              ) : null}
            </View>

            {!loading && approximateUsd !== null ? (
              <Text className="mt-2 text-xs text-gray-500 dark:text-white/30">
                Reference value:{" "}
                <Text className="text-gray-600 dark:text-white/50">
                  {formatUsd(approximateUsd)}
                </Text>
              </Text>
            ) : null}

            <Text className="mt-2 max-w-lg text-xs leading-5 text-gray-500 dark:text-white/35">
              Your TRBC is separated into earnings, rewards, and purchased
              coins. Each balance may have different spending and withdrawal
              eligibility.
            </Text>
          </View>

          {/* SEPARATE BALANCES */}

          <View className="mt-6 flex-row flex-wrap gap-3">
            {balanceCards.map((item) => {
              const Icon = item.icon;

              return (
                <View
                  key={item.label}
                  className="min-w-[45%] flex-1 rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-white/[0.06] dark:bg-white/[0.025]"
                >
                  <View className="flex-row items-center justify-between gap-2">
                    <Text className="flex-1 text-xs font-medium text-gray-600 dark:text-white/45">
                      {item.label}
                    </Text>

                    <View
                      className={`h-8 w-8 items-center justify-center rounded-lg ${item.iconBackground}`}
                    >
                      <Icon
                        size={16}
                        color={item.iconColor}
                      />
                    </View>
                  </View>

                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    className={`mt-3 text-xl font-bold ${item.valueClass}`}
                  >
                    {loading ? "—" : formatCoins(item.amount)}
                  </Text>

                  <Text className="mt-1 text-[10px] text-gray-500 dark:text-white/30">
                    {item.description}
                  </Text>
                </View>
              );
            })}
          </View>

          {/* WITHDRAWABLE BALANCE */}

          <View className="mt-4 flex-row items-center justify-between gap-3 rounded-xl border border-emerald-500/15 bg-emerald-500/[0.04] px-4 py-3">
            <View className="flex-1">
              <Text className="text-xs font-medium text-gray-600 dark:text-white/45">
                Withdrawable balance
              </Text>

              <Text className="mt-1 text-lg font-bold text-emerald-600 dark:text-emerald-400">
                {loading
                  ? "—"
                  : `${formatCoins(withdrawableBalance)} TRBC`}
              </Text>
            </View>

            <ArrowDownToLine
              size={20}
              color="#10b981"
            />
          </View>

          {/* ACTIONS */}

          <View className="mt-5 flex-col gap-2">
            {onSpend ? (
              <Pressable
                onPress={onSpend}
                accessibilityRole="button"
                className="flex-1 items-center justify-center rounded-xl bg-indigo-500 px-4 py-3 active:bg-indigo-400"
              >
                <Text className="text-sm font-semibold text-white">
                  Spend TRBC
                </Text>
              </Pressable>
            ) : null}

            {onWithdraw ? (
              <Pressable
                onPress={onWithdraw}
                disabled={loading || !canWithdraw}
                accessibilityRole="button"
                className="flex-1 flex-row items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-3 dark:border-white/[0.08] active:bg-gray-100 dark:active:bg-white/[0.04]"
                style={{
                  opacity:
                    loading || !canWithdraw ? 0.35 : 1,
                }}
              >
                <ArrowDownToLine
                  size={15}
                  color="#9ca3af"
                />

                <Text className="text-sm font-semibold text-gray-700 dark:text-white/70">
                  Withdraw
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </View>
    </View>
  );
}