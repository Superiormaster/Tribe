"use client";

import { useState } from "react";
import {
  ArrowDownToLine,
  ArrowLeft,
  Building2,
  ChevronRight,
  CreditCard,
  Plus,
  RefreshCw,
  Wallet,
} from "lucide-react";

import { useNavigation } from "@/utils/useNavigation";

import MonetizationHeader from "@/components/monetization/MonetizationHeader";
import { useWallet } from "@/hooks/monetization/useWallet";
import { usePayouts } from "@/hooks/monetization/usePayouts";
import { useTransactions } from "@/hooks/monetization/useTransactions";
import { useMonetization } from "@/hooks/monetization/useMonetization";

export default function MonetizationWalletPage() {
  const { push, back } = useNavigation();

  const {
    wallet,
    bankAccounts,
    loading: walletLoading,
    withdrawing,
    error: walletError,
  } = useWallet();

  const {
    dashboard,
    currency,
  } = useMonetization();
  
  const {
    transactions,
    loading: transactionsLoading,
  } = useTransactions({
    currency,
    pageSize: 5,
  });

  const {
    payouts,
    loading: payoutsLoading,
  } = usePayouts({
    pageSize: 5,
  });

  const loading =
    walletLoading ||
    transactionsLoading ||
    payoutsLoading;

  const availableBalance =
    wallet?.availableBalance ??
    dashboard?.availableBalance ??
    0;

  const pendingBalance =
    wallet?.pendingBalance ??
    dashboard?.pendingBalance ??
    0;

  const totalEarnings =
    wallet?.lifetimeEarnings ??
    dashboard?.totalEarnings ??
    0;

  function formatMoney(amount: number) {
    try {
      return new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency,
        maximumFractionDigits: 2,
      }).format(amount);
    } catch {
      return `${currency} ${amount.toLocaleString()}`;
    }
  }
  
  function formatPayoutMoney(
    amount: number,
    payoutCurrency: string
  ) {
    try {
      return new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency: payoutCurrency,
        maximumFractionDigits: 2,
      }).format(amount);
    } catch {
      return `${payoutCurrency} ${amount.toLocaleString()}`;
    }
  }

  function handleWithdraw() {
    if (availableBalance <= 0) {
      return;
    }

    push("/main/monetization/withdraw");
  }

  return (
    <main className="min-h-screen bg-gray-200 dark:bg-[#0D0D0D] text-gray-700 dark:text-white">
      <MonetizationHeader
        title="Creator Wallet"
        subtitle="Manage your available earnings, payouts and payment accounts."
        availableBalance={availableBalance}
        currency={currency}
        loading={loading}
        showBackButton
        onBack={back}
        onWithdraw={handleWithdraw}
        onWalletClick={() => {}}
        onSettings={() =>
          push("/main/monetization/settings")
        }
        onAnalytics={() =>
          push("/main/monetization/analytics")
        }
        onCoins={() =>
          push("/main/coins")
        }
      />

      <div className="mx-auto w-full max-w-5xl px-4 py-5 sm:px-6 sm:py-6 lg:px-8">

        {walletError && (
          <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-red-400/10 bg-red-400/[0.04] px-4 py-3">
            <p className="text-xs text-red-400 dark:text-red-300">
              {walletError}
            </p>

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="text-xs font-semibold text-red-400"
            >
              Retry
            </button>
          </div>
        )}

        {/* Balance overview */}
        <section className="rounded-2xl border border-white/[0.07] bg-gray-300 dark:bg-[#151515] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600/5 dark:bg-[#FFD84D]/10">
                <Wallet className="h-4 w-4 text-[#FFD84D]" />
              </div>

              <div>
                <p className="text-sm font-semibold text-gray-700 dark:text-white">
                  Wallet balance
                </p>

                <p className="text-[10px] text-gray-600 dark:text-white/30">
                  Creator earnings
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => window.location.reload()}
              disabled={loading}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-700 dark:text-white/30 dark:hover:bg-white/[0.04] dark:hover:text-white disabled:opacity-40"
              aria-label="Refresh wallet"
            >
              <RefreshCw
                className={[
                  "h-4 w-4",
                  loading ? "animate-spin" : "",
                ].join(" ")}
              />
            </button>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <BalanceItem
              label="Available"
              value={formatMoney(availableBalance)}
              highlight
            />

            <BalanceItem
              label="Pending"
              value={formatMoney(pendingBalance)}
            />

            <BalanceItem
              label="Total earned"
              value={formatMoney(totalEarnings)}
            />
          </div>

          <button
            type="button"
            onClick={handleWithdraw}
            disabled={
              withdrawing ||
              availableBalance <= 0
            }
            className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#FFD84D] text-xs font-bold text-black transition hover:bg-[#FFE066] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowDownToLine className="h-4 w-4" />

            {withdrawing
              ? "Processing..."
              : "Withdraw"}
          </button>
        </section>

        {/* Payout accounts */}
        <section className="mt-5 rounded-2xl border border-white/[0.07] bg-gray-300 dark:bg-[#151515]">
          <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] p-5">
            <div>
              <h2 className="text-sm font-semibold text-gray-700 dark:text-white">
                Payout accounts
              </h2>

              <p className="mt-1 text-xs text-gray-600 dark:text-white/30">
                Where your creator earnings are sent.
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                push("/main/monetization/bank-accounts")
              }
              className="flex h-9 items-center gap-1.5 rounded-lg bg-white/[0.04] px-3 text-[10px] font-semibold text-gray-700 dark:text-white/60 transition dark:hover:bg-white/[0.07] dark:hover:text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              Add bank account
            </button>
          </div>

          <div className="p-5">
            {!bankAccounts ||
            bankAccounts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/[0.08] px-4 py-7 text-center">
                <Building2 className="mx-auto h-6 w-6 text-gray-700 dark:text-white/20" />

                <p className="mt-3 text-xs font-medium text-gray-600 dark:text-white/50">
                  No payout accounts yet
                </p>

                <p className="mt-1 text-[10px] leading-5 text-gray-500 dark:text-white/25">
                  Add a bank account before requesting
                  a withdrawal.
                </p>

                <button
                  type="button"
                  onClick={() =>
                    push(
                      "/main/monetization/bank-accounts"
                    )
                  }
                  className="mt-4 rounded-lg bg-[#FFD84D] px-3 py-2 text-[10px] font-bold text-black"
                >
                  Add bank account
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {bankAccounts.map(
                  (account: any) => (
                    <div
                      key={account.id}
                      className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-gray-300 dark:bg-white/[0.02] p-3"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gray-200 dark:bg-white/[0.05]">
                          <CreditCard className="h-4 w-4 text-white/50" />
                        </div>

                        <div>
                          <p className="text-xs font-semibold text-gray-700 dark:text-white">
                            {account.bankName ??
                              account.bank_name ??
                              "Bank account"}
                          </p>

                          <p className="mt-0.5 text-[10px] text-gray-600 dark:text-white/30">
                            ••••{" "}
                            {account.last4 ??
                              account.accountNumber?.slice(
                                -4
                              )}
                          </p>
                        </div>
                      </div>

                      <span className="rounded-full bg-emerald-400/10 px-2 py-1 text-[9px] font-semibold text-emerald-400">
                        Payout account
                      </span>
                    </div>
                  )
                )}
              </div>
            )}
          </div>
        </section>

        {/* Recent payouts */}
        <section className="mt-5 rounded-2xl border border-white/[0.07] bg-gray-300 dark:bg-[#151515]">
          <div className="flex items-center justify-between border-b border-white/[0.06] p-5">
            <div>
              <h2 className="text-sm font-semibold text-gray-700 dark:text-white">
                Recent payouts
              </h2>

              <p className="mt-1 text-xs text-gray-600 dark:text-white/30">
                Your latest withdrawal activity.
              </p>
            </div>

            <ArrowDownToLine className="h-4 w-4 text-gray-700 dark:text-white/20" />
          </div>

          <div className="p-5">
            {payouts.length === 0 ? (
              <div className="py-7 text-center">
                <ArrowDownToLine className="mx-auto h-6 w-6 text-gray-700 dark:text-white/15" />

                <p className="mt-3 text-xs text-gray-500 dark:text-white/35">
                  No payouts yet
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {payouts
                  .slice(0, 5)
                  .map((payout: any) => (
                    <div
                      key={payout.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.05] bg-gray-300 dark:bg-white/[0.02] p-3"
                    >
                      <div>
                        <p className="text-xs font-medium text-gray-700 dark:text-white">
                          {formatPayoutMoney(
                            Number(payout.amount ?? 0),
                            payout.currency ?? currency
                          )}
                        </p>

                        <p className="mt-1 text-[10px] text-gray-600 dark:text-white/25">
                          {payout.status ??
                            "Processing"}
                        </p>
                      </div>

                      <span className="text-[10px] text-gray-500 dark:text-white/25">
                        {payout.createdAt ??
                          payout.created_at ??
                          ""}
                      </span>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </section>

        {/* Transactions */}
        <button
          type="button"
          onClick={() =>
            push(
              "/main/monetization/transactions"
            )
          }
          className="mt-5 flex w-full items-center justify-between rounded-2xl border border-white/[0.07] bg-gray-300 dark:bg-[#151515] p-5 text-left transition hover:border-white/[0.12] dark:hover:bg-[#181818]"
        >
          <div>
            <p className="text-sm font-semibold text-gray-700 dark:text-white">
              View transactions
            </p>

            <p className="mt-1 text-xs text-gray-600 dark:text-white/30">
              See all earnings and wallet activity.
            </p>
          </div>

          <ChevronRight className="h-4 w-4 text-gray-700 dark:text-white/30" />
        </button>

        <div className="h-8" />
      </div>
    </main>
  );
}

function BalanceItem({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={[
        "rounded-xl border p-4",
        highlight
          ? "border-[#FFD84D]/10 bg-gray-200 dark:bg-[#FFD84D]/[0.035]"
          : "border-white/[0.06] bg-gray-300 dark:bg-white/[0.02]",
      ].join(" ")}
    >
      <p className="text-[10px] uppercase tracking-wide text-gray-700 dark:text-white/25">
        {label}
      </p>

      <p
        className={[
          "mt-2 text-lg font-bold",
          highlight
            ? "text-yellow-600 dark:text-[#FFD84D]"
            : "text-gray-600 dark:text-white",
        ].join(" ")}
      >
        {value}
      </p>
    </div>
  );
}