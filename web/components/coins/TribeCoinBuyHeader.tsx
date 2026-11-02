"use client";

import {
  ArrowLeft,
  Coins,
} from "lucide-react";

interface TribeCoinBuyHeaderProps {
  onBack: () => void;
}

export default function TribeCoinBuyHeader({
  onBack,
}: TribeCoinBuyHeaderProps) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-white/[0.07] dark:bg-[#111111] sm:p-6">
      {/* Decorative glow */}
      <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-indigo-500/10 blur-3xl dark:bg-indigo-400/10" />

      <div className="relative">
        {/* Back */}
        <button
          type="button"
          onClick={onBack}
          aria-label="Go back"
          className="mb-5 inline-flex h-9 items-center gap-2 rounded-lg px-2 text-xs font-medium text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 dark:text-white/45 dark:hover:bg-white/[0.05] dark:hover:text-white"
        >
          <ArrowLeft size={16} />

          <span>Back</span>
        </button>

        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-500 text-white shadow-sm shadow-indigo-500/20 dark:bg-indigo-400 dark:text-[#090909]">
            <Coins
              size={21}
              strokeWidth={2.2}
            />
          </div>

          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-indigo-500 dark:text-indigo-400">
              Tribe Economy
            </p>

            <h1 className="mt-1 text-xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-2xl">
              Buy Tribe Coins
            </h1>

            <p className="mt-2 max-w-xl text-xs leading-5 text-gray-500 dark:text-white/40 sm:text-sm">
              Get TRBC to use for eligible features,
              gifts, boosts and other experiences across
              Tribe.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}