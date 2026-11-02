import React, { useMemo } from "react";
import {
ActivityIndicator,
Alert,
Pressable,
ScrollView,
Text,
View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ChevronLeft } from "lucide-react-native";

import { useTribePremium } from "@/hooks/useTribePremium";
import PremiumPlanFeatures from "@/components/premium/PremiumPlanFeatures";
import PremiumSubscribeButton from "@/components/premium/PremiumSubscribeButton";

export default function PremiumPlanDetailsScreen() {
const router = useRouter();
const { planId } = useLocalSearchParams<{ planId: string }>();

const {
plans,
hasPremium,
subscription,
loading,
checkoutLoading,
error,
startCheckout,
} = useTribePremium();

const plan = useMemo(() => {
const id = Number(planId);

if (!Number.isFinite(id)) {
  return null;
}

return plans.find((item) => item.id === id) ?? null;

}, [plans, planId]);

const handleSubscribe = async () => {
if (!plan) return;

if (hasPremium) {
  router.push("/premium/subscription");
  return;
}

try {
  const result = await startCheckout(plan.id);

  /*
   * The checkout service response is intentionally not assumed here.
   * Once the backend checkout response is confirmed, handle the
   * payment provider redirect/reference here.
   */

  if (result) {
    // Payment flow will continue from the actual checkout response.
  }
} catch (err) {
  const message =
    err instanceof Error
      ? err.message
      : "Unable to start Premium checkout.";

  Alert.alert("Checkout failed", message);
}

};

if (loading) {
return (
<View className="flex-1 items-center justify-center bg-gray-50 dark:bg-black">
<ActivityIndicator size="large" color="#4f46e5" />

    <Text className="mt-3 text-sm text-gray-500 dark:text-gray-400">
      Loading Premium plan...
    </Text>
  </View>
);

}

if (error && !plan) {
return (
<View className="flex-1 bg-gray-50 px-5 py-6 dark:bg-black">
<Pressable
onPress={() => router.back()}
className="mb-6 h-10 w-10 items-center justify-center rounded-full bg-gray-200 dark:bg-gray-800"
>
<ChevronLeft size={22} color="#6b7280" />
</Pressable>

    <View className="rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-900 dark:bg-red-950">
      <Text className="text-lg font-bold text-red-800 dark:text-red-200">
        Unable to load plan
      </Text>

      <Text className="mt-2 text-sm leading-5 text-red-700 dark:text-red-300">
        {error}
      </Text>
    </View>
  </View>
);

}

if (!plan) {
return (
<View className="flex-1 bg-gray-50 px-5 py-6 dark:bg-black">
<Pressable
onPress={() => router.back()}
className="mb-6 h-10 w-10 items-center justify-center rounded-full bg-gray-200 dark:bg-gray-800"
>
<ChevronLeft size={22} color="#6b7280" />
</Pressable>

    <View className="items-center rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
      <Text className="text-xl font-bold text-gray-900 dark:text-white">
        Plan not found
      </Text>

      <Text className="mt-2 text-center text-sm leading-5 text-gray-500 dark:text-gray-400">
        This Premium plan may no longer be available.
      </Text>

      <Pressable
        onPress={() => router.replace("/premium")}
        className="mt-5 rounded-xl bg-indigo-600 px-5 py-3"
      >
        <Text className="font-semibold text-white">
          View Premium plans
        </Text>
      </Pressable>
    </View>
  </View>
);

}

const amount = Number(plan.price);

let formattedPrice = "${plan.currency} ${plan.price}";

if (Number.isFinite(amount)) {
try {
formattedPrice = new Intl.NumberFormat(undefined, {
style: "currency",
currency: plan.currency,
maximumFractionDigits: 2,
}).format(amount);
} catch {
formattedPrice = "${plan.currency} ${amount.toLocaleString()}";
}
}

const billingLabel =
plan.billing_period === "yearly" ? "per year" : "per month";

return (
<View className="flex-1 bg-gray-50 dark:bg-black">
<View className="flex-row items-center border-b border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-950">
<Pressable
accessibilityRole="button"
accessibilityLabel="Go back"
onPress={() => router.back()}
className="mr-3 h-10 w-10 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800"
>
<ChevronLeft size={22} color="#6b7280" />
</Pressable>

    <Text className="flex-1 text-lg font-bold text-gray-900 dark:text-white">
      Premium plan
    </Text>
  </View>

  <ScrollView
    showsVerticalScrollIndicator={false}
    contentContainerStyle={{
      padding: 16,
      paddingBottom: 40,
    }}
  >
    <View className="overflow-hidden rounded-3xl border border-indigo-200 bg-white dark:border-indigo-900 dark:bg-gray-900">
      <View className="bg-indigo-600 p-6">
        <Text className="text-xs font-bold uppercase tracking-wider text-indigo-100">
          Tribe Premium
        </Text>

        <Text className="mt-2 text-3xl font-extrabold text-white">
          {plan.name}
        </Text>

        {!!plan.description && (
          <Text className="mt-3 text-sm leading-6 text-indigo-100">
            {plan.description}
          </Text>
        )}
      </View>

      <View className="p-6">
        <Text className="text-4xl font-extrabold text-gray-900 dark:text-white">
          {formattedPrice}
        </Text>

        <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          {billingLabel}
        </Text>

        <View className="my-6 h-px bg-gray-200 dark:bg-gray-800" />

        <PremiumPlanFeatures
          features={plan.features}
          title="What's included"
        />

        <View className="mt-8">
          <PremiumSubscribeButton
            onPress={handleSubscribe}
            loading={checkoutLoading}
            disabled={false}
            hasPremium={hasPremium}
            className="w-full"
          />
        </View>

        {hasPremium && subscription && (
          <View className="mt-4 rounded-xl bg-indigo-50 p-4 dark:bg-indigo-950/40">
            <Text className="text-sm font-semibold text-indigo-800 dark:text-indigo-200">
              You already have Tribe Premium
            </Text>

            <Text className="mt-1 text-sm leading-5 text-indigo-700 dark:text-indigo-300">
              Your current plan is {subscription.plan.name}.
            </Text>

            <Pressable
              onPress={() => router.push("/premium/subscription")}
              className="mt-3 self-start"
            >
              <Text className="font-semibold text-indigo-600 dark:text-indigo-400">
                Manage subscription →
              </Text>
            </Pressable>
          </View>
        )}
      </View>
    </View>
  </ScrollView>
</View>

);
}