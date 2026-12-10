import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { useNavigation } from "@/utils/useNavigation";
import PremiumPlanCard from "@/components/premium/PremiumPlanCard";
import PremiumPlanHeader from "@/components/premium/PremiumPlanHeader";
import { useTribePremium } from "@/hooks/premium/useTribePremium";

export default function TribePremiumPage() {
  const { push, back } = useNavigation();

  const {
    plans,
    loading,
    error,
    refreshPlans,
  } = useTribePremium(false);

  const [initialLoadComplete, setInitialLoadComplete] = useState(false);

  const loadPlans = useCallback(async () => {
    try {
      await refreshPlans();
    } catch (err: unknown) {
      console.error("Failed to load Tribe Premium plans:", err);
    } finally {
      setInitialLoadComplete(true);
    }
  }, [refreshPlans]);

  useEffect(() => {
    void loadPlans();
  }, [loadPlans]);

  const handlePlanClick = (planId: number) => {
    push(`/main/premium/plans/${planId}`);
  };

  return (
    <ScrollView
      className="mb-14 flex-1 bg-gray-50 dark:bg-gray-900"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ flexGrow: 1 }}
    >
      <PremiumPlanHeader
        title="Tribe Premium"
        subtitle="Unlock more ways to enjoy and grow on Tribe."
        showBackButton
        onBack={back}
      />

      <View className="mx-auto w-full max-w-6xl px-4 py-6">
        {loading || !initialLoadComplete ? (
          <View className="min-h-[300px] items-center justify-center">
            <ActivityIndicator size="large" color="#4F46E5" />

            <Text className="mt-3 text-sm text-gray-600 dark:text-gray-400">
              Loading Tribe Premium plans...
            </Text>
          </View>
        ) : error ? (
          <View className="min-h-[300px] items-center justify-center px-4">
            <View className="w-full max-w-md items-center">
              <Text className="text-center text-lg font-semibold text-gray-900 dark:text-white">
                Unable to load Premium plans
              </Text>

              <Text className="mt-2 text-center text-sm leading-6 text-gray-600 dark:text-gray-400">
                {error}
              </Text>

              <Pressable
                onPress={() => void loadPlans()}
                className="mt-5 rounded-xl bg-indigo-600 px-5 py-2.5 active:bg-indigo-700"
              >
                <Text className="text-center text-sm font-semibold text-white">
                  Try again
                </Text>
              </Pressable>
            </View>
          </View>
        ) : plans.length === 0 ? (
          <View className="min-h-[300px] items-center justify-center px-4">
            <View className="w-full max-w-md items-center">
              <Text className="text-center text-lg font-semibold text-gray-900 dark:text-white">
                No Premium plans available
              </Text>

              <Text className="mt-2 text-center text-sm leading-6 text-gray-600 dark:text-gray-400">
                Tribe Premium plans will appear here when they become
                available.
              </Text>
            </View>
          </View>
        ) : (
          <View>
            <View className="mb-8 items-center">
              <Text className="text-center text-2xl font-bold text-gray-900 dark:text-white">
                Upgrade your Tribe experience
              </Text>

              <Text className="mt-2 max-w-2xl text-center text-sm leading-6 text-gray-600 dark:text-gray-400">
                Choose a Premium plan that gives you access to additional
                Tribe features and benefits.
              </Text>
            </View>

            <View className="gap-5">
              {plans.map((plan) => (
                <PremiumPlanCard
                  key={plan.id}
                  plan={plan}
                  onSubscribe={() => handlePlanClick(plan.id)}
                />
              ))}
            </View>
          </View>
        )}
      </View>
    </ScrollView>
  );
}