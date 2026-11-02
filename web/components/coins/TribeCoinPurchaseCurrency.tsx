"use client";

import {
  Check,
  ChevronDown,
  CreditCard,
} from "lucide-react";

import type { MonetizationCurrency } from "@/utils/monetization/types/monetization";

interface TribeCoinPurchaseCurrencyProps {
  value: MonetizationCurrency;
  onChange: (currency: MonetizationCurrency) => void;
}

const CURRENCIES: Array<{
  code: MonetizationCurrency;
  name: string;
  symbol: string;
  flag: string;
}> = [
  {
    code: "NGN",
    name: "Nigerian Naira",
    symbol: "₦",
    flag: "🇳🇬",
  },
  {
    code: "USD",
    name: "US Dollar",
    symbol: "$",
    flag: "🇺🇸",
  },
  {
    code: "GBP",
    name: "British Pound",
    symbol: "£",
    flag: "🇬🇧",
  },
  {
    code: "EUR",
    name: "Euro",
    symbol: "€",
    flag: "🇪🇺",
  },
];

export default function TribeCoinPurchaseCurrency({
  value,
  onChange,
}: TribeCoinPurchaseCurrencyProps) {
  const selected =
    CURRENCIES.find((currency) => currency.code === value) ??
    CURRENCIES[0];

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-white/[0.07] dark:bg-[#111111] sm:p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500 dark:bg-indigo-400/10 dark:text-indigo-400">
            <CreditCard size={19} />
          </div>

          <div>
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
              Payment currency
            </h2>

            <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/40">
              Choose the currency you want to use for your
              Tribe Coin purchase.
            </p>
          </div>
        </div>

        <span className="hidden rounded-full bg-gray-100 px-2.5 py-1 text-[10px] font-medium text-gray-500 dark:bg-white/[0.05] dark:text-white/40 sm:block">
          Checkout
        </span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {CURRENCIES.map((currency) => {
          const isSelected = currency.code === value;

          return (
            <button
              key={currency.code}
              type="button"
              onClick={() => onChange(currency.code)}
              aria-pressed={isSelected}
              className={[
                "relative flex min-h-[76px] flex-col items-start justify-center rounded-xl border px-3 py-3 text-left transition",
                "focus:outline-none focus:ring-2 focus:ring-indigo-500/40",
                isSelected
                  ? "border-indigo-500 bg-indigo-500/[0.07] dark:border-indigo-400 dark:bg-indigo-400/[0.08]"
                  : "border-gray-200 bg-gray-50 hover:border-gray-300 hover:bg-gray-100 dark:border-white/[0.07] dark:bg-white/[0.025] dark:hover:border-white/[0.14] dark:hover:bg-white/[0.05]",
              ].join(" ")}
            >
              <span className="text-lg leading-none">
                {currency.flag}
              </span>

              <span
                className={[
                  "mt-2 text-xs font-semibold",
                  isSelected
                    ? "text-indigo-600 dark:text-indigo-400"
                    : "text-gray-800 dark:text-white",
                ].join(" ")}
              >
                {currency.code}
              </span>

              <span className="mt-0.5 text-[10px] text-gray-500 dark:text-white/35">
                {currency.symbol} {currency.name}
              </span>

              {isSelected && (
                <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-indigo-500 text-white dark:bg-indigo-400 dark:text-[#090909]">
                  <Check size={12} strokeWidth={3} />
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex items-center gap-2 rounded-xl bg-gray-50 px-3 py-2.5 dark:bg-white/[0.025]">
        <span className="text-sm">{selected.flag}</span>

        <p className="text-[11px] leading-4 text-gray-500 dark:text-white/35">
          You will pay in{" "}
          <span className="font-semibold text-gray-700 dark:text-white/65">
            {selected.name} ({selected.code})
          </span>
          . The final payment amount is calculated by the
          Tribe payment system.
        </p>
      </div>
    </section>
  );
}