"use client";

import React, { useCallback, useEffect, useState } from "react";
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
    } catch (err) {
      console.error("Failed to load Tribe Premium plans:", err);
    } finally {
      setInitialLoadComplete(true);
    }
  }, [refreshPlans]);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  const handlePlanClick = (planId: number) => {
    push(`/main/premium/plans/${planId}`);
  };

  return (
    <main className="min-h-screen bg-gray-50 mb-14 dark:bg-gray-900">
      <PremiumPlanHeader
        title="Tribe Premium"
        subtitle="Unlock more ways to enjoy and grow on Tribe."
        showBackButton
        onBack={back}
      />

      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        {loading || !initialLoadComplete ? (
          <div className="flex min-h-[300px] items-center justify-center">
            <div className="flex flex-col items-center">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-indigo-600 dark:border-gray-700 dark:border-t-indigo-400" />

              <p className="mt-3 text-sm text-gray-600 dark:text-gray-400">
                Loading Tribe Premium plans...
              </p>
            </div>
          </div>
        ) : error ? (
          <div className="flex min-h-[300px] items-center justify-center">
            <div className="max-w-md text-center">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Unable to load Premium plans
              </h2>

              <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-400">
                {error}
              </p>

              <button
                type="button"
                onClick={loadPlans}
                className="mt-5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:focus:ring-offset-gray-950"
              >
                Try again
              </button>
            </div>
          </div>
        ) : plans.length === 0 ? (
          <div className="flex min-h-[300px] items-center justify-center">
            <div className="max-w-md text-center">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                No Premium plans available
              </h2>

              <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-400">
                Tribe Premium plans will appear here when they become
                available.
              </p>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-8 text-center">
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl">
                Upgrade your Tribe experience
              </h1>

              <p className="mx-auto mt-2 max-w-2xl text-sm leading-6 text-gray-600 dark:text-gray-400 sm:text-base">
                Choose a Premium plan that gives you access to additional
                Tribe features and benefits.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {plans.map((plan) => (
                <PremiumPlanCard
                  key={plan.id}
                  plan={plan}
                  onSubscribe={() => handlePlanClick(plan.id)}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </main>
  );
}