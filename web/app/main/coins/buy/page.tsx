"use client";

import { useState } from "react";

import { useNavigation } from "@/utils/useNavigation";

import TribeCoinBuyHeader from "@/components/coins/TribeCoinBuyHeader";
import TribeCoinPurchaseCurrency from "@/components/coins/TribeCoinPurchaseCurrency";
import TribeCoinPackageGrid from "@/components/coins/TribeCoinPackageGrid";
import TribeCoinPurchaseInfo from "@/components/coins/TribeCoinPurchaseInfo";
import AppLink from "@/components/AppLink";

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
    redirectUrl:
      typeof window !== "undefined"
        ? `${window.location.origin}/main/coins/buy`
        : "",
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
    <main className="min-h-screen bg-gray-200 px-4 py-6 text-gray-700 dark:bg-[#090909] dark:text-white sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-5xl">
        <TribeCoinBuyHeader onBack={back} />

        <div className="mt-6 space-y-5">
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
            <div
              role="alert"
              className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-500"
            >
              {error}
            </div>
          )}

          <TribeCoinPurchaseInfo />
        </div>
      </div>
    </main>
  );
}