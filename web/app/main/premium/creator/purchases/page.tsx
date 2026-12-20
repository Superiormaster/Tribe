"use client";

import { useEffect, useMemo, useState } from "react";
import { useNavigation } from "@/utils/useNavigation";

import {
BarChart3,
Coins,
ShoppingBag,
Wallet,
} from "lucide-react";

import PremiumHeader from "@/components/premium/PremiumHeader";
import CreatorPremiumStats from "@/components/premium/CreatorPremiumStats";

import {
getCreatorPremiumPurchases,
getMyPremiums,
} from "@/lib/premium/api";

import type { CreatorPremium } from "@/lib/premium/types";

interface CreatorPurchase {
id: number;

buyer?: {
id: number;
username?: string | null;
display_name?: string | null;
} | null;

premium?: {
id: number;
title?: string | null;
} | null;

amount: string;
currency: string;
trbc_amount?: string | null;

status: "pending" | "paid" | "failed" | "refunded";

purchased_at?: string | null;
}

interface CreatorPurchasesResponse {
currency: string;

stats: {
total_sales: number;
total_revenue: string;
total_trbc_revenue: string;
};

purchases: CreatorPurchase[];
}

interface CreatorSalesStats {
totalSales: number;
totalRevenue: string;
totalTRBCRevenue: string;
}

export default function CreatorPurchasesPage() {
const { push } = useNavigation();

const [purchases, setPurchases] = useState<CreatorPurchase[]>([]);
const [premiums, setPremiums] = useState<CreatorPremium[]>([]);

const [currency, setCurrency] = useState("NGN");

const [salesStats, setSalesStats] = useState<CreatorSalesStats>({
totalSales: 0,
totalRevenue: "0",
totalTRBCRevenue: "0",
});

const [loading, setLoading] = useState(true);
const [error, setError] = useState<string | null>(null);

useEffect(() => {
let cancelled = false;

async function loadPurchases() {
  try {
    setLoading(true);
    setError(null);

    const [premiumData, purchaseData] = await Promise.all([
      getMyPremiums(),
      getCreatorPremiumPurchases(),
    ]);

    if (!cancelled) {
      setPremiums(
        Array.isArray(premiumData) ? premiumData : []
      );

      setCurrency(purchaseData.currency || "NGN");

      setPurchases(
        Array.isArray(purchaseData.purchases)
          ? purchaseData.purchases.map((purchase) => ({
              ...purchase,
      
              buyer:
                typeof purchase.buyer === "number"
                  ? {
                      id: purchase.buyer,
                    }
                  : purchase.buyer,
      
              premium:
                typeof purchase.premium === "number"
                  ? {
                      id: purchase.premium,
                    }
                  : purchase.premium,
            }))
          : []
      );

      setSalesStats({
        totalSales: Number(
          purchaseData.stats?.total_sales ?? 0
        ),

        totalRevenue:
          purchaseData.stats?.total_revenue ?? "0",

        totalTRBCRevenue:
          purchaseData.stats?.total_trbc_revenue ?? "0",
      });
    }
  } catch (err: unknown) {
    console.error(
      "Failed to load creator purchases:",
      err
    );

    if (!cancelled) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your premium purchases."
      );
    }
  } finally {
    if (!cancelled) {
      setLoading(false);
    }
  }
}

loadPurchases();

return () => {
  cancelled = true;
};

}, []);

const publishedPremiums = useMemo(
() =>
premiums.filter(
(premium) => premium.status === "published"
).length,
[premiums]
);

const formattedRevenue = Number(
salesStats.totalRevenue || 0
).toLocaleString(undefined, {
minimumFractionDigits: 2,
maximumFractionDigits: 2,
});

const formattedTRBCRevenue = Number(
salesStats.totalTRBCRevenue || 0
).toLocaleString(undefined, {
maximumFractionDigits: 8,
});

return (
<main className="mb-12 min-h-screen bg-white dark:bg-gray-900">
<div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
<PremiumHeader
title="Purchases"
subtitle="View purchases and earnings from your premium content."
showBack
onBack={() => push("/main/premium/creator")}
/>

    <div className="mt-6">
      {/* Summary */}
      <CreatorPremiumStats
        totalPremiums={premiums.length}
        publishedPremiums={publishedPremiums}
        totalSales={salesStats.totalSales}
        totalRevenue={salesStats.totalRevenue}
        totalTRBCRevenue={salesStats.totalTRBCRevenue}
        currency={currency}
      />

      {/* Error */}
      {error && (
        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950">
          <p className="text-sm leading-6 text-red-700 dark:text-red-300">
            {error}
          </p>
        </div>
      )}

      {/* Earnings */}
      <section className="mt-8">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
          Earnings
        </h2>

        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {/* Fiat revenue */}
          <div className="rounded-2xl bg-gray-100 p-5 dark:bg-gray-800">
            <Wallet className="h-6 w-6 text-gray-500" />

            <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">
              Total revenue
            </p>

            {loading ? (
              <div className="mt-3 h-8 w-32 animate-pulse rounded bg-gray-200 dark:bg-gray-700" />
            ) : (
              <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
                {currency} {formattedRevenue}
              </p>
            )}
          </div>

          {/* TRBC earnings */}
          <div className="rounded-2xl bg-gray-100 p-5 dark:bg-gray-800">
            <Coins className="h-6 w-6 text-gray-500" />

            <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">
              Total TRBC earned
            </p>

            {loading ? (
              <div className="mt-3 h-8 w-32 animate-pulse rounded bg-gray-200 dark:bg-gray-700" />
            ) : (
              <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
                {formattedTRBCRevenue} TRBC
              </p>
            )}
          </div>

          {/* Paid sales */}
          <div className="rounded-2xl bg-gray-100 p-5 dark:bg-gray-800">
            <ShoppingBag className="h-6 w-6 text-gray-500" />

            <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">
              Paid sales
            </p>

            {loading ? (
              <div className="mt-3 h-8 w-20 animate-pulse rounded bg-gray-200 dark:bg-gray-700" />
            ) : (
              <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
                {salesStats.totalSales.toLocaleString()}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Purchase history */}
      <section className="mt-8">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-gray-500" />

          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            Purchase history
          </h2>
        </div>

        {loading ? (
          <div className="mt-4 space-y-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-28 animate-pulse rounded-2xl bg-gray-100 dark:bg-gray-800"
              />
            ))}
          </div>
        ) : error ? (
          <div className="mt-4 rounded-2xl bg-gray-100 px-6 py-10 dark:bg-gray-800">
            <p className="text-center text-sm text-gray-600 dark:text-gray-400">
              Unable to retrieve purchase history.
            </p>
          </div>
        ) : purchases.length === 0 ? (
          <div className="mt-4 flex flex-col items-center rounded-2xl bg-gray-100 px-6 py-12 text-center dark:bg-gray-800">
            <Coins className="h-8 w-8 text-gray-400" />

            <h3 className="mt-4 text-base font-semibold text-gray-900 dark:text-white">
              No purchases yet
            </h3>

            <p className="mt-2 max-w-md text-sm leading-6 text-gray-600 dark:text-gray-400">
              Purchases from your premium products will appear here once someone purchases your content.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {purchases.map((purchase) => (
              <div
                key={purchase.id}
                className="rounded-2xl bg-gray-100 p-5 dark:bg-gray-800"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-gray-900 dark:text-white">
                      {purchase.premium?.title ||
                        "Premium purchase"}
                    </h3>

                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                      {purchase.buyer?.display_name ||
                        purchase.buyer?.username ||
                        "Buyer"}
                    </p>
                  </div>

                  <span className="shrink-0 text-sm font-semibold text-gray-900 dark:text-white">
                    {purchase.currency}{" "}
                    {Number(
                      purchase.amount || 0
                    ).toLocaleString()}
                  </span>
                </div>

                {purchase.trbc_amount ? (
                  <p className="mt-2 text-xs font-medium text-indigo-600 dark:text-indigo-400">
                    {Number(
                      purchase.trbc_amount
                    ).toLocaleString(undefined, {
                      maximumFractionDigits: 8,
                    })}{" "}
                    TRBC
                  </p>
                ) : null}

                <div className="mt-4 flex items-center justify-between">
                  <span
                    className={`text-xs font-medium capitalize ${
                      purchase.status === "paid"
                        ? "text-green-600 dark:text-green-400"
                        : purchase.status === "failed"
                          ? "text-red-600 dark:text-red-400"
                          : "text-yellow-600 dark:text-yellow-400"
                    }`}
                  >
                    {purchase.status}
                  </span>

                  {purchase.purchased_at && (
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {new Date(
                        purchase.purchased_at
                      ).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  </div>
</main>

);
}