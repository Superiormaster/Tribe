import React, { useState } from "react";
import {
ScrollView,
Text,
View,
} from "react-native";

import { useNavigation } from "@/utils/useNavigation";

import TribeCoinBuyHeader from "@/components/coins/TribeCoinBuyHeader";
import TribeCoinPurchaseCurrency from "@/components/coins/TribeCoinPurchaseCurrency";
import TribeCoinPackageGrid from "@/components/coins/TribeCoinPackageGrid";
import TribeCoinPurchaseSummary from "@/components/coins/TribeCoinPurchaseSummary";
import TribeCoinPurchaseInfo from "@/components/coins/TribeCoinPurchaseInfo";

import { useTribeCoinPurchase } from "@/hooks/coins/useTribeCoinPurchase";

import type {
MonetizationCurrency,
TribeCoinPurchasePackage,
} from "@/utils/monetization/types/monetization";

export default function BuyCoinsScreen() {
const navigation = useNavigation();

const [paymentCurrency, setPaymentCurrency] =
useState<MonetizationCurrency>("NGN");

const [selectedPackage, setSelectedPackage] =
useState<TribeCoinPurchasePackage | null>(null);

const {
packages,
loadingPackages,
purchasing,
error,
purchaseError,
purchase,
} = useTribeCoinPurchase({
paymentCurrency,
redirectUrl: "",
});

async function handlePurchase() {
if (!selectedPackage || purchasing) {
return;
}

await purchase(selectedPackage.id);

}

function handleBack() {
navigation.back();
}

return (
<View className="flex-1 bg-gray-200 dark:bg-[#090909]">
<ScrollView
className="flex-1"
contentContainerClassName="px-4 py-6"
showsVerticalScrollIndicator={false}
>
<View className="w-full">
<TribeCoinBuyHeader onBack={handleBack} />

      <View className="mt-6">
        <TribeCoinPurchaseCurrency
          value={paymentCurrency}
          onChange={setPaymentCurrency}
        />

        <View className="mt-5">
          <TribeCoinPackageGrid
            packages={packages}
            selectedPackage={selectedPackage}
            loading={loadingPackages}
            onSelect={setSelectedPackage}
          />
        </View>

        {selectedPackage && (
          <View className="mt-5">
            <TribeCoinPurchaseSummary
              package={selectedPackage}
              paymentCurrency={paymentCurrency}
              purchasing={purchasing}
              error={purchaseError}
              onPurchase={handlePurchase}
            />
          </View>
        )}

        {error && (
          <View className="mt-5 rounded-xl border border-red-500/20 bg-red-500/10 p-4">
            <Text className="text-sm leading-5 text-red-500">
              {error}
            </Text>
          </View>
        )}

        <View className="mt-5">
          <TribeCoinPurchaseInfo />
        </View>
      </View>
    </View>
  </ScrollView>
</View>

);
}