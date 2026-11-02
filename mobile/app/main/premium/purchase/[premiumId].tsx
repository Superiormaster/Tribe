import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Linking,
  ScrollView,
  Text,
  View,
} from "react-native";

import PremiumAccessButton from "@/components/premium/PremiumAccessButton";
import PremiumHeader from "@/components/premium/PremiumHeader";
import PremiumPrice from "@/components/premium/PremiumPrice";
import PurchaseStatus from "@/components/premium/PurchaseStatus";
import { getPremium } from "@/lib/premium/api";
import {
  initializePremiumPayment,
  preparePremiumCheckout,
} from "@/lib/premium/payments";
import { preparePremiumPurchase } from "@/lib/premium/purchases";
import type {
  CreatorPremium,
  StartPremiumPurchaseResponse,
} from "@/lib/premium/types";
import { usePremiumStore } from "@/stores/premiumStore";
import { useNavigation } from "@/utils/useNavigation";

interface PremiumPurchaseScreenProps {
  premiumId?: string | number;
}

export default function PremiumPurchaseScreen({
  premiumId,
}: PremiumPurchaseScreenProps) {
  const navigation = useNavigation();

  const selectedPremium = usePremiumStore(
    (state) => state.selectedPremium
  );
  const setSelectedPremium = usePremiumStore(
    (state) => state.setSelectedPremium
  );
  const purchaseState = usePremiumStore(
    (state) => state.purchaseState
  );
  const setPurchaseState = usePremiumStore(
    (state) => state.setPurchaseState
  );
  const setCheckout = usePremiumStore((state) => state.setCheckout);
  const setError = usePremiumStore((state) => state.setError);
  const storeError = usePremiumStore((state) => state.error);
  const clearPurchase = usePremiumStore(
    (state) => state.clearPurchase
  );

  const numericPremiumId = Number(premiumId);

  const [premium, setPremium] = useState<CreatorPremium | null>(
    selectedPremium?.id === numericPremiumId
      ? selectedPremium
      : null
  );

  const [loading, setLoading] = useState(true);
  const [purchase, setPurchase] =
    useState<StartPremiumPurchaseResponse | null>(null);
  const [error, setLocalError] = useState<string | null>(null);

  const loadPremium = useCallback(async () => {
    if (!Number.isFinite(numericPremiumId) || numericPremiumId <= 0) {
      setLocalError("Invalid premium content.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setLocalError(null);

      const data = await getPremium(numericPremiumId);

      setPremium(data);
      setSelectedPremium(data);
    } catch (err) {
      console.error("Failed to load premium:", err);

      setLocalError(
        err instanceof Error
          ? err.message
          : "Unable to load premium content."
      );
    } finally {
      setLoading(false);
    }
  }, [numericPremiumId, setSelectedPremium]);

  useEffect(() => {
    loadPremium();

    return () => {
      clearPurchase();
    };
  }, [loadPremium, clearPurchase]);

  const handleBack = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  const handlePurchase = useCallback(async () => {
    if (!premium) return;

    try {
      setLocalError(null);
      setError(null);
      setPurchaseState("creating");

      const purchaseResult = await preparePremiumPurchase(
        premium.id
      );

      setPurchase(purchaseResult);

      if (!purchaseResult.payment_required) {
        setPurchaseState("success");
        navigation.navigate(`/premium/${premium.id}`);
        return;
      }

      const paymentReference =
        purchaseResult.purchase.payment_reference;

      setPurchaseState("checkout");

      const checkout = await initializePremiumPayment(
        premium.id,
        paymentReference
      );

      setCheckout(checkout);

      if (!checkout.checkout_url) {
        throw new Error(
          "Payment checkout URL was not returned."
        );
      }

      await Linking.openURL(checkout.checkout_url);
    } catch (err) {
      console.error("Premium purchase failed:", err);

      const message =
        err instanceof Error
          ? err.message
          : "Unable to start the payment.";

      setLocalError(message);
      setError(message);
      setPurchaseState("failed");
    }
  }, [
    premium,
    navigation,
    setError,
    setPurchaseState,
    setCheckout,
  ]);

  const handleRetry = useCallback(() => {
    handlePurchase();
  }, [handlePurchase]);

  if (loading && !premium) {
    return (
      <View className="flex-1 bg-gray-50 dark:bg-gray-950">
        <PremiumHeader
          title="Purchase Premium"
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

  if (!premium) {
    return (
      <View className="flex-1 bg-gray-50 dark:bg-gray-950">
        <PremiumHeader
          title="Purchase Premium"
          showBack
          onBack={handleBack}
        />

        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-center text-lg font-semibold text-gray-900 dark:text-white">
            Premium content unavailable
          </Text>

          <Text className="mt-2 text-center text-sm leading-6 text-gray-600 dark:text-gray-400">
            {error || "Unable to load this premium content."}
          </Text>
        </View>
      </View>
    );
  }

  const creatorName =
    premium.creator.display_name ||
    premium.creator.username ||
    "Creator";

  const isProcessing =
    purchaseState === "creating" ||
    purchaseState === "checkout";

  const displayError = error || storeError;

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <PremiumHeader
        title="Purchase Premium"
        showBack
        onBack={handleBack}
      />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          padding: 16,
          paddingBottom: 32,
        }}
      >
        <View className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
          {premium.cover_image ? (
            <Image
              source={{ uri: premium.cover_image }}
              accessibilityLabel={premium.title}
              className="h-52 w-full bg-gray-200 dark:bg-gray-800"
              resizeMode="cover"
            />
          ) : (
            <View className="h-52 w-full items-center justify-center bg-gray-100 dark:bg-gray-800">
              <Text className="text-sm font-medium text-gray-500 dark:text-gray-400">
                Premium content
              </Text>
            </View>
          )}

          <View className="p-5">
            <Text className="text-2xl font-bold text-gray-900 dark:text-white">
              {premium.title}
            </Text>

            <Text className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              By {creatorName}
            </Text>

            {premium.description ? (
              <Text className="mt-4 text-sm leading-6 text-gray-600 dark:text-gray-400">
                {premium.description}
              </Text>
            ) : null}

            <View className="mt-6 flex-row items-center justify-between rounded-xl bg-gray-50 p-4 dark:bg-gray-800">
              <Text className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Total
              </Text>

              <PremiumPrice
                price={premium.price}
                currency={premium.currency}
                className="text-xl"
              />
            </View>
          </View>
        </View>

        <View className="mt-5 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <Text className="text-lg font-semibold text-gray-900 dark:text-white">
            Secure checkout
          </Text>

          <Text className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-400">
            You will be redirected to the secure payment page to
            complete your purchase.
          </Text>

          <View className="mt-5">
            <PremiumAccessButton
              hasAccess={false}
              loading={isProcessing}
              label={`Pay ${premium.currency} ${Number(
                premium.price
              ).toLocaleString("en-NG")}`}
              loadingLabel={
                purchaseState === "creating"
                  ? "Preparing purchase..."
                  : "Opening checkout..."
              }
              onPress={handlePurchase}
            />
          </View>
        </View>

        {purchase && (
          <View className="mt-5">
            <PurchaseStatus
              state={purchaseState}
              error={displayError}
              onRetry={
                purchaseState === "failed"
                  ? handleRetry
                  : undefined
              }
            />
          </View>
        )}

        {!purchase && displayError && (
          <View className="mt-5">
            <PurchaseStatus
              state="failed"
              error={displayError}
              onRetry={handleRetry}
            />
          </View>
        )}
      </ScrollView>
    </View>
  );
}