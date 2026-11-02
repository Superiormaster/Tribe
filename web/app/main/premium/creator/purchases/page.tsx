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
import { getCreatorPremiumPurchases } from "@/lib/premium/api";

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
  status: "pending" | "paid" | "failed" | "refunded";
  purchased_at?: string | null;
}

interface CreatorPurchasesResponse {
  currency: string;
  purchases: CreatorPurchase[];
}

export default function CreatorPurchasesPage() {
  const { push } = useNavigation();

  const [purchases, setPurchases] = useState<CreatorPurchase[]>([]);
  const [currency, setCurrency] = useState("NGN");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadPurchases() {
      try {
        setLoading(true);
        setError(null);

        const data =
          (await getCreatorPremiumPurchases()) as CreatorPurchasesResponse;

        if (!cancelled) {
          setCurrency(data.currency || "NGN");
          setPurchases(
            Array.isArray(data.purchases)
              ? data.purchases
              : []
          );
        }
      } catch (err: any) {
        console.error(
          "Failed to load creator purchases:",
          err
        );

        if (!cancelled) {
          setError(
            err?.message ||
              "Unable to load your premium purchases."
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

  const totalSales = useMemo(() => {
    return purchases.filter(
      (purchase) => purchase.status === "paid"
    ).length;
  }, [purchases]);

  const totalRevenue = useMemo(() => {
    return purchases
      .filter((purchase) => purchase.status === "paid")
      .reduce((total, purchase) => {
        return total + Number(purchase.amount || 0);
      }, 0)
      .toFixed(2);
  }, [purchases]);

  return (
    <main className="min-h-screen mb-12 bg-white dark:bg-gray-900">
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
            totalPremiums={0}
            publishedPremiums={0}
            totalSales={totalSales}
            totalRevenue={totalRevenue}
            currency={currency}
          />

          {/* Earnings */}
          <section className="mt-8">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Earnings
            </h2>

            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-gray-100 p-5 dark:bg-gray-800">
                <Wallet className="h-6 w-6 text-gray-500" />

                <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">
                  Revenue
                </p>

                <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
                  {currency} {totalRevenue}
                </p>
              </div>

              <div className="rounded-2xl bg-gray-100 p-5 dark:bg-gray-800">
                <ShoppingBag className="h-6 w-6 text-gray-500" />

                <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">
                  Paid sales
                </p>

                <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
                  {totalSales}
                </p>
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

            {purchases.length === 0 ? (
              <div className="mt-4 flex flex-col items-center rounded-2xl bg-gray-100 px-6 py-12 text-center dark:bg-gray-800">
                <Coins className="h-8 w-8 text-gray-400" />

                <h3 className="mt-4 text-base font-semibold text-gray-900 dark:text-white">
                  No purchases yet
                </h3>

                <p className="mt-2 max-w-md text-sm leading-6 text-gray-600 dark:text-gray-400">
                  Purchases from your premium products will appear here once
                  creator sales tracking is connected.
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
                      <div>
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

                      <span className="text-sm font-semibold text-gray-900 dark:text-white">
                        {purchase.currency} {purchase.amount}
                      </span>
                    </div>

                    <div className="mt-4 flex items-center justify-between">
                      <span className="text-xs capitalize text-gray-500">
                        {purchase.status}
                      </span>

                      {purchase.purchased_at && (
                        <span className="text-xs text-gray-500">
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