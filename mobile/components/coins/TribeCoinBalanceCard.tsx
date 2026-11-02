import {
  ArrowDownToLine,
  Coins,
  RefreshCw,
} from "lucide-react-native";
import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
} from "react-native";
import { useMemo } from "react";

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
  const totalBalance =
    balance?.total_balance ?? "0";

  const rewardBalance =
    balance?.reward_balance ?? "0";

  const purchasedBalance =
    balance?.purchased_balance ?? "0";

  const conversion = useMemo(() => {
    return conversionRates.find(
      (rate) =>
        rate.currency === "USD" &&
        rate.is_active
    );
  }, [conversionRates]);

  const approximateUsd = useMemo(() => {
    if (!conversion) {
      return null;
    }

    const coins = Number(totalBalance);
    const rateCoins = Number(conversion.coins);
    const fiatAmount = Number(
      conversion.fiat_amount
    );

    if (
      !Number.isFinite(coins) ||
      !Number.isFinite(rateCoins) ||
      !Number.isFinite(fiatAmount) ||
      rateCoins <= 0
    ) {
      return null;
    }

    return (
      (coins / rateCoins) *
      fiatAmount
    );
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
    if (value === null) {
      return null;
    }

    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 2,
    }).format(value);
  };

  const canWithdraw =
    Number(
      balance?.withdrawable_balance ?? 0
    ) > 0;

  return (
    <View className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111111]">
      <View className="p-5">
        <View className="flex-row items-start justify-between gap-4">
          <View className="flex-row items-center gap-3">
            <View className="h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/10">
              <Coins
                size={22}
                color="#818CF8"
              />
            </View>

            <View>
              <Text className="text-xs font-medium uppercase tracking-[0.12em] text-white/35">
                Tribe Coins
              </Text>

              <Text className="mt-0.5 text-base font-semibold text-white">
                Your TRBC balance
              </Text>
            </View>
          </View>

          {onRefresh && (
            <Pressable
              onPress={onRefresh}
              disabled={
                loading || refreshing
              }
              className="h-9 w-9 items-center justify-center rounded-lg active:bg-white/[0.05]"
            >
              {refreshing ? (
                <ActivityIndicator
                  size="small"
                  color="rgba(255,255,255,0.4)"
                />
              ) : (
                <RefreshCw
                  size={15}
                  color="rgba(255,255,255,0.35)"
                />
              )}
            </Pressable>
          )}
        </View>

        <View className="mt-7">
          <Text className="text-xs text-white/35">
            Total balance
          </Text>

          <View className="mt-1 flex-row items-end gap-2">
            {loading ? (
              <ActivityIndicator
                size="small"
                color="#818CF8"
              />
            ) : (
              <>
                <Text className="text-4xl font-bold tracking-tight text-white">
                  {formatCoins(
                    totalBalance
                  )}
                </Text>

                <Text className="mb-1 text-sm font-semibold text-indigo-400">
                  TRBC
                </Text>
              </>
            )}
          </View>

          {!loading &&
            approximateUsd !== null && (
              <Text className="mt-2 text-xs text-white/30">
                Reference value:{" "}
                <Text className="text-white/50">
                  {formatUsd(
                    approximateUsd
                  )}
                </Text>
              </Text>
            )}

          <Text className="mt-2 text-xs leading-5 text-white/30">
            TRBC is Tribe's internal currency.
            Earned coins and purchased coins
            may have different uses and
            eligibility.
          </Text>
        </View>

        <View className="mt-6 flex-row gap-3">
          <View className="flex-1 rounded-xl border border-white/[0.06] bg-white/[0.025] p-4">
            <Text className="text-[11px] text-white/30">
              Earned
            </Text>

            <Text className="mt-1 text-lg font-semibold text-white">
              {loading
                ? "—"
                : formatCoins(
                    rewardBalance
                  )}
            </Text>

            <Text className="mt-0.5 text-[10px] text-white/25">
              TRBC
            </Text>
          </View>

          <View className="flex-1 rounded-xl border border-white/[0.06] bg-white/[0.025] p-4">
            <Text className="text-[11px] text-white/30">
              Purchased
            </Text>

            <Text className="mt-1 text-lg font-semibold text-white">
              {loading
                ? "—"
                : formatCoins(
                    purchasedBalance
                  )}
            </Text>

            <Text className="mt-0.5 text-[10px] text-white/25">
              TRBC
            </Text>
          </View>
        </View>

        <View className="mt-5 flex-row gap-2">
          {onSpend && (
            <Pressable
              onPress={onSpend}
              className="flex-1 items-center justify-center rounded-xl bg-indigo-500 px-4 py-3 active:bg-indigo-400"
            >
              <Text className="text-sm font-semibold text-white">
                Spend TRBC
              </Text>
            </Pressable>
          )}

          {onWithdraw && (
            <Pressable
              onPress={onWithdraw}
              disabled={!canWithdraw}
              className="flex-1 flex-row items-center justify-center gap-2 rounded-xl border border-white/[0.08] px-4 py-3 active:bg-white/[0.04]"
            >
              <ArrowDownToLine
                size={15}
                color={
                  canWithdraw
                    ? "rgba(255,255,255,0.7)"
                    : "rgba(255,255,255,0.2)"
                }
              />

              <Text
                className={
                  canWithdraw
                    ? "text-sm font-semibold text-white/70"
                    : "text-sm font-semibold text-white/20"
                }
              >
                Withdraw
              </Text>
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
}