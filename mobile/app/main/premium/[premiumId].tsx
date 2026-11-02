import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  Text,
  View,
} from "react-native";

import PremiumAccessButton from "@/components/premium/PremiumAccessButton";
import PremiumHeader from "@/components/premium/PremiumHeader";
import PremiumLockedContent from "@/components/premium/PremiumLockedContent";
import PremiumPrice from "@/components/premium/PremiumPrice";
import { getPremium, getPremiumAccess } from "@/lib/premium/api";
import type {
  CreatorPremium,
  PremiumAccess,
} from "@/lib/premium/types";
import { usePremiumStore } from "@/stores/premiumStore";
import { useNavigation } from "@/utils/useNavigation";

interface PremiumDetailsScreenProps {
  premiumId?: string | number;
}

const premiumTypeLabels: Record<string, string> = {
  single: "Single",
  collection: "Collection",
  course: "Course",
  program: "Program",
};

function getTypeLabel(type: string) {
  return premiumTypeLabels[type] ?? type;
}

export default function PremiumDetailsScreen({
  premiumId,
}: PremiumDetailsScreenProps) {
  const navigation = useNavigation();

  const selectedPremium = usePremiumStore(
    (state) => state.selectedPremium
  );
  const setSelectedPremium = usePremiumStore(
    (state) => state.setSelectedPremium
  );
  const access = usePremiumStore((state) =>
    premiumId ? state.access[Number(premiumId)] : undefined
  );
  const setAccess = usePremiumStore((state) => state.setAccess);

  const [premium, setPremium] = useState<CreatorPremium | null>(
    selectedPremium?.id === Number(premiumId)
      ? selectedPremium
      : null
  );
  const [loading, setLoading] = useState(true);
  const [accessLoading, setAccessLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const numericPremiumId = Number(premiumId);

  const loadPremium = useCallback(async () => {
    if (!Number.isFinite(numericPremiumId) || numericPremiumId <= 0) {
      setError("Invalid premium content.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const data = await getPremium(numericPremiumId);

      setPremium(data);
      setSelectedPremium(data);
    } catch (err) {
      console.error("Failed to load premium:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load premium content."
      );
    } finally {
      setLoading(false);
    }
  }, [numericPremiumId, setSelectedPremium]);

  const loadAccess = useCallback(async () => {
    if (!Number.isFinite(numericPremiumId) || numericPremiumId <= 0) {
      setAccessLoading(false);
      return;
    }

    try {
      setAccessLoading(true);

      const result = await getPremiumAccess(numericPremiumId);

      setAccess(numericPremiumId, result);
    } catch (err) {
      console.error("Failed to check premium access:", err);
    } finally {
      setAccessLoading(false);
    }
  }, [numericPremiumId, setAccess]);

  useEffect(() => {
    loadPremium();
    loadAccess();
  }, [loadPremium, loadAccess]);

  const hasAccess = access?.has_access === true;

  const handleBack = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  const handleOpenContent = useCallback(() => {
    navigation.navigate(`/premium/creator/${numericPremiumId}/content`);
  }, [navigation, numericPremiumId]);

  const handlePurchase = useCallback(() => {
    navigation.navigate(`/premium/purchase/${numericPremiumId}`);
  }, [navigation, numericPremiumId]);

  if (loading && !premium) {
    return (
      <View className="flex-1 bg-gray-50 dark:bg-gray-950">
        <PremiumHeader
          title="Premium"
          showBack
          onBack={handleBack}
        />

        <View className="flex-1 items-center justify-center px-6">
          <ActivityIndicator size="large" color="#4f46e5" />

          <Text className="mt-3 text-sm text-gray-600 dark:text-gray-400">
            Loading premium content...
          </Text>
        </View>
      </View>
    );
  }

  if (error && !premium) {
    return (
      <View className="flex-1 bg-gray-50 dark:bg-gray-950">
        <PremiumHeader
          title="Premium"
          showBack
          onBack={handleBack}
        />

        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-center text-lg font-semibold text-gray-900 dark:text-white">
            Premium content unavailable
          </Text>

          <Text className="mt-2 text-center text-sm leading-6 text-gray-600 dark:text-gray-400">
            {error}
          </Text>
        </View>
      </View>
    );
  }

  if (!premium) {
    return null;
  }

  const creatorName =
    premium.creator.display_name ||
    premium.creator.username ||
    "Creator";

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <PremiumHeader
        title="Premium"
        showBack
        onBack={handleBack}
      />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingBottom: 32,
        }}
      >
        {premium.cover_image ? (
          <Image
            source={{ uri: premium.cover_image }}
            accessibilityLabel={premium.title}
            className="h-56 w-full bg-gray-200 dark:bg-gray-800"
            resizeMode="cover"
          />
        ) : (
          <View className="h-56 w-full items-center justify-center bg-gray-200 dark:bg-gray-800">
            <Text className="text-sm font-medium text-gray-500 dark:text-gray-400">
              Premium content
            </Text>
          </View>
        )}

        <View className="px-4 py-5">
          <View className="flex-row items-start justify-between gap-4">
            <View className="flex-1">
              <View className="self-start rounded-full bg-indigo-100 px-3 py-1 dark:bg-indigo-950">
                <Text className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                  {getTypeLabel(premium.premium_type)}
                </Text>
              </View>

              <Text className="mt-3 text-2xl font-bold text-gray-900 dark:text-white">
                {premium.title}
              </Text>
            </View>

            <PremiumPrice
              price={premium.price}
              currency={premium.currency}
              className="text-lg"
            />
          </View>

          <View className="mt-5 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
            <Text className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
              Creator
            </Text>

            <Text className="mt-1 text-base font-semibold text-gray-900 dark:text-white">
              {creatorName}
            </Text>

            {premium.creator.username &&
            premium.creator.display_name ? (
              <Text className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
                @{premium.creator.username}
              </Text>
            ) : null}
          </View>

          {premium.description ? (
            <View className="mt-5">
              <Text className="text-lg font-semibold text-gray-900 dark:text-white">
                About this content
              </Text>

              <Text className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-400">
                {premium.description}
              </Text>
            </View>
          ) : null}

          <View className="mt-6">
            <PremiumLockedContent
              title={
                hasAccess
                  ? "You have access"
                  : "Premium content is locked"
              }
              description={
                hasAccess
                  ? "You can open the premium content included in this product."
                  : "Purchase this premium content to unlock the included posts and other exclusive material."
              }
              buttonLabel="Purchase premium"
              onUnlock={hasAccess ? undefined : handlePurchase}
              loading={accessLoading}
            />

            {hasAccess && (
              <View className="mt-4">
                <PremiumAccessButton
                  hasAccess
                  loading={accessLoading}
                  accessLabel="Open premium content"
                  onPress={handleOpenContent}
                />
              </View>
            )}

            {!hasAccess && (
              <View className="mt-4">
                <PremiumAccessButton
                  hasAccess={false}
                  loading={accessLoading}
                  label="Purchase premium"
                  onPress={handlePurchase}
                />
              </View>
            )}
          </View>

          {error && (
            <Text className="mt-4 text-center text-sm text-red-600 dark:text-red-400">
              {error}
            </Text>
          )}
        </View>
      </ScrollView>
    </View>
  );
}