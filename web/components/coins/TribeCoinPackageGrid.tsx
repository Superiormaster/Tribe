"use client";

import { Coins } from "lucide-react";

import TribeCoinPackageCard from "@/components/coins/TribeCoinPackageCard";

import type { TribeCoinPurchasePackage } from "@/utils/monetization/types/monetization";

interface TribeCoinPackageGridProps {
  packages: TribeCoinPurchasePackage[];
  selectedPackage: TribeCoinPurchasePackage | null;
  loading?: boolean;
  onSelect: (coinPackage: TribeCoinPurchasePackage) => void;
}

function PackageSkeleton() {
  return (
    <div className="animate-pulse rounded-2xl border border-gray-200 bg-white p-4 dark:border-white/[0.07] dark:bg-[#111111] sm:p-5">
      <div className="h-11 w-11 rounded-xl bg-gray-200 dark:bg-white/[0.07]" />

      <div className="mt-4 h-6 w-24 rounded-lg bg-gray-200 dark:bg-white/[0.07]" />

      <div className="mt-2 h-3 w-12 rounded bg-gray-200 dark:bg-white/[0.07]" />

      <div className="mt-5 h-4 w-28 rounded bg-gray-200 dark:bg-white/[0.07]" />

      <div className="mt-4 h-6 w-24 rounded-full bg-gray-200 dark:bg-white/[0.07]" />
    </div>
  );
}

export default function TribeCoinPackageGrid({
  packages,
  selectedPackage,
  loading = false,
  onSelect,
}: TribeCoinPackageGridProps) {
  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-white/[0.07] dark:bg-[#111111] sm:p-5">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500 dark:bg-indigo-400/10 dark:text-indigo-400">
          <Coins size={19} />
        </div>

        <div>
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
            Choose a package
          </h2>

          <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/40">
            Select the amount of TRBC you want to purchase.
          </p>
        </div>
      </div>

      <div className="mt-5">
        {loading ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <PackageSkeleton />
            <PackageSkeleton />
            <PackageSkeleton />
            <PackageSkeleton />
            <PackageSkeleton />
          </div>
        ) : packages.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 px-5 py-8 text-center dark:border-white/[0.1] dark:bg-white/[0.025]">
            <Coins
              size={24}
              className="mx-auto text-gray-400 dark:text-white/25"
            />

            <p className="mt-3 text-sm font-medium text-gray-700 dark:text-white/70">
              No packages available
            </p>

            <p className="mt-1 text-xs text-gray-500 dark:text-white/35">
              Tribe Coin packages are currently unavailable.
              Please try again later.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {packages.map((coinPackage) => (
              <TribeCoinPackageCard
                key={coinPackage.id}
                package={coinPackage}
                selected={
                  selectedPackage?.id === coinPackage.id
                }
                onSelect={() => onSelect(coinPackage)}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}