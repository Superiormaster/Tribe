"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import AppLink from "@/components/AppLink";
import { useNavigation } from "@/utils/useNavigation";

import CreatorPremiumCard from "@/components/premium/CreatorPremiumCard";
import CreatorPremiumStats from "@/components/premium/CreatorPremiumStats";
import PremiumHeader from "@/components/premium/PremiumHeader";

import { getMyPremiums, getCreatorPremiumPurchases } from "@/lib/premium/api";
import type { CreatorPremium } from "@/lib/premium/types";

export default function CreatorPremiumPage() {
  const [premiums, setPremiums] = useState<CreatorPremium[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { push, back } = useNavigation();
  const [salesStats, setSalesStats] = useState({
    totalSales: 0,
    totalRevenue: "0",
    totalTRBCRevenue: "0",
    currency: "NGN",
  });

  const loadPremiums = useCallback(async () => {
    try {
      setError(null);
  
      const [premiumData, purchaseData] =
        await Promise.all([
          getMyPremiums(),
          getCreatorPremiumPurchases(),
        ]);
  
      setPremiums(premiumData);
  
      setSalesStats({
        totalSales:
          purchaseData.stats?.total_sales ?? 0,
  
        totalRevenue:
          purchaseData.stats?.total_revenue ?? "0",
  
        totalTRBCRevenue:
          purchaseData.stats?.total_trbc_revenue ?? "0",
  
        currency:
          purchaseData.currency || "NGN",
      });
  
    } catch (err: unknown) {
      console.error(
        "Failed to load creator premium dashboard:",
        err
      );
  
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your premium content."
      );
  
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPremiums();
  }, [loadPremiums]);

  const publishedPremiums = useMemo(
    () =>
      premiums.filter(
        (premium) => premium.status === "published"
      ).length,
    [premiums]
  );

  return (
    <main className="mb-14 min-h-screen bg-gray-50 dark:bg-gray-900">
      <PremiumHeader
        title="My Premium"
        subtitle="Create and manage your premium content."
        showBack
        onBack={back}
        actionLabel="Create"
        onAction={() =>
          push("/main/premium/creator/create")
        }
      />

      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-5 flex justify-end">
          <AppLink
            href="/main/premium/creator/purchases"
            className="inline-flex items-center rounded-xl border border-indigo-200 bg-white px-4 py-2.5 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50 dark:border-indigo-800 dark:bg-gray-800 dark:text-indigo-300 dark:hover:bg-gray-700"
          >
            Purchases & Earnings
          </AppLink>
        </div>

        <CreatorPremiumStats
          totalPremiums={premiums.length}
          publishedPremiums={publishedPremiums}
          totalSales={salesStats.totalSales}
          totalRevenue={salesStats.totalRevenue}
          totalTRBCRevenue={salesStats.totalTRBCRevenue}
          currency={salesStats.currency}
          loading={loading}
        />

        {error && (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950">
            <p className="text-sm leading-5 text-red-700 dark:text-red-300">
              {error}
            </p>

            <button
              type="button"
              onClick={loadPremiums}
              className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
            >
              Try again
            </button>
          </div>
        )}

        <div className="mt-8">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                Your premium content
              </h2>

              <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                Manage the products you have created.
              </p>
            </div>

            <AppLink
              href="/main/premium/creator/create"
              className="hidden shrink-0 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 sm:inline-flex"
            >
              Create premium
            </AppLink>
          </div>

          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-80 animate-pulse rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
                />
              ))}
            </div>
          ) : premiums.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center dark:border-gray-700 dark:bg-gray-800">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                You have no premium content yet
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-600 dark:text-gray-400">
                Create your first premium product and start
                offering exclusive content to your audience.
              </p>

              <AppLink
                href="/main/premium/creator/create"
                className="mt-5 inline-flex rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Create premium
              </AppLink>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {premiums.map((premium) => (
                <CreatorPremiumCard
                  key={premium.id}
                  premium={premium}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}