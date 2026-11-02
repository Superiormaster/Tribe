import React from "react";
import {
  Pressable,
  Text,
  View,
} from "react-native";

import {
  Check,
  CreditCard,
} from "lucide-react-native";

import type { MonetizationCurrency } from "@/utils/monetization/types/monetization";

interface TribeCoinPurchaseCurrencyProps {
  value: MonetizationCurrency;
  onChange: (currency: MonetizationCurrency) => void;
}

const CURRENCIES: Array<{
  code: MonetizationCurrency;
  name: string;
  symbol: string;
  flag: string;
}> = [
  {
    code: "NGN",
    name: "Nigerian Naira",
    symbol: "₦",
    flag: "🇳🇬",
  },
  {
    code: "USD",
    name: "US Dollar",
    symbol: "$",
    flag: "🇺🇸",
  },
  {
    code: "GBP",
    name: "British Pound",
    symbol: "£",
    flag: "🇬🇧",
  },
  {
    code: "EUR",
    name: "Euro",
    symbol: "€",
    flag: "🇪🇺",
  },
];

export default function TribeCoinPurchaseCurrency({
  value,
  onChange,
}: TribeCoinPurchaseCurrencyProps) {
  const selected =
    CURRENCIES.find((currency) => currency.code === value) ??
    CURRENCIES[0];

  return (
    <View className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-white/[0.07] dark:bg-[#111111]">
      <View className="flex-row items-start justify-between">
        <View className="flex-1 flex-row items-start">
          <View className="mr-3 h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 dark:bg-indigo-400/10">
            <CreditCard
              size={19}
              color="#6366f1"
            />
          </View>

          <View className="flex-1">
            <Text className="text-sm font-semibold text-gray-900 dark:text-white">
              Payment currency
            </Text>

            <Text className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/40">
              Choose the currency you want to use for your
              Tribe Coin purchase.
            </Text>
          </View>
        </View>

        <View className="ml-3 rounded-full bg-gray-100 px-2.5 py-1 dark:bg-white/[0.05]">
          <Text className="text-[10px] font-medium text-gray-500 dark:text-white/40">
            Checkout
          </Text>
        </View>
      </View>

      <View className="mt-4 flex-row flex-wrap justify-between">
        {CURRENCIES.map((currency) => {
          const isSelected = currency.code === value;

          return (
            <Pressable
              key={currency.code}
              onPress={() => onChange(currency.code)}
              accessibilityRole="radio"
              accessibilityState={{
                selected: isSelected,
              }}
              className={[
                "relative mb-2 w-[48%] rounded-xl border px-3 py-3",
                "active:opacity-80",
                isSelected
                  ? "border-indigo-500 bg-indigo-500/[0.07] dark:border-indigo-400 dark:bg-indigo-400/[0.08]"
                  : "border-gray-200 bg-gray-50 dark:border-white/[0.07] dark:bg-white/[0.025]",
              ].join(" ")}
            >
              <Text className="text-lg">
                {currency.flag}
              </Text>

              <Text
                className={[
                  "mt-2 text-xs font-semibold",
                  isSelected
                    ? "text-indigo-600 dark:text-indigo-400"
                    : "text-gray-800 dark:text-white",
                ].join(" ")}
              >
                {currency.code}
              </Text>

              <Text className="mt-0.5 text-[10px] text-gray-500 dark:text-white/35">
                {currency.symbol} {currency.name}
              </Text>

              {isSelected && (
                <View className="absolute right-2 top-2 h-5 w-5 items-center justify-center rounded-full bg-indigo-500 dark:bg-indigo-400">
                  <Check
                    size={12}
                    color="#ffffff"
                    strokeWidth={3}
                  />
                </View>
              )}
            </Pressable>
          );
        })}
      </View>

      <View className="mt-2 flex-row items-center rounded-xl bg-gray-50 px-3 py-2.5 dark:bg-white/[0.025]">
        <Text className="mr-2 text-sm">
          {selected.flag}
        </Text>

        <Text className="flex-1 text-[11px] leading-4 text-gray-500 dark:text-white/35">
          You will pay in{" "}
          <Text className="font-semibold text-gray-700 dark:text-white/65">
            {selected.name} ({selected.code})
          </Text>
          . The final payment amount is calculated by the
          Tribe payment system.
        </Text>
      </View>
    </View>
  );
}