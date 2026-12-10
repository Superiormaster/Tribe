import { Coins } from "lucide-react-native";
import {
  Text,
  View,
} from "react-native";

import TribeCoinPackageCard from "@/components/coins/TribeCoinPackageCard";

import type { TribeCoinPurchasePackage } from "@/utils/monetization/types/monetization";

interface TribeCoinPackageGridProps {
  packages: TribeCoinPurchasePackage[];
  selectedPackage: TribeCoinPurchasePackage | null;
  loading?: boolean;
  onSelect: (coinPackage: TribeCoinPurchasePackage) => void;
}

function PackageSkeleton() {
  return (
    <View className="w-full rounded-2xl border border-gray-200 bg-white p-4 dark:border-white/[0.07] dark:bg-[#111111]">
      <View className="h-11 w-11 rounded-xl bg-gray-200 dark:bg-white/[0.07]" />

      <View className="mt-4 h-6 w-24 rounded-lg bg-gray-200 dark:bg-white/[0.07]" />

      <View className="mt-2 h-3 w-12 rounded bg-gray-200 dark:bg-white/[0.07]" />

      <View className="mt-5 h-4 w-28 rounded bg-gray-200 dark:bg-white/[0.07]" />

      <View className="mt-4 h-6 w-24 rounded-full bg-gray-200 dark:bg-white/[0.07]" />
    </View>
  );
}

export default function TribeCoinPackageGrid({
  packages,
  selectedPackage,
  loading = false,
  onSelect,
}: TribeCoinPackageGridProps) {
  return (
    <View className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-white/[0.07] dark:bg-[#111111]">
      {/* HEADER */}

      <View className="flex-row items-start gap-3">
        <View className="h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 dark:bg-indigo-400/10">
          <Coins
            size={19}
            color="#818cf8"
          />
        </View>

        <View className="flex-1">
          <Text className="text-sm font-semibold text-gray-900 dark:text-white">
            Choose a package
          </Text>

          <Text className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/40">
            Select the amount of TRBC you want to purchase.
          </Text>
        </View>
      </View>

      {/* PACKAGES */}

      <View className="mt-5">
        {loading ? (
          <View className="flex-row flex-wrap gap-3">
            {Array.from({ length: 5 }).map((_, index) => (
              <View
                key={index}
                className="w-full"
              >
                <PackageSkeleton />
              </View>
            ))}
          </View>
        ) : packages.length === 0 ? (
          <View className="items-center rounded-xl border border-dashed border-gray-300 bg-gray-50 px-5 py-8 dark:border-white/[0.1] dark:bg-white/[0.025]">
            <Coins
              size={24}
              color="#9ca3af"
            />

            <Text className="mt-3 text-sm font-medium text-gray-700 dark:text-white/70">
              No packages available
            </Text>

            <Text className="mt-1 text-center text-xs text-gray-500 dark:text-white/35">
              Tribe Coin packages are currently unavailable.
              Please try again later.
            </Text>
          </View>
        ) : (
          <View className="flex-row flex-wrap gap-3">
            {packages.map((coinPackage) => (
              <View
                key={coinPackage.id}
                className="w-full"
              >
                <TribeCoinPackageCard
                  package={coinPackage}
                  selected={
                    selectedPackage?.id === coinPackage.id
                  }
                  onSelect={() => onSelect(coinPackage)}
                />
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}