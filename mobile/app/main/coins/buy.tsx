import { useState } from "react";
import {
  ScrollView,
  Text,
  View,
} from "react-native";

import { useNavigation } from "@/utils/useNavigation";

import TribeCoinBuyHeader from "@/components/coins/TribeCoinBuyHeader";
import TribeCoinPurchaseCurrency from "@/components/coins/TribeCoinPurchaseCurrency";
import TribeCoinPackageGrid from "@/components/coins/TribeCoinPackageGrid";
import TribeCoinPurchaseInfo from "@/components/coins/TribeCoinPurchaseInfo";

import { useTribeCoinPurchase } from "@/hooks/coins/useTribeCoinPurchase";

import type {
  MonetizationCurrency,
  TribeCoinPurchasePackage,
} from "@/utils/monetization/types/monetization";

export default function BuyCoinsPage() {
  const { back, push } = useNavigation();

  const [paymentCurrency, setPaymentCurrency] =
    useState<MonetizationCurrency>("NGN");

  const [selectedPackage, setSelectedPackage] =
    useState<TribeCoinPurchasePackage | null>(null);

  const {
    packages,
    loadingPackages,
    error,
  } = useTribeCoinPurchase({
    paymentCurrency,
    redirectUrl: "",
  });

  function handlePackageSelect(
    packageItem: TribeCoinPurchasePackage
  ) {
    push(
      `/main/coins/checkout/${packageItem.id}?currency=${encodeURIComponent(
        paymentCurrency
      )}`
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-gray-200 dark:bg-[#090909]"
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingVertical: 24,
        paddingBottom: 48,
      }}
      showsVerticalScrollIndicator={false}
    >
      <View className="w-full max-w-5xl self-center">
        <TribeCoinBuyHeader onBack={back} />

        <View className="mt-6 gap-5">
          <TribeCoinPurchaseCurrency
            value={paymentCurrency}
            onChange={setPaymentCurrency}
          />

          <TribeCoinPackageGrid
            packages={packages}
            selectedPackage={selectedPackage}
            loading={loadingPackages}
            onSelect={handlePackageSelect}
          />

          {error && (
            <View className="rounded-xl border border-red-500/20 bg-red-500/10 p-4">
              <Text className="text-sm text-red-500">
                {error}
              </Text>
            </View>
          )}

          <TribeCoinPurchaseInfo />
        </View>
      </View>
    </ScrollView>
  );
}