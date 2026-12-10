import { useCallback, useEffect, useState } from "react";

import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import {
  ArrowLeft,
} from "lucide-react-native";

import { useNavigation } from "@/utils/useNavigation";

import { useTribePremium } from "@/hooks/premium/useTribePremium";
import PremiumSubscriptionStatus from "@/components/premium/PremiumSubscriptionStatus";

export default function PremiumSubscriptionPage() {
  const { push, back } = useNavigation();

  const {
    subscription,
    hasPremium,
    subscriptionLoading,
    cancelLoading,
    error,
    refreshSubscription,
    cancelSubscription,
  } = useTribePremium();

  // Controls ONLY the initial page load.
  const [initialLoading, setInitialLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const loadSubscription = async () => {
      try {
        await refreshSubscription();
      } catch {
        // The hook manages the subscription error state.
      } finally {
        if (mounted) {
          setInitialLoading(false);
        }
      }
    };

    void loadSubscription();

    return () => {
      mounted = false;
    };
  }, [refreshSubscription]);

  const handleCancel = useCallback(() => {
    Alert.alert(
      "Cancel Tribe Premium",
      "Are you sure you want to cancel your Tribe Premium subscription?",
      [
        {
          text: "Keep subscription",
          style: "cancel",
        },
        {
          text: "Cancel subscription",
          style: "destructive",
          onPress: async () => {
            try {
              await cancelSubscription();

              Alert.alert(
                "Cancellation processed",
                "Your cancellation request has been processed."
              );
            } catch {
              Alert.alert(
                "Cancellation failed",
                "We couldn't cancel your subscription. Please try again."
              );
            }
          },
        },
      ]
    );
  }, [cancelSubscription]);

  const handleRefresh = useCallback(async () => {
    try {
      await refreshSubscription();
    } catch {
      // The hook manages the error state.
    }
  }, [refreshSubscription]);

  return (
    <ScrollView
      className="mb-12 flex-1 bg-gray-50 dark:bg-gray-900"
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingTop: 32,
        paddingBottom: 40,
      }}
      showsVerticalScrollIndicator={false}
    >
      <View className="mx-auto w-full max-w-3xl">
        {/* Navigation actions */}
        <View className="mb-6 flex-row items-center justify-between gap-4">
          <Pressable
            onPress={back}
            className="rounded-lg flex-row border border-gray-200 bg-white px-4 gap-2 py-2 active:bg-gray-100 dark:border-gray-700 dark:bg-gray-900 dark:active:bg-gray-800"
          >
            <ArrowLeft size={17} color="#6B7280" />
            <Text className="text-sm font-medium text-gray-800 dark:text-white">
              Back
            </Text>
          </Pressable>

          <Pressable
            onPress={handleRefresh}
            disabled={subscriptionLoading || initialLoading}
            className="rounded-lg border border-gray-200 bg-white px-4 py-2 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900"
          >
            <Text className="text-sm font-medium text-gray-800 dark:text-white">
              {initialLoading || subscriptionLoading
                ? "Refreshing..."
                : "Refresh"}
            </Text>
          </Pressable>
        </View>

        {/* Header */}
        <View className="mb-6 rounded-2xl bg-indigo-600 p-6">
          <Text className="text-sm font-semibold tracking-wider text-indigo-100">
            TRIBE PREMIUM
          </Text>

          <Text className="mt-2 text-3xl font-extrabold text-white">
            My subscription
          </Text>

          <Text className="mt-3 text-sm leading-6 text-indigo-100">
            View your membership status, plan details, billing period,
            and cancellation options.
          </Text>
        </View>

        {/* Error */}
        {error && !initialLoading && (
          <View className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950">
            <Text className="text-sm text-red-700 dark:text-red-300">
              {error}
            </Text>

            <Pressable
              onPress={handleRefresh}
              className="mt-3 self-start rounded-lg bg-red-100 px-4 py-2 active:bg-red-200 dark:bg-red-900 dark:active:bg-red-800"
            >
              <Text className="font-semibold text-red-800 dark:text-red-200">
                Try again
              </Text>
            </Pressable>
          </View>
        )}

        {/* Initial loading */}
        {initialLoading ? (
          <View className="items-center rounded-2xl border border-gray-200 bg-white p-8 dark:border-gray-700 dark:bg-gray-800">
            <ActivityIndicator
              size="large"
              color="#4F46E5"
            />

            <Text className="mt-4 text-sm text-gray-500 dark:text-gray-400">
              Loading your subscription...
            </Text>
          </View>
        ) : subscription ? (
          <PremiumSubscriptionStatus
            subscription={subscription}
            hasPremium={hasPremium}
            loading={false}
            cancelling={cancelLoading}
            onCancel={
              hasPremium && subscription.status === "active"
                ? handleCancel
                : undefined
            }
          />
        ) : (
          /* No subscription */
          <View className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-800">
            <Text className="text-xl font-bold text-gray-900 dark:text-white">
              No active subscription
            </Text>

            <Text className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-400">
              You don't currently have a Tribe Premium subscription.
              Explore the available plans to see what is included.
            </Text>

            <Pressable
              onPress={() => push("/main/premium/tribe")}
              className="mt-5 items-center rounded-xl bg-indigo-600 px-5 py-3 active:bg-indigo-700"
            >
              <Text className="font-semibold text-white">
                Explore Premium plans
              </Text>
            </Pressable>
          </View>
        )}
      </View>
    </ScrollView>
  );
}