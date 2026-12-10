import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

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
    <ScrollView
      className="mb-14 flex-1 bg-gray-50 dark:bg-gray-900"
      contentContainerStyle={{ paddingBottom: 40 }}
      showsVerticalScrollIndicator={false}
    >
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

      <View className="mx-auto w-full max-w-6xl px-4 py-6">
        {/* Purchases and earnings */}
        <View className="mb-5 flex-row justify-end">
          <AppLink
            href="/main/premium/creator/purchases"
            className="rounded-xl border border-indigo-200 bg-white px-4 py-2.5 dark:border-indigo-800 dark:bg-gray-800"
          >
            <Text className="text-sm font-semibold text-indigo-700 dark:text-indigo-300">
              Purchases & Earnings
            </Text>
          </AppLink>
        </View>

        {/* Statistics */}
        <CreatorPremiumStats
          totalPremiums={premiums.length}
          publishedPremiums={publishedPremiums}
          totalSales={salesStats.totalSales}
          totalRevenue={salesStats.totalRevenue}
          totalTRBCRevenue={salesStats.totalTRBCRevenue}
          currency={salesStats.currency}
          loading={loading}
        />

        {/* Error */}
        {error ? (
          <View className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950">
            <Text className="text-sm leading-5 text-red-700 dark:text-red-300">
              {error}
            </Text>

            <Pressable
              onPress={loadPremiums}
              className="mt-3 self-start rounded-lg bg-red-600 px-4 py-2"
            >
              <Text className="text-sm font-semibold text-white">
                Try again
              </Text>
            </Pressable>
          </View>
        ) : null}

        {/* Premium content heading */}
        <View className="mt-8">
          <View className="mb-5">
            <Text className="text-xl font-bold text-gray-900 dark:text-white">
              Your premium content
            </Text>

            <Text className="mt-1 text-sm text-gray-600 dark:text-gray-400">
              Manage the products you have created.
            </Text>
          </View>

          {/* Loading */}
          {loading ? (
            <View className="gap-5">
              {[1, 2, 3].map((item) => (
                <View
                  key={item}
                  className="h-80 rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
                >
                  <View className="flex-1 animate-pulse rounded-2xl bg-gray-200 dark:bg-gray-800" />
                </View>
              ))}

              <ActivityIndicator
                size="small"
                color="#2563EB"
              />
            </View>
          ) : premiums.length === 0 ? (
            /* Empty state */
            <View className="items-center rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 dark:border-gray-700 dark:bg-gray-800">
              <Text className="text-center text-lg font-semibold text-gray-900 dark:text-white">
                You have no premium content yet
              </Text>

              <Text className="mt-2 max-w-md text-center text-sm leading-6 text-gray-600 dark:text-gray-400">
                Create your first premium product and start
                offering exclusive content to your audience.
              </Text>

              <AppLink
                href="/main/premium/creator/create"
                className="mt-5 rounded-xl bg-indigo-600 px-5 py-2.5"
              >
                <Text className="text-sm font-semibold text-white">
                  Create premium
                </Text>
              </AppLink>
            </View>
          ) : (
            /* Product list */
            <View className="gap-5">
              {premiums.map((premium) => (
                <CreatorPremiumCard
                  key={premium.id}
                  premium={premium}
                />
              ))}
            </View>
          )}

          {/* Create action */}
          {!loading && premiums.length > 0 ? (
            <AppLink
              href="/main/premium/creator/create"
              className="mt-6 items-center rounded-xl bg-indigo-600 px-4 py-3"
            >
              <Text className="text-sm font-semibold text-white">
                Create premium
              </Text>
            </AppLink>
          ) : null}
        </View>
      </View>
    </ScrollView>
  );
}