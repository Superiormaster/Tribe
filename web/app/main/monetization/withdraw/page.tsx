"use client";

import {
  ArrowLeft,
  RefreshCw,
  Wallet as WalletIcon,
} from "lucide-react";
import { useCallback, useState } from "react";

import { useNavigation } from "@/utils/useNavigation";

import WalletCard from "@/components/monetization/WalletCard";
import WithdrawCard from "@/components/monetization/WithdrawCard";
import PayoutHistory from "@/components/monetization/PayoutHistory";

import { useWallet } from "@/hooks/monetization/useWallet";
import { useWithdraw } from "@/hooks/monetization/useWithdraw";
import { usePayouts } from "@/hooks/monetization/usePayouts";

import { useMonetization } from "@/hooks/monetization/useMonetization";

export default function PayoutsPage() {
  const { push, back } = useNavigation();

  const {
    currency,
    dashboard,
    refresh: refreshDashboard,
  } = useMonetization();

  const {
    wallet,
    bankAccounts,
    loading: walletLoading,
    withdrawing: walletWithdrawing,
    error: walletError,
    withdrawalError,
    refresh: refreshWallet,
  } = useWallet();

  const {
    withdrawing,
    success: withdrawalSuccess,
    error: withdrawalSubmitError,
    submitWithdrawal,
    reset: resetWithdrawal,
  } = useWithdraw();

  const {
    payouts,
    count: payoutCount,
    loading: payoutsLoading,
    error: payoutsError,
    refresh: refreshPayouts,
  } = usePayouts({ pageSize: 10 });

  const [selectedBankId, setSelectedBankId] =
    useState<string | null>(null);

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

  const minimumWithdrawal =
    dashboard?.minimumWithdrawal ?? 0;

  const selectedBankAccount =
    bankAccounts?.find(
      (account) =>
        String(account.id) === String(selectedBankId)
    ) ??
    bankAccounts?.find((account) => account.is_default) ??
    bankAccounts?.[0] ??
    null;

  const refresh = useCallback(async () => {
    await Promise.allSettled([
      refreshDashboard(),
      refreshWallet(),
      refreshPayouts(),
    ]);
  }, [
    refreshDashboard,
    refreshWallet,
    refreshPayouts,
  ]);

  const handleWithdraw = async (amount: number) => {
    if (!selectedBankAccount || amount <= 0) return;

    const result = await submitWithdrawal({
      amount,
      bankAccountId: selectedBankAccount.id,
      currency: "NGN",
    });

    if (result) {
      await refresh();
    }
  };

  const busy =
    walletLoading ||
    payoutsLoading ||
    withdrawing ||
    walletWithdrawing;

  return (
    <main className="min-h-screen bg-gray-200 text-gray-800 dark:bg-[#0D0D0D] dark:text-white">
      <div className="mx-auto w-full max-w-5xl px-4 py-5 sm:px-6 sm:py-8">
        {/* Page header */}
        <header className="mb-6 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={back}
              aria-label="Go back"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-white/65 transition hover:bg-white/[0.08] hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>

            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFD84D]/10">
                <WalletIcon className="h-5 w-5 text-[#FFD84D]" />
              </div>

              <div className="min-w-0">
                <h1 className="truncate text-lg font-bold text-gray-900 dark:text-white">
                  Payouts
                </h1>
                <p className="mt-0.5 text-xs text-gray-600 dark:text-white/40">
                  Manage withdrawals and payout history.
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void refresh()}
            disabled={busy}
            className="flex h-10 shrink-0 items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 text-xs font-medium text-white/60 transition hover:bg-white/[0.08] hover:text-white disabled:opacity-40"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${
                busy ? "animate-spin" : ""
              }`}
            />
            <span className="hidden sm:inline">
              Refresh
            </span>
          </button>
        </header>

        {/* Wallet summary */}
        <section className="mb-5">
          <WalletCard
            availableBalance={availableBalance}
            pendingBalance={pendingBalance}
            totalEarnings={totalEarnings}
            currency={currency}
            loading={walletLoading}
            onWithdraw={() => {
              document
                .getElementById("withdraw-card")
                ?.scrollIntoView({
                  behavior: "smooth",
                  block: "start",
                });
            }}
            onViewTransactions={() =>
              push("/main/monetization/transactions")
            }
          />
        </section>

        {/* Withdrawal form */}
        <section
          id="withdraw-card"
          className="mb-5 scroll-mt-5"
        >
          <WithdrawCard
            availableBalance={availableBalance}
            currency={currency}
            minimumWithdrawal={minimumWithdrawal}
            bankAccounts={bankAccounts ?? []}
            selectedBankAccount={selectedBankAccount}
            loading={walletLoading}
            submitting={withdrawing || walletWithdrawing}
            error={
              withdrawalSubmitError ??
              withdrawalError ??
              walletError
            }
            success={
              withdrawalSuccess
                ? "Your withdrawal request was submitted."
                : null
            }
            onWithdraw={(amount) => {
              void handleWithdraw(amount);
            }}
            onSelectBankAccount={(account) => {
              setSelectedBankId(String(account.id));
            }}
            onAddBankAccount={() =>
              push("/main/monetization/settings")
            }
          />
        </section>

        {/* Payout history */}
        <section className="rounded-2xl border border-white/[0.08] bg-[#121212] p-4 sm:p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-white">
                Payout history
              </h2>
              <p className="mt-1 text-xs text-white/35">
                Review your withdrawal requests and payout statuses.
              </p>
            </div>

            <span className="rounded-lg bg-white/[0.05] px-2.5 py-1 text-[11px] text-white/50">
              {payoutCount} {payoutCount === 1 ? "payout" : "payouts"}
            </span>
          </div>

          <PayoutHistory
            payouts={payouts}
            loading={payoutsLoading}
            error={payoutsError}
            onRetry={() => void refreshPayouts()}
            onViewPayout={(payout) => {
              push(
                `/main/monetization/payouts/${encodeURIComponent(
                  String(payout.id)
                )}`
              );
            }}
          />
        </section>

        <p className="mt-4 text-center text-[11px] leading-5 text-gray-600 dark:text-white/30">
          Tribe will respond to withdrawal requests within seven days.
          Requests are reviewed before processing, and the response deadline
          is not a guarantee of bank settlement within that period.
          Where currency conversion applies, the final payout amount may
          change with the applicable exchange rate.
        </p>
      </div>
    </main>
  );
}