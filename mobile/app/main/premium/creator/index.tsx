import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  Text,
  View,
} from "react-native";

import CreatorPremiumCard from "@/components/premium/CreatorPremiumCard";
import CreatorPremiumStats from "@/components/premium/CreatorPremiumStats";
import PremiumHeader from "@/components/premium/PremiumHeader";
import { getMyPremiums } from "@/lib/premium/api";
import type { CreatorPremium } from "@/lib/premium/types";
import { useNavigation } from "@/utils/useNavigation";

export default function CreatorPremiumIndexScreen() {
  const navigation = useNavigation();

  const [premiums, setPremiums] = useState<CreatorPremium[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadPremiums = useCallback(async () => {
    try {
      setError(null);

      const data = await getMyPremiums();
      setPremiums(data);
    } catch (err) {
      console.error("Failed to load creator premium content:", err);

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

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);

    try {
      await loadPremiums();
    } finally {
      setRefreshing(false);
    }
  }, [loadPremiums]);

  const handleCreate = useCallback(() => {
    navigation.navigate("/premium/creator/create");
  }, [navigation]);

  const handleManage = useCallback(
    (premium: CreatorPremium) => {
      navigation.navigate(`/premium/creator/${premium.id}`);
    },
    [navigation]
  );

  const handleEdit = useCallback(
    (premium: CreatorPremium) => {
      navigation.navigate(`/premium/creator/${premium.id}/edit`);
    },
    [navigation]
  );

  const handlePublish = useCallback(
    (premium: CreatorPremium) => {
      navigation.navigate(`/premium/creator/${premium.id}`);
    },
    [navigation]
  );

  const publishedPremiums = useMemo(
    () =>
      premiums.filter(
        (premium) => premium.status === "published"
      ).length,
    [premiums]
  );

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <PremiumHeader
        title="My Premium"
        subtitle="Create and manage your premium content."
        showBack
        onBack={() => navigation.goBack()}
        actionLabel="Create"
        onAction={handleCreate}
      />

      {loading ? (
        <View className="flex-1 items-center justify-center px-6">
          <ActivityIndicator size="large" color="#4f46e5" />

          <Text className="mt-3 text-sm text-gray-600 dark:text-gray-400">
            Loading your premium content...
          </Text>
        </View>
      ) : (
        <FlatList
          data={premiums}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{
            padding: 16,
            paddingBottom: 32,
          }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor="#4f46e5"
            />
          }
          ListHeaderComponent={
            <View className="mb-5">
              <CreatorPremiumStats
                totalPremiums={premiums.length}
                publishedPremiums={publishedPremiums}
                totalSales={0}
                totalRevenue="0"
                currency={
                  premiums[0]?.currency || "NGN"
                }
              />

              {error ? (
                <View className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950">
                  <Text className="text-sm leading-5 text-red-700 dark:text-red-300">
                    {error}
                  </Text>
                </View>
              ) : null}

              <View className="mt-6">
                <Text className="text-lg font-bold text-gray-900 dark:text-white">
                  Your premium content
                </Text>

                <Text className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                  Manage the products you have created.
                </Text>
              </View>
            </View>
          }
          renderItem={({ item }) => (
            <View className="mb-4">
              <CreatorPremiumCard
                premium={item}
                onManage={() => handleManage(item)}
                onEdit={() => handleEdit(item)}
                onPublish={() => handlePublish(item)}
              />
            </View>
          )}
          ListEmptyComponent={
            <View className="items-center px-6 py-16">
              <Text className="text-center text-lg font-semibold text-gray-900 dark:text-white">
                You have no premium content yet
              </Text>

              <Text className="mt-2 text-center text-sm leading-6 text-gray-600 dark:text-gray-400">
                Create your first premium product and start
                offering exclusive content to your audience.
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}