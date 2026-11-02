"use client";

import {
  ArrowDownToLine,
  Coins,
  RefreshCw,
  TrendingUp,
  Gift,
  ShoppingBag,
} from "lucide-react";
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

  const earningsBalance =
    balance?.earnings_balance ?? "0";

  const rewardBalance =
    balance?.reward_balance ?? "0";

  const purchasedBalance =
    balance?.purchased_balance ?? "0";

  const withdrawableBalance =
    balance?.withdrawable_balance ?? "0";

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
      iconClass: "text-emerald-500",
      iconBackground: "bg-emerald-500/10",
      valueClass: "text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "Rewards",
      amount: rewardBalance,
      description: "Reward TRBC",
      icon: Gift,
      iconClass: "text-amber-500",
      iconBackground: "bg-amber-500/10",
      valueClass: "text-amber-600 dark:text-amber-400",
    },
    {
      label: "Purchased",
      amount: purchasedBalance,
      description: "Bought TRBC",
      icon: ShoppingBag,
      iconClass: "text-indigo-500",
      iconBackground: "bg-indigo-500/10",
      valueClass: "text-indigo-600 dark:text-indigo-400",
    },
  ];

  return (
    <section className="overflow-hidden rounded-2xl border border-gray-300 bg-white dark:border-white/[0.08] dark:bg-[#111111]">
      <div className="relative p-5 sm:p-6">
        <div className="absolute right-0 top-0 h-40 w-40 rounded-full bg-indigo-500/[0.08] blur-3xl" />

        <div className="relative">
          {/* Header */}
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/10">
                <Coins
                  size={22}
                  className="text-indigo-400"
                />
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-[0.12em] text-gray-500 dark:text-white/35">
                  Tribe Economy
                </p>

                <h2 className="mt-0.5 text-base font-semibold text-gray-800 dark:text-white">
                  Your TRBC balance
                </h2>
              </div>
            </div>

            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                disabled={loading || refreshing}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 transition hover:bg-gray-100 dark:text-white/40 dark:hover:bg-white/[0.05] dark:hover:text-white/70 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Refresh Tribe Coin balance"
              >
                <RefreshCw
                  size={15}
                  className={
                    refreshing ? "animate-spin" : ""
                  }
                />
              </button>
            )}
          </div>

          {/* Total balance */}
          <div className="mt-7">
            <p className="text-xs text-gray-500 dark:text-white/35">
              Total balance
            </p>

            <div className="mt-1 flex flex-wrap items-end gap-2">
              {loading ? (
                <div className="h-10 w-48 animate-pulse rounded-lg bg-gray-200 dark:bg-white/[0.06]" />
              ) : (
                <span className="text-4xl font-bold tracking-tight text-gray-900 dark:text-white">
                  {formatCoins(totalBalance)}
                </span>
              )}

              {!loading && (
                <span className="mb-1 text-sm font-semibold text-indigo-500">
                  TRBC
                </span>
              )}
            </div>

            {!loading && approximateUsd !== null && (
              <p className="mt-2 text-xs text-gray-500 dark:text-white/30">
                Reference value:{" "}
                <span className="text-gray-600 dark:text-white/50">
                  {formatUsd(approximateUsd)}
                </span>
              </p>
            )}

            <p className="mt-2 max-w-lg text-xs leading-5 text-gray-500 dark:text-white/35">
              Your TRBC is separated into earnings,
              rewards, and purchased coins. Each balance
              may have different spending and withdrawal
              eligibility.
            </p>
          </div>

          {/* Three separate balances */}
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {balanceCards.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.label}
                  className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-white/[0.06] dark:bg-white/[0.025]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-medium text-gray-600 dark:text-white/45">
                      {item.label}
                    </p>

                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-lg ${item.iconBackground}`}
                    >
                      <Icon
                        size={16}
                        className={item.iconClass}
                      />
                    </div>
                  </div>

                  <p
                    className={`mt-3 break-words text-xl font-bold ${item.valueClass}`}
                  >
                    {loading
                      ? "—"
                      : formatCoins(item.amount)}
                  </p>

                  <p className="mt-1 text-[10px] text-gray-500 dark:text-white/30">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Withdrawable balance */}
          <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-emerald-500/15 bg-emerald-500/[0.04] px-4 py-3">
            <div>
              <p className="text-xs font-medium text-gray-600 dark:text-white/45">
                Withdrawable balance
              </p>

              <p className="mt-1 text-lg font-bold text-emerald-600 dark:text-emerald-400">
                {loading
                  ? "—"
                  : `${formatCoins(withdrawableBalance)} TRBC`}
              </p>
            </div>

            <ArrowDownToLine
              size={20}
              className="shrink-0 text-emerald-500"
            />
          </div>

          {/* Actions */}
          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            {onSpend && (
              <button
                type="button"
                onClick={onSpend}
                className="flex flex-1 items-center justify-center rounded-xl bg-indigo-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-400 active:scale-[0.99]"
              >
                Spend TRBC
              </button>
            )}

            {onWithdraw && (
              <button
                type="button"
                onClick={onWithdraw}
                disabled={
                  loading ||
                  Number(withdrawableBalance) <= 0
                }
                className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-100 dark:border-white/[0.08] dark:text-white/70 dark:hover:bg-white/[0.04] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ArrowDownToLine size={15} />
                Withdraw
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}