import { useEffect, useState, useMemo } from "react";

import {
ActivityIndicator,
ScrollView,
Text,
View,
} from "react-native";

import {
BarChart3,
Coins,
ShoppingBag,
Wallet,
} from "lucide-react-native";

import { useNavigation } from "@/utils/useNavigation";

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

const [purchases, setPurchases] =
useState<CreatorPurchase[]>([]);
const [premiums, setPremiums] = useState<CreatorPremium[]>([]);

const [currency, setCurrency] = useState("NGN");

const [salesStats, setSalesStats] =
useState<CreatorSalesStats>({
totalSales: 0,
totalRevenue: "0",
totalTRBCRevenue: "0",
});

const [loading, setLoading] = useState(true);

const [error, setError] =
useState<string | null>(null);

useEffect(() => {
let cancelled = false;

async function loadPurchases() {
  try {
    setLoading(true);
    setError(null);

    const [premiumData, data] =
      await Promise.all([
        getMyPremiums(),
        getCreatorPremiumPurchases(),
      ]);

    if (!cancelled) {
      setPremiums(premiumData);
      setCurrency(data.currency || "NGN");

      setPurchases(
        Array.isArray(data.purchases)
          ? data.purchases.map((purchase) => ({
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
        totalSales:
          Number(data.stats?.total_sales ?? 0),

        totalRevenue:
          data.stats?.total_revenue ?? "0",

        totalTRBCRevenue:
          data.stats?.total_trbc_revenue ?? "0",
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

const publishedPremiums = useMemo(
    () =>
      premiums.filter(
        (premium) => premium.status === "published"
      ).length,
    [premiums]
  );

return (
<ScrollView
className="mb-12 flex-1 bg-white dark:bg-gray-900"
contentContainerStyle={{ paddingBottom: 40 }}
showsVerticalScrollIndicator={false}
>
<View className="mx-auto w-full max-w-5xl px-4 py-6">
<PremiumHeader
title="Purchases"
subtitle="View purchases and earnings from your premium content."
showBack
onBack={() =>
push("/main/premium/creator")
}
/>

    <View className="mt-6">
      {/* Summary */}
      <CreatorPremiumStats
        totalPremiums={premiums.length}
        publishedPremiums={publishedPremiums}
        totalSales={salesStats.totalSales}
        totalRevenue={salesStats.totalRevenue}
        totalTRBCRevenue={salesStats.totalTRBCRevenue}
        currency={currency}
        loading={loading}
      />

      {/* Error */}
      {error ? (
        <View className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950">
          <Text className="text-sm leading-6 text-red-700 dark:text-red-300">
            {error}
          </Text>
        </View>
      ) : null}

      {/* Earnings */}
      <View className="mt-8">
        <Text className="text-lg font-semibold text-gray-900 dark:text-white">
          Earnings
        </Text>

        <View className="mt-3 gap-4">
          {/* Fiat revenue */}
          <View className="rounded-2xl bg-gray-100 p-5 dark:bg-gray-800">
            <Wallet size={24} color="#6B7280" />

            <Text className="mt-4 text-xs text-gray-500 dark:text-gray-400">
              Total revenue
            </Text>

            {loading ? (
              <ActivityIndicator
                className="mt-3 self-start"
                color="#2563EB"
              />
            ) : (
              <Text className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
                {currency} {formattedRevenue}
              </Text>
            )}
          </View>

          {/* TRBC earnings */}
          <View className="rounded-2xl bg-gray-100 p-5 dark:bg-gray-800">
            <Coins size={24} color="#6B7280" />

            <Text className="mt-4 text-xs text-gray-500 dark:text-gray-400">
              Total TRBC earned
            </Text>

            {loading ? (
              <ActivityIndicator
                className="mt-3 self-start"
                color="#2563EB"
              />
            ) : (
              <Text className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
                {formattedTRBCRevenue} TRBC
              </Text>
            )}
          </View>

          {/* Paid sales */}
          <View className="rounded-2xl bg-gray-100 p-5 dark:bg-gray-800">
            <ShoppingBag size={24} color="#6B7280" />

            <Text className="mt-4 text-xs text-gray-500 dark:text-gray-400">
              Paid sales
            </Text>

            {loading ? (
              <ActivityIndicator
                className="mt-3 self-start"
                color="#2563EB"
              />
            ) : (
              <Text className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
                {salesStats.totalSales.toLocaleString()}
              </Text>
            )}
          </View>
        </View>
      </View>

      {/* Purchase history */}
      <View className="mt-8">
        <View className="flex-row items-center gap-2">
          <BarChart3 size={20} color="#6B7280" />

          <Text className="text-lg font-semibold text-gray-900 dark:text-white">
            Purchase history
          </Text>
        </View>

        {loading ? (
          <View className="items-center py-10">
            <ActivityIndicator
              size="large"
              color="#2563EB"
            />

            <Text className="mt-3 text-sm text-gray-500 dark:text-gray-400">
              Loading purchases...
            </Text>
          </View>
        ) : error ? (
          <View className="mt-4 rounded-2xl bg-gray-100 px-6 py-10 dark:bg-gray-800">
            <Text className="text-center text-sm text-gray-600 dark:text-gray-400">
              Unable to retrieve purchase history.
            </Text>
          </View>
        ) : purchases.length === 0 ? (
          <View className="mt-4 items-center rounded-2xl bg-gray-100 px-6 py-12 dark:bg-gray-800">
            <Coins size={32} color="#9CA3AF" />

            <Text className="mt-4 text-base font-semibold text-gray-900 dark:text-white">
              No purchases yet
            </Text>

            <Text className="mt-2 max-w-md text-center text-sm leading-6 text-gray-600 dark:text-gray-400">
              Purchases from your premium products will appear here once someone purchases your content.
            </Text>
          </View>
        ) : (
          <View className="mt-4 gap-3">
            {purchases.map((purchase) => (
              <View
                key={purchase.id}
                className="rounded-2xl bg-gray-100 p-5 dark:bg-gray-800"
              >
                <View className="flex-row items-start justify-between gap-4">
                  <View className="min-w-0 flex-1">
                    <Text className="font-semibold text-gray-900 dark:text-white">
                      {purchase.premium?.title ||
                        "Premium purchase"}
                    </Text>

                    <Text className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                      {purchase.buyer?.display_name ||
                        purchase.buyer?.username ||
                        "Buyer"}
                    </Text>
                  </View>

                  <Text className="shrink-0 text-sm font-semibold text-gray-900 dark:text-white">
                    {purchase.currency} {Number(
                      purchase.amount || 0
                    ).toLocaleString()}
                  </Text>
                </View>

                {purchase.trbc_amount ? (
                  <Text className="mt-2 text-xs font-medium text-indigo-600 dark:text-indigo-400">
                    {Number(
                      purchase.trbc_amount
                    ).toLocaleString(undefined, {
                      maximumFractionDigits: 8,
                    })} TRBC
                  </Text>
                ) : null}

                <View className="mt-4 flex-row items-center justify-between">
                  <Text
                    className={`text-xs font-medium capitalize ${
                      purchase.status === "paid"
                        ? "text-green-600 dark:text-green-400"
                        : purchase.status === "failed"
                          ? "text-red-600 dark:text-red-400"
                          : "text-yellow-600 dark:text-yellow-400"
                    }`}
                  >
                    {purchase.status}
                  </Text>

                  {purchase.purchased_at ? (
                    <Text className="text-xs text-gray-500 dark:text-gray-400">
                      {new Date(
                        purchase.purchased_at
                      ).toLocaleDateString()}
                    </Text>
                  ) : null}
                </View>
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  </View>
</ScrollView>

);
}