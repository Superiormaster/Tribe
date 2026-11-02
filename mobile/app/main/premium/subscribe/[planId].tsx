import React, { useEffect, useMemo, useState } from "react";
import {
ActivityIndicator,
Alert,
Pressable,
ScrollView,
Text,
View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ChevronLeft, ShieldCheck } from "lucide-react-native";

import { useTribePremium } from "@/hooks/useTribePremium";
import PremiumPlanFeatures from "@/components/premium/PremiumPlanFeatures";
import PremiumSubscribeButton from "@/components/premium/PremiumSubscribeButton";

export default function PremiumSubscribeScreen() {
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

const [checkoutStarted, setCheckoutStarted] = useState(false);

const numericPlanId = Number(planId);

const plan = useMemo(() => {
if (!Number.isFinite(numericPlanId)) {
return null;
}

return plans.find((item) => item.id === numericPlanId) ?? null;

}, [plans, numericPlanId]);

useEffect(() => {
if (hasPremium && subscription) {
// A user with an existing Premium subscription should
// manage it from the subscription screen.
}
}, [hasPremium, subscription]);

const handleCheckout = async () => {
if (!plan) return;

if (hasPremium) {
  router.replace("/premium/subscription");
  return;
}

try {
  setCheckoutStarted(false);

  const result = await startCheckout(plan.id);

  /*
   * The exact checkout response from the backend has not
   * been assumed here.
   *
   * When the checkout service response is confirmed, this
   * is where the payment provider flow should continue.
   */

  if (result) {
    setCheckoutStarted(true);
  }
} catch (err) {
  const message =
    err instanceof Error
      ? err.message
      : "Unable to start checkout.";

  Alert.alert("Checkout failed", message);
}

};

if (loading) {
return (
<View className="flex-1 items-center justify-center bg-gray-50 dark:bg-black">
<ActivityIndicator size="large" color="#4f46e5" />

    <Text className="mt-3 text-sm text-gray-500 dark:text-gray-400">
      Preparing checkout...
    </Text>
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

    <View className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
      <Text className="text-xl font-bold text-gray-900 dark:text-white">
        Plan not found
      </Text>

      <Text className="mt-2 text-sm leading-5 text-gray-500 dark:text-gray-400">
        This Premium plan is unavailable or may have been removed.
      </Text>

      <Pressable
        onPress={() => router.replace("/premium")}
        className="mt-5 items-center rounded-xl bg-indigo-600 px-5 py-3"
      >
        <Text className="font-semibold text-white">
          View Premium plans
        </Text>
      </Pressable>
    </View>
  </View>
);

}

if (hasPremium) {
return (
<View className="flex-1 bg-gray-50 dark:bg-black">
<View className="flex-row items-center border-b border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-950">
<Pressable
onPress={() => router.back()}
className="mr-3 h-10 w-10 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800"
>
<ChevronLeft size={22} color="#6b7280" />
</Pressable>

      <Text className="flex-1 text-lg font-bold text-gray-900 dark:text-white">
        Premium checkout
      </Text>
    </View>

    <View className="flex-1 justify-center px-5">
      <View className="rounded-2xl border border-indigo-200 bg-white p-6 dark:border-indigo-900 dark:bg-gray-900">
        <View className="mb-4 h-12 w-12 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-950">
          <ShieldCheck size={25} color="#4f46e5" />
        </View>

        <Text className="text-xl font-bold text-gray-900 dark:text-white">
          Premium is already active
        </Text>

        <Text className="mt-2 text-sm leading-5 text-gray-600 dark:text-gray-400">
          You already have an active Tribe Premium subscription. You do not
          need to purchase this plan again.
        </Text>

        <Pressable
          onPress={() => router.replace("/premium/subscription")}
          className="mt-6 items-center rounded-xl bg-indigo-600 px-5 py-3"
        >
          <Text className="font-semibold text-white">
            Manage subscription
          </Text>
        </Pressable>
      </View>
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
onPress={() => router.back()}
className="mr-3 h-10 w-10 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800"
>
<ChevronLeft size={22} color="#6b7280" />
</Pressable>

    <Text className="flex-1 text-lg font-bold text-gray-900 dark:text-white">
      Subscribe
    </Text>
  </View>

  <ScrollView
    showsVerticalScrollIndicator={false}
    contentContainerStyle={{
      padding: 16,
      paddingBottom: 40,
    }}
  >
    <View className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
      <Text className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
        Tribe Premium
      </Text>

      <Text className="mt-2 text-2xl font-extrabold text-gray-900 dark:text-white">
        {plan.name}
      </Text>

      {!!plan.description && (
        <Text className="mt-2 text-sm leading-5 text-gray-600 dark:text-gray-400">
          {plan.description}
        </Text>
      )}

      <View className="my-6 rounded-xl bg-gray-50 p-4 dark:bg-gray-800">
        <Text className="text-xs font-medium text-gray-500 dark:text-gray-400">
          Subscription price
        </Text>

        <Text className="mt-1 text-3xl font-extrabold text-gray-900 dark:text-white">
          {formattedPrice}
        </Text>

        <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          {billingLabel}
        </Text>
      </View>

      <PremiumPlanFeatures
        features={plan.features}
        title="Your Premium benefits"
      />

      <View className="mt-6 flex-row items-start rounded-xl bg-green-50 p-4 dark:bg-green-950/30">
        <ShieldCheck size={20} color="#16a34a" />

        <Text className="ml-3 flex-1 text-sm leading-5 text-green-800 dark:text-green-300">
          Your payment will be processed securely through Tribe's payment
          system.
        </Text>
      </View>

      {error && (
        <View className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950">
          <Text className="text-sm leading-5 text-red-700 dark:text-red-300">
            {error}
          </Text>
        </View>
      )}

      {checkoutStarted && (
        <View className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-900 dark:bg-indigo-950/40">
          <Text className="text-sm font-semibold text-indigo-800 dark:text-indigo-200">
            Checkout started
          </Text>

          <Text className="mt-1 text-sm leading-5 text-indigo-700 dark:text-indigo-300">
            Continue with the payment step to complete your Premium
            subscription.
          </Text>
        </View>
      )}

      <View className="mt-7">
        <PremiumSubscribeButton
          onPress={handleCheckout}
          loading={checkoutLoading}
          disabled={false}
          hasPremium={false}
          label={`Pay ${formattedPrice}`}
          loadingLabel="Starting checkout..."
          className="w-full"
        />
      </View>

      <Text className="mt-4 text-center text-xs leading-5 text-gray-500 dark:text-gray-400">
        By subscribing, you agree to the applicable Tribe Premium
        subscription terms.
      </Text>
    </View>
  </ScrollView>
</View>

);
}