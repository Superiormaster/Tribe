"use client";

import {
  ArrowRight,
  CheckCircle2,
  Coins,
  CreditCard,
  Loader2,
} from "lucide-react";

import type {
  MonetizationCurrency,
  TribeCoinPurchasePackage,
} from "@/utils/monetization/types/monetization";

interface TribeCoinPurchaseSummaryProps {
  package: TribeCoinPurchasePackage;
  paymentCurrency: MonetizationCurrency;
  paymentAmount?: string | null;
  purchasing: boolean;
  error?: string | null;
  onPurchase: () => void;
}

const CURRENCY_SYMBOLS: Record<
  MonetizationCurrency,
  string
> = {
  NGN: "₦",
  USD: "$",
  GBP: "£",
  EUR: "€",
};

export default function TribeCoinPurchaseSummary({
  package: coinPackage,
  paymentCurrency,
  paymentAmount,
  purchasing,
  error,
  onPurchase,
}: TribeCoinPurchaseSummaryProps) {
  const currencySymbol =
    CURRENCY_SYMBOLS[paymentCurrency];

  const formattedCoins = Number(
    coinPackage.coins
  ).toLocaleString();

  const formattedPaymentAmount =
    paymentAmount &&
    !Number.isNaN(Number(paymentAmount))
      ? Number(paymentAmount).toLocaleString(
          undefined,
          {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          }
        )
      : null;

  return (
    <section className="rounded-2xl border border-indigo-200 bg-white p-4 shadow-sm dark:border-indigo-400/10 dark:bg-[#111111] sm:p-5">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500 dark:bg-indigo-400/10 dark:text-indigo-400">
          <CreditCard size={19} />
        </div>

        <div>
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
            Purchase summary
          </h2>

          <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/40">
            Review your purchase before continuing
            to payment.
          </p>
        </div>
      </div>

      <div className="mt-5 overflow-hidden rounded-xl border border-gray-200 dark:border-white/[0.07]">
        {/* TRBC amount */}
        <div className="flex items-center justify-between gap-4 border-b border-gray-200 px-4 py-4 dark:border-white/[0.07]">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-500 dark:bg-indigo-400/10 dark:text-indigo-400">
              <Coins size={17} />
            </div>

            <div>
              <p className="text-xs text-gray-500 dark:text-white/40">
                Tribe Coins
              </p>

              <p className="mt-0.5 text-sm font-semibold text-gray-900 dark:text-white">
                {formattedCoins} TRBC
              </p>
            </div>
          </div>

          <CheckCircle2
            size={18}
            className="text-indigo-500 dark:text-indigo-400"
          />
        </div>

        {/* Payment currency */}
        <div className="flex items-center justify-between gap-4 border-b border-gray-200 px-4 py-4 dark:border-white/[0.07]">
          <div>
            <p className="text-xs text-gray-500 dark:text-white/40">
              Payment currency
            </p>

            <p className="mt-0.5 text-sm font-semibold text-gray-900 dark:text-white">
              {paymentCurrency}
            </p>
          </div>

          <span className="rounded-full bg-gray-100 px-2.5 py-1 text-[10px] font-semibold text-gray-600 dark:bg-white/[0.05] dark:text-white/50">
            Flutterwave
          </span>
        </div>

        {/* Amount */}
        <div className="bg-gray-50 px-4 py-4 dark:bg-white/[0.025]">
          <p className="text-xs text-gray-500 dark:text-white/40">
            You will pay
          </p>

          {formattedPaymentAmount ? (
            <p className="mt-1 text-xl font-bold tracking-tight text-gray-900 dark:text-white">
              {currencySymbol}
              {formattedPaymentAmount}
            </p>
          ) : (
            <p className="mt-1 text-sm font-medium text-gray-500 dark:text-white/40">
              Amount will be confirmed at checkout
            </p>
          )}
        </div>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-3">
          <p className="text-xs leading-5 text-red-600 dark:text-red-400">
            {error}
          </p>
        </div>
      )}

      <button
        type="button"
        onClick={onPurchase}
        disabled={purchasing}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3.5 text-sm font-semibold text-white transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-indigo-500 dark:hover:bg-indigo-600"
      >
        {purchasing ? (
          <>
            <Loader2
              size={17}
              className="animate-spin"
            />
            Preparing payment...
          </>
        ) : (
          <>
            Buy {formattedCoins} TRBC
            <ArrowRight size={17} />
          </>
        )}
      </button>

      <p className="mt-3 text-center text-[10px] leading-4 text-gray-400 dark:text-white/25">
        You will be redirected to Flutterwave to
        securely complete your payment.
      </p>
    </section>
  );
}