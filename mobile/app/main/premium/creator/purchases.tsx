import React, { useMemo, useState } from "react";
import {
  RefreshControl,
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

export default function CreatorPurchasesScreen() {
  const navigation = useNavigation();

  const [purchases] = useState<CreatorPurchase[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const isDark = false;

  /*
   * Creator purchase/earnings endpoint does not exist yet.
   *
   * Do not request or invent an endpoint here until the backend
   * exposes creator purchase data.
   */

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

  const currency = purchases[0]?.currency || "NGN";

  async function handleRefresh() {
    /*
     * This will be connected once the creator purchases endpoint
     * is available.
     */
    setRefreshing(true);

    setTimeout(() => {
      setRefreshing(false);
    }, 400);
  }

  return (
    <View
      className={
        isDark
          ? "flex-1 bg-gray-950"
          : "flex-1 bg-white"
      }
    >
      <PremiumHeader
        title="Purchases"
        subtitle="View purchases and earnings from your premium content."
        showBack
        onBack={() =>
          navigation.navigate("/premium/creator")
        }
      />

      <ScrollView
        className={
          isDark
            ? "flex-1 bg-gray-950"
            : "flex-1 bg-white"
        }
        contentContainerStyle={{
          padding: 16,
          paddingBottom: 40,
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
          />
        }
      >
        {/* Summary */}
        <CreatorPremiumStats
          totalPremiums={0}
          publishedPremiums={0}
          totalSales={totalSales}
          totalRevenue={totalRevenue}
          currency={currency}
        />

        {/* Earnings overview */}
        <View className="mt-7">
          <Text
            className={
              isDark
                ? "text-lg font-semibold text-white"
                : "text-lg font-semibold text-gray-900"
            }
          >
            Earnings
          </Text>

          <View className="mt-3 flex-row gap-3">
            <View
              className={
                isDark
                  ? "flex-1 rounded-2xl bg-gray-900 p-4"
                  : "flex-1 rounded-2xl bg-gray-100 p-4"
              }
            >
              <Wallet
                size={22}
                color={isDark ? "#9ca3af" : "#6b7280"}
              />

              <Text
                className={
                  isDark
                    ? "mt-3 text-xs text-gray-400"
                    : "mt-3 text-xs text-gray-500"
                }
              >
                Revenue
              </Text>

              <Text
                className={
                  isDark
                    ? "mt-1 text-xl font-bold text-white"
                    : "mt-1 text-xl font-bold text-gray-900"
                }
              >
                {currency} {totalRevenue}
              </Text>
            </View>

            <View
              className={
                isDark
                  ? "flex-1 rounded-2xl bg-gray-900 p-4"
                  : "flex-1 rounded-2xl bg-gray-100 p-4"
              }
            >
              <ShoppingBag
                size={22}
                color={isDark ? "#9ca3af" : "#6b7280"}
              />

              <Text
                className={
                  isDark
                    ? "mt-3 text-xs text-gray-400"
                    : "mt-3 text-xs text-gray-500"
                }
              >
                Paid sales
              </Text>

              <Text
                className={
                  isDark
                    ? "mt-1 text-xl font-bold text-white"
                    : "mt-1 text-xl font-bold text-gray-900"
                }
              >
                {totalSales}
              </Text>
            </View>
          </View>
        </View>

        {/* Purchase history */}
        <View className="mt-8">
          <View className="flex-row items-center">
            <BarChart3
              size={20}
              color={isDark ? "#9ca3af" : "#6b7280"}
            />

            <Text
              className={
                isDark
                  ? "ml-2 text-lg font-semibold text-white"
                  : "ml-2 text-lg font-semibold text-gray-900"
              }
            >
              Purchase history
            </Text>
          </View>

          {purchases.length === 0 ? (
            <View
              className={
                isDark
                  ? "mt-4 items-center rounded-2xl bg-gray-900 px-6 py-10"
                  : "mt-4 items-center rounded-2xl bg-gray-100 px-6 py-10"
              }
            >
              <Coins
                size={32}
                color={isDark ? "#6b7280" : "#9ca3af"}
              />

              <Text
                className={
                  isDark
                    ? "mt-4 text-center text-base font-semibold text-white"
                    : "mt-4 text-center text-base font-semibold text-gray-900"
                }
              >
                No purchases yet
              </Text>

              <Text
                className={
                  isDark
                    ? "mt-2 text-center text-sm leading-5 text-gray-400"
                    : "mt-2 text-center text-sm leading-5 text-gray-600"
                }
              >
                Purchases from your premium products will appear here once
                creator sales tracking is connected.
              </Text>
            </View>
          ) : (
            <View className="mt-4 gap-3">
              {purchases.map((purchase) => (
                <View
                  key={purchase.id}
                  className={
                    isDark
                      ? "rounded-2xl bg-gray-900 p-4"
                      : "rounded-2xl bg-gray-100 p-4"
                  }
                >
                  <Text
                    className={
                      isDark
                        ? "font-semibold text-white"
                        : "font-semibold text-gray-900"
                    }
                  >
                    {purchase.premium?.title ||
                      "Premium purchase"}
                  </Text>

                  <Text
                    className={
                      isDark
                        ? "mt-1 text-sm text-gray-400"
                        : "mt-1 text-sm text-gray-600"
                    }
                  >
                    {purchase.buyer?.display_name ||
                      purchase.buyer?.username ||
                      "Buyer"}
                  </Text>

                  <View className="mt-3 flex-row items-center justify-between">
                    <Text
                      className={
                        isDark
                          ? "font-semibold text-white"
                          : "font-semibold text-gray-900"
                      }
                    >
                      {purchase.currency} {purchase.amount}
                    </Text>

                    <Text className="text-xs capitalize text-gray-500">
                      {purchase.status}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}