"use client";

import { useState } from "react";
import {
  useNavigation,
} from "@/utils/useNavigation";


import TribeCoinBalanceCard from "@/components/coins/TribeCoinBalanceCard";
import TribeCoinQuickActions from "@/components/coins/TribeCoinQuickActions";
import TribeCoinEarningSources from "@/components/coins/TribeCoinEarningSources";
import TribeCoinRecentTransactions from "@/components/coins/TribeCoinRecentTransactions";
import TribeCoinHowItWorks from "@/components/coins/TribeCoinHowItWorks";
import TribeCoinSpendCard from "@/components/coins/TribeCoinSpendCard";

import { useTribeCoins } from "@/hooks/coins/useTribeCoins";

export default function CoinsPage() {
  const { push } =
    useNavigation();

  const {
    balance,
    transactions,
    conversionRates,
    loading,
    spending,
    spendError,
    refresh,
    spend,
    resetSpendError,
  } = useTribeCoins();
  
  function handleInvite() {
    push("/main/referrals");
  }

  const [showSpend, setShowSpend] =
    useState(false);

  function openSpend() {
    resetSpendError();
    setShowSpend(true);
  }

  function closeSpend() {
    resetSpendError();
    setShowSpend(false);
  }

  function handleSpend() {
    openSpend();

    window.setTimeout(() => {
      document
        .getElementById("trbc-spend")
        ?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
    }, 50);
  }

  function handleEarn() {
    document
      .getElementById("trbc-earning-sources")
      ?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
  }

  function handleHistory() {
    push("/main/coins/history");
  }

  function handleRewards() {
    push("/main/coins/rewards");
  }

  function handleHowItWorks() {
    document
      .getElementById("trbc-how-it-works")
      ?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
  }
  
  function handleBuy() {
    push("/main/coins/buy");
  }

  return (
    <main className="min-h-screen dark:bg-[#090909] bg-gray-200 px-4 py-6 dark:text-white text-gray-700 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-5xl">
        {/* Header */}
        <div className="mb-6">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-indigo-400">
            Tribe Economy
          </p>

          <h1 className="mt-1 text-xl font-semibold dark:text-white text-gray-700 sm:text-2xl">
            Tribe Coins
          </h1>

          <p className="mt-2 max-w-2xl text-xs leading-5 text-gray-600 dark:text-white/35">
            Earn, use and manage your TRBC across the
            Tribe ecosystem.
          </p>
        </div>

        {/* Balance */}
        <TribeCoinBalanceCard
          balance={balance}
          conversionRates={conversionRates}
          loading={loading}
          refreshing={loading}
          onRefresh={refresh}
          onSpend={handleSpend}
          onWithdraw={() => {
            push("/main/coins/withdraw");
          }}
        />

        {/* Quick actions */}
        <TribeCoinQuickActions
          onEarn={handleEarn}
          onBuy={handleBuy}
          onSpend={handleSpend}
          onHistory={handleHistory}
          onHowItWorks={handleHowItWorks}
          onRewards={handleRewards}
        />
  
        <button
          type="button"
          onClick={handleInvite}
          className="mt-4 w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          Invite Friends & Earn TRBC
        </button>

        {/* Spend */}
        {showSpend && (
          <div
            id="trbc-spend"
            className="mt-5 scroll-mt-6"
          >
            <TribeCoinSpendCard
              balance={balance}
              spending={spending}
              spendError={spendError}
              onSpend={spend}
              onClose={closeSpend}
            />
          </div>
        )}

        {/* Earning sources */}
        <div
          id="trbc-earning-sources"
          className="scroll-mt-6"
        >
          <TribeCoinEarningSources />
        </div>

        {/* Recent transactions */}
        <div
          id="trbc-recent-rewards"
          className="scroll-mt-6"
        >
          <TribeCoinRecentTransactions
            transactions={transactions}
            loading={loading}
            onViewAll={handleHistory}
          />
        </div>

        {/* How it works */}
        <div
          id="trbc-how-it-works"
          className="scroll-mt-6"
        >
          <TribeCoinHowItWorks />
        </div>

        {/* Footer note */}
        <div className="mt-5 pb-8 text-center">
          <p className="text-[10px] leading-5 text-gray-700 dark:text-white/20">
            TRBC is an internal Tribe economy unit.
            Reference values are informational and do
            not guarantee cash redemption.
          </p>
        </div>
      </div>
    </main>
  );
}