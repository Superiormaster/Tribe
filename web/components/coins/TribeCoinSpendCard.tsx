"use client";

import React, { useState } from "react";

import {
  ArrowRight,
  Gift,
  Megaphone,
  Sparkles,
  Trophy,
  Wallet,
  X,
} from "lucide-react";

import {
  useNavigation,
} from "@/utils/useNavigation";

import type {
  TribeCoinBalance,
} from "@/utils/monetization/types/monetization";

interface TribeCoinSpendCardProps {
  balance: TribeCoinBalance | null;
  onClose?: () => void;
}

type SpendSource =
  | "boost"
  | "gift"
  | "premium"
  | "challenge";

const spendOptions = [
  {
    id: "boost" as const,
    title: "Boost content",
    description:
      "Use TRBC to increase visibility for eligible content.",
    icon: Megaphone,
    href: "/main/monetization/boost",
  },
  {
    id: "gift" as const,
    title: "Send a gift",
    description:
      "Use TRBC to support another creator.",
    icon: Gift,
    href: "/main/coins/gift",
  },
  {
    id: "premium" as const,
    title: "Premium features",
    description:
      "Unlock eligible premium Tribe features.",
    icon: Sparkles,
    href: "/main/premium/tribe",
  },
  {
    id: "challenge" as const,
    title: "Join a challenge",
    description:
      "Use TRBC for eligible Tribe challenges.",
    icon: Trophy,
    href: "/challenges",
  },
];

function formatAmount(amount: string) {
  const value = Number(amount);

  if (!Number.isFinite(value)) {
    return amount;
  }

  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(value);
}

export default function TribeCoinSpendCard({
  balance,
  onClose,
}: TribeCoinSpendCardProps) {
  const [source, setSource] =
    useState<SpendSource | null>(null);

  const { push } = useNavigation();

  function handleOptionClick(
    option: (typeof spendOptions)[number]
  ) {
    setSource(option.id);

    if (onClose) {
      onClose();
    }

    push(option.href);
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-white/[0.07] bg-white dark:bg-[#111111]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-4 sm:px-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400">
            <Wallet size={18} />
          </div>

          <div>
            <h2 className="text-sm font-semibold text-gray-700 dark:text-white">
              Spend TRBC
            </h2>

            <p className="mt-1 text-[11px] text-gray-600 dark:text-white/30">
              Choose how you want to use your Tribe Coins
            </p>
          </div>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-600 dark:text-white/30 transition hover:bg-white/[0.05] dark:hover:text-white"
            aria-label="Close"
          >
            <X size={17} />
          </button>
        )}
      </div>

      <div className="p-4 sm:p-5">
        {/* Balance */}
        <div className="mb-5 rounded-xl border border-white/[0.06] bg-gray-200 dark:bg-white/[0.02] p-4">
          <p className="text-[10px] uppercase tracking-wider text-gray-800 dark:text-white/25">
            Available balance
          </p>

          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-semibold text-gray-700 dark:text-white">
              {formatAmount(
                balance?.total_balance ?? "0"
              )}
            </span>

            <span className="text-xs font-medium text-indigo-400">
              TRBC
            </span>
          </div>

          <div className="mt-2 flex gap-4 text-[10px] text-gray-600 dark:text-white/30">
            <span>
              Earned:{" "}
              {formatAmount(
                balance?.earnings_balance ?? "0"
              )}
            </span>
  
            <span>
              Rewards:{" "}
              {formatAmount(
                balance?.reward_balance ?? "0"
              )}
            </span>

            <span>
              Purchased:{" "}
              {formatAmount(
                balance?.purchased_balance ?? "0"
              )}
            </span>
          </div>
        </div>

        {/* Options */}
        <div>
          <p className="mb-3 text-[11px] font-medium text-gray-600 dark:text-white/50">
            Choose what you want to spend on
          </p>

          <div className="grid gap-2 sm:grid-cols-2">
            {spendOptions.map((option) => {
              const Icon = option.icon;
              const active =
                source === option.id;

              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() =>
                    handleOptionClick(option)
                  }
                  className={[
                    "group flex items-start gap-3 rounded-xl border p-3 text-left transition",
                    active
                      ? "border-indigo-400/30 bg-indigo-500/[0.08]"
                      : "border-white/[0.06] bg-white/[0.015] hover:bg-white/[0.03]",
                  ].join(" ")}
                >
                  <span
                    className={[
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                      active
                        ? "bg-indigo-500/15 text-indigo-400"
                        : "bg-gray-900/5 dark:bg-white/[0.04] text-gray-500 dark:text-white/35",
                    ].join(" ")}
                  >
                    <Icon size={17} />
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="block text-xs font-medium text-gray-700 dark:text-white/75">
                        {option.title}
                      </span>

                      <ArrowRight
                        size={14}
                        className="shrink-0 text-gray-500 transition-transform group-hover:translate-x-0.5 dark:text-white/25"
                      />
                    </span>

                    <span className="mt-1 block text-[10px] leading-4 text-gray-600 dark:text-white/25">
                      {option.description}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <p className="mt-5 text-center text-[9px] leading-4 text-gray-600 dark:text-white/20">
          Each TRBC feature has its own dedicated page and
          spending flow.
        </p>
      </div>
    </section>
  );
}