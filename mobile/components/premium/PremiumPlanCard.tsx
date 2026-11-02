import React from "react";
import {
ActivityIndicator,
Pressable,
Text,
View,
} from "react-native";

import type { PremiumPlan } from "@/lib/premium/types";

interface PremiumPlanCardProps {
plan: PremiumPlan;
onSubscribe: (planId: number) => void;
loading?: boolean;
disabled?: boolean;
hasPremium?: boolean;
highlighted?: boolean;
className?: string;
}

function formatPrice(price: string, currency: string): string {
const amount = Number(price);

if (!Number.isFinite(amount)) {
return "${currency} ${price}";
}

try {
return new Intl.NumberFormat(undefined, {
style: "currency",
currency,
maximumFractionDigits: 2,
}).format(amount);
} catch {
return "${currency} ${amount.toLocaleString()}";
}
}

export default function PremiumPlanCard({
plan,
onSubscribe,
loading = false,
disabled = false,
hasPremium = false,
highlighted = false,
className = "",
}: PremiumPlanCardProps) {
const billingLabel =
plan.billing_period === "yearly" ? "per year" : "per month";

const buttonDisabled = loading || disabled || hasPremium;

return (
<View
className={[
"rounded-2xl border p-5",
"bg-white dark:bg-gray-900",
highlighted
? "border-indigo-500"
: "border-gray-200 dark:border-gray-700",
className,
].join(" ")}
>
{highlighted && (
<View className="mb-3 self-start rounded-full bg-indigo-100 px-3 py-1 dark:bg-indigo-900/50">
<Text className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
Recommended
</Text>
</View>
)}

  <Text className="text-xl font-bold text-gray-900 dark:text-white">
    {plan.name}
  </Text>

  {!!plan.description && (
    <Text className="mt-2 text-sm leading-5 text-gray-600 dark:text-gray-400">
      {plan.description}
    </Text>
  )}

  <View className="my-5">
    <Text className="text-3xl font-extrabold text-gray-900 dark:text-white">
      {formatPrice(plan.price, plan.currency)}
    </Text>

    <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
      {billingLabel}
    </Text>
  </View>

  <View className="mb-6">
    <Text className="mb-3 text-base font-semibold text-gray-900 dark:text-white">
      What's included
    </Text>

    {Array.isArray(plan.features) && plan.features.length > 0 ? (
      plan.features.map((feature, index) => (
        <View key={`${index}-${feature}`} className="mb-2 flex-row">
          <Text className="mr-2 text-base font-bold text-indigo-600 dark:text-indigo-400">
            ✓
          </Text>

          <Text className="flex-1 text-sm leading-5 text-gray-700 dark:text-gray-300">
            {feature}
          </Text>
        </View>
      ))
    ) : (
      <Text className="text-sm text-gray-500 dark:text-gray-400">
        Plan features will be announced soon.
      </Text>
    )}
  </View>

  <Pressable
    accessibilityRole="button"
    accessibilityLabel={
      hasPremium ? "You already have Premium" : `Subscribe to ${plan.name}`
    }
    disabled={buttonDisabled}
    onPress={() => onSubscribe(plan.id)}
    className={[
      "min-h-12 flex-row items-center justify-center rounded-xl px-4 py-3",
      buttonDisabled
        ? "bg-gray-300 dark:bg-gray-700"
        : "bg-indigo-600 active:bg-indigo-700",
    ].join(" ")}
  >
    {loading ? (
      <>
        <ActivityIndicator color="#ffffff" />
        <Text className="ml-2 font-semibold text-white">
          Processing...
        </Text>
      </>
    ) : (
      <Text
        className={[
          "text-center font-semibold",
          buttonDisabled
            ? "text-gray-600 dark:text-gray-300"
            : "text-white",
        ].join(" ")}
      >
        {hasPremium
          ? "Premium Active"
          : disabled
            ? "Unavailable"
            : "Subscribe"}
      </Text>
    )}
  </Pressable>
</View>

);
}