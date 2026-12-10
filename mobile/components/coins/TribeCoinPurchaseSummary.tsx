import {
  ArrowRight,
  CheckCircle2,
  Coins,
  CreditCard,
  Loader2,
} from "lucide-react-native";

import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
} from "react-native";

import type {
  MonetizationCurrency,
  TribeCoinPurchasePackage,
} from "@/utils/monetization/types/monetization";

interface TribeCoinPurchaseSummaryProps {
  package: TribeCoinPurchasePackage;
  paymentCurrency: MonetizationCurrency;
  paymentAmount?: string | null;
  purchasing: boolean;
  error?: string | null;
  onPurchase: () => void;
}

const CURRENCY_SYMBOLS: Record<
  MonetizationCurrency,
  string
> = {
  NGN: "₦",
  USD: "$",
  GBP: "£",
  EUR: "€",
};

export default function TribeCoinPurchaseSummary({
  package: coinPackage,
  paymentCurrency,
  paymentAmount,
  purchasing,
  error,
  onPurchase,
}: TribeCoinPurchaseSummaryProps) {
  const currencySymbol = CURRENCY_SYMBOLS[paymentCurrency];

  const formattedCoins = Number(
    coinPackage.coins
  ).toLocaleString();

  const formattedPaymentAmount =
    paymentAmount &&
    !Number.isNaN(Number(paymentAmount))
      ? Number(paymentAmount).toLocaleString(
          undefined,
          {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          }
        )
      : null;

  return (
    <View className="rounded-2xl border border-indigo-200 bg-white p-4 shadow-sm dark:border-indigo-400/10 dark:bg-[#111111]">
      {/* HEADER */}

      <View className="flex-row items-start gap-3">
        <View className="h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 dark:bg-indigo-400/10">
          <CreditCard size={19} color="#818cf8" />
        </View>

        <View className="flex-1">
          <Text className="text-sm font-semibold text-gray-900 dark:text-white">
            Purchase summary
          </Text>

          <Text className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/40">
            Review your purchase before continuing to payment.
          </Text>
        </View>
      </View>

      {/* PURCHASE DETAILS */}

      <View className="mt-5 overflow-hidden rounded-xl border border-gray-200 dark:border-white/[0.07]">
        {/* TRBC AMOUNT */}

        <View className="flex-row items-center justify-between gap-4 border-b border-gray-200 px-4 py-4 dark:border-white/[0.07]">
          <View className="flex-1 flex-row items-center gap-3">
            <View className="h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/10 dark:bg-indigo-400/10">
              <Coins size={17} color="#818cf8" />
            </View>

            <View className="flex-1">
              <Text className="text-xs text-gray-500 dark:text-white/40">
                Tribe Coins
              </Text>

              <Text className="mt-0.5 text-sm font-semibold text-gray-900 dark:text-white">
                {formattedCoins} TRBC
              </Text>
            </View>
          </View>

          <CheckCircle2
            size={18}
            color="#818cf8"
          />
        </View>

        {/* PAYMENT CURRENCY */}

        <View className="flex-row items-center justify-between gap-4 border-b border-gray-200 px-4 py-4 dark:border-white/[0.07]">
          <View>
            <Text className="text-xs text-gray-500 dark:text-white/40">
              Payment currency
            </Text>

            <Text className="mt-0.5 text-sm font-semibold text-gray-900 dark:text-white">
              {paymentCurrency}
            </Text>
          </View>

          <View className="rounded-full bg-gray-100 px-2.5 py-1 dark:bg-white/[0.05]">
            <Text className="text-[10px] font-semibold text-gray-600 dark:text-white/50">
              Flutterwave
            </Text>
          </View>
        </View>

        {/* PAYMENT AMOUNT */}

        <View className="bg-gray-50 px-4 py-4 dark:bg-white/[0.025]">
          <Text className="text-xs text-gray-500 dark:text-white/40">
            You will pay
          </Text>

          {formattedPaymentAmount ? (
            <Text className="mt-1 text-xl font-bold tracking-tight text-gray-900 dark:text-white">
              {currencySymbol}
              {formattedPaymentAmount}
            </Text>
          ) : (
            <Text className="mt-1 text-sm font-medium text-gray-500 dark:text-white/40">
              Amount will be confirmed at checkout
            </Text>
          )}
        </View>
      </View>

      {/* ERROR */}

      {error ? (
        <View className="mt-4 rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-3">
          <Text className="text-xs leading-5 text-red-600 dark:text-red-400">
            {error}
          </Text>
        </View>
      ) : null}

      {/* PURCHASE BUTTON */}

      <Pressable
        onPress={onPurchase}
        disabled={purchasing}
        accessibilityRole="button"
        accessibilityState={{ disabled: purchasing, busy: purchasing }}
        className={[
          "mt-4 min-h-[52px] flex-row items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3.5 dark:bg-indigo-500",
          purchasing ? "opacity-60" : "active:bg-indigo-700 dark:active:bg-indigo-600",
        ].join(" ")}
      >
        {purchasing ? (
          <>
            <ActivityIndicator
              size="small"
              color="#ffffff"
            />

            <Text className="text-sm font-semibold text-white">
              Preparing payment...
            </Text>
          </>
        ) : (
          <>
            <Text className="text-sm font-semibold text-white">
              Buy {formattedCoins} TRBC
            </Text>

            <ArrowRight
              size={17}
              color="#ffffff"
            />
          </>
        )}
      </Pressable>

      {/* FOOTER */}

      <Text className="mt-3 text-center text-[10px] leading-4 text-gray-400 dark:text-white/25">
        You will be redirected to Flutterwave to securely
        complete your payment.
      </Text>
    </View>
  );
}