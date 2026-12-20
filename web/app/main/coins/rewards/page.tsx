"use client";

import { useMemo } from "react";
import { useNavigation } from "@/utils/useNavigation";

import { useTribeCoins } from "@/hooks/coins/useTribeCoins";
import TribeCoinHistory from "@/components/coins/TribeCoinHistory";

function formatCoins(value: string | number) {
  const amount = Number(value || 0);

  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(amount);
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown date";
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export default function TribeCoinRewardsPage() {
  const { back } = useNavigation();

  const {
    balance,
    rewards,
    loading,
    refresh,
    transactionsPage,
    transactionsCount,
    transactionsPageSize,
    transactionsTotalPages,
    transactionsHasNext,
    transactionsHasPrevious,
    setTransactionsPage,
  } = useTribeCoins();

  const totalRewarded = useMemo(() => {
    return rewards.reduce((total, reward) => {
      return total + Number(reward.amount || 0);
    }, 0);
  }, [rewards]);

  const rewardCount = rewards.length;

  const latestReward = rewards[0];

  return (
    <main className="min-h-screen bg-gray-200 dark:bg-[#090909] px-4 py-6 text-white sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-5xl">
        {/* Header */}
        <div className="mb-6">
          <button
            type="button"
            onClick={back}
            className="mb-4 text-xs font-medium text-gray-700 dark:text-white/45 transition hover:text-white"
          >
            ← Back
          </button>

          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-indigo-400">
            Tribe Economy
          </p>

          <h1 className="mt-1 text-xl font-semibold text-gray-700 dark:text-white sm:text-2xl">
            TRBC Rewards
          </h1>

          <p className="mt-2 max-w-2xl text-xs leading-5 text-gray-600 dark:text-white/35">
            See the TRBC you have earned through eligible activity across Tribe.
          </p>
        </div>

        {/* Summary */}
        <section className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/[0.06] bg-gray-300 dark:bg-white/[0.025] p-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-gray-700 dark:text-white/35">
              Current earned balance
            </p>

            <p className="mt-3 text-2xl font-semibold text-gray-600 dark:text-white">
              {loading
                ? "—"
                : `${formatCoins(balance?.reward_balance ?? "0")} TRBC`}
            </p>

            <p className="mt-1 text-[11px] text-gray-500 dark:text-white/25">
              Earned TRBC currently held
            </p>
          </div>

          <div className="rounded-2xl border border-white/[0.06] bg-gray-300 dark:bg-white/[0.025] p-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-gray-700 dark:text-white/35">
              Reward activity
            </p>

            <p className="mt-3 text-2xl font-semibold text-gray-600 dark:text-white">
              {loading ? "—" : rewardCount}
            </p>

            <p className="mt-1 text-[11px] text-gray-500 dark:text-white/25">
              Recorded reward transactions
            </p>
          </div>

          <div className="rounded-2xl border border-white/[0.06] bg-gray-300 dark:bg-white/[0.025] p-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-gray-700 dark:text-white/35">
              Loaded rewards
            </p>

            <p className="mt-3 text-2xl font-semibold text-indigo-300">
              {loading ? "—" : `${formatCoins(totalRewarded)} TRBC`}
            </p>

            <p className="mt-1 text-[11px] text-gray-500 dark:text-white/25">
              From the reward history currently loaded
            </p>
          </div>
        </section>

        {/* Latest reward */}
        {latestReward && !loading && (
          <section className="mt-5 rounded-2xl border border-indigo-400/10 bg-indigo-500/[0.06] p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-indigo-300">
                  Latest reward
                </p>

                <h2 className="mt-1 text-sm font-semibold text-white">
                  {latestReward.description ||
                    latestReward.source_display ||
                    "Tribe reward"}
                </h2>

                <p className="mt-1 text-[11px] text-white/30">
                  {formatDate(latestReward.created_at)}
                </p>
              </div>

              <div className="text-left sm:text-right">
                <p className="text-xl font-semibold text-indigo-300">
                  +{formatCoins(latestReward.amount)} TRBC
                </p>
              </div>
            </div>
          </section>
        )}

        {/* Reward history */}
        <section className="mt-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-gray-700 dark:text-white">
                Reward history
              </h2>

              <p className="mt-1 text-[11px] text-gray-600 dark:text-white/30">
                Your recorded TRBC reward transactions.
              </p>
            </div>

            <button
              type="button"
              onClick={refresh}
              disabled={loading}
              className="rounded-xl border border-white/[0.07] px-3 py-2 text-[11px] font-medium text-gray-700 dark:text-white/55 transition hover:bg-white/[0.04] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              {loading ? "Refreshing..." : "Refresh"}
            </button>
          </div>

          <TribeCoinHistory
            transactions={rewards}
            loading={loading}
            onRefresh={refresh}
            onBack={back}
            currentPage={transactionsPage}
            totalPages={transactionsTotalPages}
            totalTransactions={transactionsCount}
            pageSize={transactionsPageSize}
            hasNextPage={transactionsHasNext}
            hasPreviousPage={transactionsHasPrevious}
            onPageChange={setTransactionsPage}
          />
        </section>

        {/* Information */}
        <section className="mt-5 rounded-2xl border border-white/[0.05] bg-white/[0.02] p-5">
          <h2 className="text-sm font-semibold text-gray-700 dark:text-white">
            About TRBC rewards
          </h2>

          <p className="mt-2 text-xs leading-5 text-gray-600 dark:text-white/35">
            TRBC rewards are distributed through Tribe's reward system based
            on eligible contribution and activity. There is no guaranteed
            number of coins for a particular action.
          </p>

          <p className="mt-3 text-xs leading-5 text-gray-600 dark:text-white/35">
            Reward Coins and Purchased Coins are separate. Purchased Coins
            are intended for spending and are not withdrawable.
          </p>

          <p className="mt-3 text-[10px] leading-5 text-gray-500 dark:text-white/20">
            Reward eligibility, distribution, withdrawal requirements and
            fraud controls may apply.
          </p>
        </section>
      </div>
    </main>
  );
}