"use client";

import {
  Check,
  Coins,
  Sparkles,
} from "lucide-react";

import type { TribeCoinPurchasePackage } from "@/utils/monetization/types/monetization";

interface TribeCoinPackageCardProps {
  package: TribeCoinPurchasePackage;
  selected: boolean;
  onSelect: () => void;
}

export default function TribeCoinPackageCard({
  package: coinPackage,
  selected,
  onSelect,
}: TribeCoinPackageCardProps) {
  const formattedCoins = Number(
    coinPackage.coins
  ).toLocaleString();

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={[
        "group relative w-full overflow-hidden rounded-2xl border p-4 text-left transition-all duration-200",
        "focus:outline-none focus:ring-2 focus:ring-indigo-500/40",
        "sm:p-5",
        selected
          ? "border-indigo-500 bg-indigo-500/[0.07] shadow-md shadow-indigo-500/10 dark:border-indigo-400 dark:bg-indigo-400/[0.08]"
          : "border-gray-200 bg-white hover:border-indigo-300 hover:bg-gray-50 dark:border-white/[0.07] dark:bg-[#111111] dark:hover:border-white/[0.14] dark:hover:bg-white/[0.03]",
      ].join(" ")}
    >
      {/* Selected indicator */}
      {selected && (
        <div className="absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full bg-indigo-500 text-white dark:bg-indigo-400 dark:text-[#090909]">
          <Check
            size={14}
            strokeWidth={3}
          />
        </div>
      )}

      {/* Decorative glow */}
      <div
        className={[
          "pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full blur-2xl transition-opacity",
          selected
            ? "bg-indigo-500/20 opacity-100"
            : "bg-indigo-500/10 opacity-0 group-hover:opacity-100",
        ].join(" ")}
      />

      <div className="relative">
        {/* Icon */}
        <div
          className={[
            "flex h-11 w-11 items-center justify-center rounded-xl transition-colors",
            selected
              ? "bg-indigo-500 text-white dark:bg-indigo-400 dark:text-[#090909]"
              : "bg-indigo-500/10 text-indigo-500 dark:bg-indigo-400/10 dark:text-indigo-400",
          ].join(" ")}
        >
          <Coins
            size={21}
            strokeWidth={2}
          />
        </div>

        {/* Coins */}
        <div className="mt-4">
          <p className="text-xl font-bold tracking-tight text-gray-900 dark:text-white">
            {formattedCoins}
          </p>

          <p className="mt-0.5 text-xs font-semibold uppercase tracking-[0.12em] text-indigo-500 dark:text-indigo-400">
            TRBC
          </p>
        </div>

        {/* Reference price */}
        <div className="mt-4 flex items-center gap-1.5">
          <Sparkles
            size={13}
            className="text-amber-500"
          />

          <span className="text-xs text-gray-500 dark:text-white/40">
            ${coinPackage.reference_price} reference
          </span>
        </div>

        {/* Selection label */}
        <div className="mt-4">
          <span
            className={[
              "inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold",
              selected
                ? "bg-indigo-500/10 text-indigo-600 dark:bg-indigo-400/10 dark:text-indigo-400"
                : "bg-gray-100 text-gray-500 dark:bg-white/[0.05] dark:text-white/40",
            ].join(" ")}
          >
            {selected ? "Selected" : "Select package"}
          </span>
        </div>
      </div>
    </button>
  );
}