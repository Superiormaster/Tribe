"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Coins, Loader2, Wallet } from "lucide-react";
import { useNavigation } from "@/utils/useNavigation";

import {
  getTribeCoinBalance,
  getTribeCoinWithdrawalLimits,
  withdrawTribeCoins,
} from "@/utils/monetization/services/monetization";

import type {
  TribeCoinBalance,
  TribeCoinWithdrawalResponse,
  TribeCoinWithdrawalLimits,
} from "@/utils/monetization/services/monetization";

type WithdrawalBalanceType = "earnings" | "reward";

export default function TribeCoinWithdrawPage() {
  const { push } = useNavigation();

  const [balance, setBalance] =
    useState<TribeCoinBalance | null>(null);
  
  const [balanceType, setBalanceType] =
    useState<WithdrawalBalanceType>("earnings");
  
  const [withdrawalLimits, setWithdrawalLimits] =
    useState<TribeCoinWithdrawalLimits | null>(null);

  const [amount, setAmount] =
    useState("");

  const [loading, setLoading] =
    useState(true);

  const [withdrawing, setWithdrawing] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [success, setSuccess] =
    useState<TribeCoinWithdrawalResponse | null>(
      null
    );

  useEffect(() => {
    async function loadBalance() {
      setLoading(true);
      setError(null);

      try {
        const [balanceData, limitsData] = await Promise.all([
          getTribeCoinBalance(),
          getTribeCoinWithdrawalLimits(),
        ]);
  
        setBalance(balanceData);
        setWithdrawalLimits(limitsData);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load your Tribe Coin balance."
        );
      } finally {
        setLoading(false);
      }
    }

    loadBalance();
  }, []);
  
  const formatMoney = (
    value: number | string,
    currency: string
  ) =>
    new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number(value));

  const withdrawableBalance = useMemo(() => {
    if (!balance) return 0;
  
    return Number(
      balanceType === "earnings"
        ? balance.earnings_balance ?? 0
        : balance.reward_balance ?? 0
    );
  }, [balance, balanceType]);

  const numericAmount = Number(amount || 0);

  const estimatedUsd =
    numericAmount > 0
      ? numericAmount * 0.007
      : 0;

  function handleMax() {
    setAmount(
      String(withdrawableBalance)
    );
  }

  async function handleWithdraw() {
    setError(null);
    setSuccess(null);

    if (!amount) {
      setError(
        "Enter the amount of TRBC you want to withdraw."
      );
      return;
    }

    if (numericAmount <= 0) {
      setError(
        "Withdrawal amount must be greater than zero."
      );
      return;
    }

    if (numericAmount > withdrawableBalance) {
      setError(
        "You do not have enough earned TRBC to withdraw."
      );
      return;
    }

    setWithdrawing(true);

    try {
      const response = await withdrawTribeCoins(
        amount,
        balanceType
      );

      setSuccess(response);

      setAmount("");

      const refreshed =
        await getTribeCoinBalance();

      setBalance(refreshed);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to complete the withdrawal."
      );
    } finally {
      setWithdrawing(false);
    }
  }

  if (success) {
    const withdrawal =
      success.withdrawal;

    return (
      <main className="min-h-screen bg-gray-200 px-4 py-6 text-gray-700 dark:bg-[#090909] dark:text-white sm:px-6 lg:px-8">
        <div className="mx-auto w-full max-w-xl">
          <button
            type="button"
            onClick={() =>
              push("/main/coins")
            }
            className="mb-6 flex items-center gap-2 text-xs text-gray-500 transition hover:text-indigo-500 dark:text-white/50 dark:hover:text-indigo-400"
          >
            <ArrowLeft size={16} />
            Back to Tribe Coins
          </button>

          <div className="rounded-2xl border border-gray-300 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-white/[0.03]">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-indigo-500/10 text-indigo-500">
              <Wallet size={26} />
            </div>

            <h1 className="mt-4 text-center text-xl font-semibold">
              Withdrawal Successful
            </h1>

            <p className="mt-2 text-center text-sm text-gray-500 dark:text-white/40">
              Your earned TRBC has been converted
              to your Tribe wallet.
            </p>

            <div className="mt-6 space-y-3 rounded-xl bg-gray-100 p-4 dark:bg-white/[0.04]">
              <Row
                label="TRBC withdrawn"
                value={`${Number(
                  withdrawal.trbc_amount
                ).toLocaleString()} TRBC`}
              />

              <Row
                label="USD value"
                value={`$${Number(
                  withdrawal.usd_amount
                ).toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}`}
              />

              <Row
                label="USD / NGN rate"
                value={`₦${Number(
                  withdrawal.usd_ngn_rate
                ).toLocaleString(undefined, {
                  maximumFractionDigits: 2,
                })}`}
              />

              <div className="my-2 border-t border-gray-200 dark:border-white/10" />

              <Row
                label="Added to wallet"
                value={`₦${Number(
                  withdrawal.wallet_amount
                ).toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}`}
                strong
              />
            </div>

            <p className="mt-4 text-center text-[10px] text-gray-400 dark:text-white/25">
              Reference: {withdrawal.reference}
            </p>

            <button
              type="button"
              onClick={() =>
                push("/main/coins")
              }
              className="mt-6 w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500"
            >
              Back to Tribe Coins
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-200 px-4 py-6 text-gray-700 dark:bg-[#090909] dark:text-white sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-xl">
        <button
          type="button"
          onClick={() =>
            push("/main/coins")
          }
          className="mb-6 flex items-center gap-2 text-xs text-gray-500 transition hover:text-indigo-500 dark:text-white/50 dark:hover:text-indigo-400"
        >
          <ArrowLeft size={16} />
          Back to Tribe Coins
        </button>

        <div className="mb-6">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-indigo-400">
            Tribe Economy
          </p>

          <h1 className="mt-1 text-xl font-semibold sm:text-2xl">
            Withdraw Tribe Coins
          </h1>

          <p className="mt-2 text-xs leading-5 text-gray-500 dark:text-white/35">
            Convert your earned TRBC into your
            real Tribe wallet balance.
          </p>
        </div>

        {/* Withdrawable balance */}
        <div className="rounded-2xl border border-gray-300 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-white/[0.03]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 dark:text-white/30">
                Withdrawable
              </p>

              <div className="mt-2 flex items-center gap-2">
                <Coins
                  size={18}
                  className="text-indigo-400"
                />

                {loading ? (
                  <div className="h-7 w-28 animate-pulse rounded bg-gray-200 dark:bg-white/10" />
                ) : (
                  <p className="text-2xl font-bold">
                    {withdrawableBalance.toLocaleString()}
                    <span className="ml-1 text-sm font-medium text-indigo-400">
                      TRBC
                    </span>
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              disabled={
                loading ||
                withdrawableBalance <= 0
              }
              onClick={handleMax}
              className="rounded-lg border border-indigo-500/30 px-3 py-2 text-[11px] font-semibold text-indigo-500 transition hover:bg-indigo-500/10 disabled:cursor-not-allowed disabled:opacity-40"
            >
              MAX
            </button>
          </div>

          <div className="mt-4 rounded-xl bg-indigo-500/5 p-3">
            <p className="text-[11px] leading-5 text-gray-500 dark:text-white/40">
              Only <strong>earned TRBC</strong> can
              be withdrawn. Purchased TRBC cannot
              be converted into wallet money.
            </p>
          </div>
        </div>

        {/* Balance type */}
        <div className="mt-5 rounded-2xl border border-gray-300 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-white/[0.03]">
          <h2 className="text-sm font-semibold">
            Select balance
          </h2>
        
          <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/40">
            Choose which TRBC balance you want to withdraw.
          </p>
        
          <div className="mt-4 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                setBalanceType("earnings");
                setAmount("");
                setError(null);
              }}
              className={[
                "rounded-xl border p-3 text-left transition",
                balanceType === "earnings"
                  ? "border-indigo-500 bg-indigo-500/10"
                  : "border-gray-300 bg-gray-50 dark:border-white/10 dark:bg-white/[0.02]",
              ].join(" ")}
            >
              <p className="text-xs font-semibold">
                Earnings
              </p>
        
              <p className="mt-2 text-sm font-bold text-indigo-500">
                {Number(
                  balance?.earnings_balance ?? 0
                ).toLocaleString()} TRBC
              </p>
        
              <p className="mt-1 text-[10px] text-gray-500 dark:text-white/40">
                Challenge earnings
              </p>
            </button>
        
            <button
              type="button"
              onClick={() => {
                setBalanceType("reward");
                setAmount("");
                setError(null);
              }}
              className={[
                "rounded-xl border p-3 text-left transition",
                balanceType === "reward"
                  ? "border-indigo-500 bg-indigo-500/10"
                  : "border-gray-300 bg-gray-50 dark:border-white/10 dark:bg-white/[0.02]",
              ].join(" ")}
            >
              <p className="text-xs font-semibold">
                Rewards
              </p>
        
              <p className="mt-2 text-sm font-bold text-indigo-500">
                {Number(
                  balance?.reward_balance ?? 0
                ).toLocaleString()} TRBC
              </p>
        
              <p className="mt-1 text-[10px] text-gray-500 dark:text-white/40">
                Eligible creator rewards
              </p>
            </button>
          </div>
        
          {balanceType === "reward" && (
            <p className="mt-3 text-[11px] leading-5 text-amber-600 dark:text-amber-400">
              Reward withdrawals require active monetization.
            </p>
          )}
        </div>
  
        {/* Withdrawal form */}
        <div className="mt-5 rounded-2xl border border-gray-300 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-white/[0.03]">
          <label className="text-xs font-semibold text-gray-600 dark:text-white/60">
            TRBC amount
          </label>

          <div className="relative mt-2">
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="0.00000001"
              value={amount}
              onChange={(event) =>
                setAmount(event.target.value)
              }
              placeholder="Enter amount"
              disabled={withdrawing}
              className="w-full rounded-xl border border-gray-300 bg-gray-50 px-4 py-3 pr-16 text-lg font-semibold outline-none transition focus:border-indigo-500 dark:border-white/10 dark:bg-white/[0.04]"
            />

            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-indigo-400">
              TRBC
            </span>
          </div>

          {/* USD estimate */}
          <div className="mt-4 flex items-center justify-between text-xs">
            <span className="text-gray-400 dark:text-white/30">
              Reference value
            </span>

            <span className="font-semibold text-gray-700 dark:text-white/70">
              $
              {estimatedUsd.toLocaleString(
                undefined,
                {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                }
              )}
            </span>
          </div>
  
          {/* Minimum withdrawal */}
          <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-gray-100 px-3 py-3 dark:bg-white/[0.04]">
            <span className="text-xs text-gray-500 dark:text-white/40">
              Minimum withdrawal
            </span>
          
            <span className="text-sm font-semibold text-gray-700 dark:text-white/80">
              {withdrawalLimits
                ? formatMoney(
                    withdrawalLimits.minimum,
                    withdrawalLimits.currency
                  )
                : "Loading..."}
            </span>
          </div>

          <p className="mt-2 text-[10px] leading-5 text-gray-400 dark:text-white/25">
            Final amount is calculated using
            Tribe's current exchange rate
            when the withdrawal is processed.
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3 text-xs leading-5 text-red-500">
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={handleWithdraw}
            disabled={
              withdrawing ||
              loading ||
              !amount ||
              numericAmount <= 0 ||
              numericAmount > withdrawableBalance
            }
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {withdrawing ? (
              <>
                <Loader2
                  size={17}
                  className="animate-spin"
                />
                Processing...
              </>
            ) : (
              <>
                <Wallet size={17} />
                Withdraw TRBC
              </>
            )}
          </button>
        </div>

        {/* Information */}
        <div className="mt-5 rounded-2xl border border-gray-300 bg-white p-5 dark:border-white/10 dark:bg-white/[0.03]">
          <h2 className="text-sm font-semibold">
            How withdrawal works
          </h2>

          <div className="mt-4 space-y-3 text-xs leading-5 text-gray-500 dark:text-white/40">
            <p>
              <span className="font-semibold text-gray-700 dark:text-white/70">
                1.
              </span>{" "}
              You select earned TRBC.
            </p>

            <p>
              <span className="font-semibold text-gray-700 dark:text-white/70">
                2.
              </span>{" "}
              Tribe converts TRBC to USD using
              the fixed withdrawal value.
            </p>

            <p>
              <span className="font-semibold text-gray-700 dark:text-white/70">
                3.
              </span>{" "}
              The current exchange rate is
              applied.
            </p>

            <p>
              <span className="font-semibold text-gray-700 dark:text-white/70">
                4.
              </span>{" "}
              The resulting amount is added to
              your real Tribe wallet.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}

function Row({
  label,
  value,
  strong = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-xs text-gray-500 dark:text-white/40">
        {label}
      </span>

      <span
        className={
          strong
            ? "text-sm font-bold text-indigo-500"
            : "text-xs font-semibold text-gray-700 dark:text-white/70"
        }
      >
        {value}
      </span>
    </div>
  );
}