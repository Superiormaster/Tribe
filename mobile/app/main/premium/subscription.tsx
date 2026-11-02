import React, { useCallback } from "react";
import {
ActivityIndicator,
Alert,
Pressable,
ScrollView,
Text,
View,
} from "react-native";
import { useRouter } from "expo-router";
import { ChevronLeft, RefreshCw } from "lucide-react-native";

import { useTribePremium } from "@/hooks/useTribePremium";
import PremiumSubscriptionStatus from "@/components/premium/PremiumSubscriptionStatus";

export default function PremiumSubscriptionScreen() {
const router = useRouter();

const {
subscription,
hasPremium,
subscriptionLoading,
cancelLoading,
error,
refreshSubscription,
cancelSubscription,
} = useTribePremium();

const handleCancel = useCallback(() => {
Alert.alert(
"Cancel Premium?",
"Are you sure you want to cancel your Tribe Premium subscription?",
[
{
text: "Keep Premium",
style: "cancel",
},
{
text: "Cancel subscription",
style: "destructive",
onPress: async () => {
try {
await cancelSubscription();

          Alert.alert(
            "Subscription updated",
            "Your cancellation request has been processed.",
          );
        } catch {
          Alert.alert(
            "Unable to cancel",
            "We couldn't cancel your subscription. Please try again.",
          );
        }
      },
    },
  ],
);

}, [cancelSubscription]);

return (
<View className="flex-1 bg-gray-50 dark:bg-black">
<View className="flex-row items-center justify-between border-b border-gray-200 bg-white px-4 py-4 dark:border-gray-800 dark:bg-gray-950">
<Pressable
accessibilityRole="button"
accessibilityLabel="Go back"
onPress={() => router.back()}
className="mr-3 h-10 w-10 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800"
>
<ChevronLeft size={22} color="#6b7280" />
</Pressable>

    <Text className="flex-1 text-lg font-bold text-gray-900 dark:text-white">
      My subscription
    </Text>

    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Refresh subscription"
      disabled={subscriptionLoading}
      onPress={() => void refreshSubscription()}
      className="h-10 w-10 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800"
    >
      {subscriptionLoading ? (
        <ActivityIndicator size="small" />
      ) : (
        <RefreshCw size={18} color="#6b7280" />
      )}
    </Pressable>
  </View>

  <ScrollView
    contentContainerStyle={{ padding: 16, paddingBottom: 36 }}
    showsVerticalScrollIndicator={false}
  >
    <View className="mb-5 rounded-2xl bg-indigo-600 p-5">
      <Text className="text-sm font-semibold text-indigo-100">
        TRIBE PREMIUM
      </Text>

      <Text className="mt-2 text-2xl font-extrabold text-white">
        Your membership
      </Text>

      <Text className="mt-2 text-sm leading-5 text-indigo-100">
        View your subscription details and manage your membership here.
      </Text>
    </View>

    {error ? (
      <View className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950">
        <Text className="text-sm text-red-700 dark:text-red-300">
          {error}
        </Text>

        <Pressable
          onPress={() => void refreshSubscription()}
          className="mt-3 self-start rounded-lg bg-red-100 px-4 py-2 dark:bg-red-900"
        >
          <Text className="font-semibold text-red-700 dark:text-red-200">
            Try again
          </Text>
        </Pressable>
      </View>
    ) : null}

    {subscriptionLoading && !subscription ? (
      <View className="items-center rounded-2xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
        <ActivityIndicator size="large" color="#4f46e5" />
        <Text className="mt-3 text-sm text-gray-500 dark:text-gray-400">
          Loading your subscription...
        </Text>
      </View>
    ) : subscription ? (
      <PremiumSubscriptionStatus
        subscription={subscription}
        hasPremium={hasPremium}
        loading={subscriptionLoading}
        cancelling={cancelLoading}
        onCancel={
          hasPremium && subscription.status === "active"
            ? handleCancel
            : undefined
        }
      />
    ) : (
      <View className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        <Text className="text-lg font-bold text-gray-900 dark:text-white">
          No active subscription
        </Text>

        <Text className="mt-2 text-sm leading-5 text-gray-600 dark:text-gray-400">
          You don't currently have a Tribe Premium subscription. Explore
          the available plans to see what is included.
        </Text>

        <Pressable
          onPress={() => router.push("/premium")}
          className="mt-5 items-center rounded-xl bg-indigo-600 px-4 py-3"
        >
          <Text className="font-semibold text-white">
            Explore Premium plans
          </Text>
        </Pressable>
      </View>
    )}
  </ScrollView>
</View>

);
}