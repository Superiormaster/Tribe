"use client";

import { useCallback, useEffect, useState } from "react";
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

  const handleCancel = useCallback(async () => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel your Tribe Premium subscription?",
    );

    if (!confirmed) return;

    try {
      await cancelSubscription();
      window.alert("Your cancellation request has been processed.");
    } catch {
      window.alert(
        "We couldn't cancel your subscription. Please try again.",
      );
    }
  }, [cancelSubscription]);

  return (
    <main className="mb-12 min-h-screen bg-gray-50 px-4 py-8 text-gray-900 dark:bg-gray-900 dark:text-white sm:px-6">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={back}
            className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium transition hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-900 dark:hover:bg-gray-800"
          >
            ← Back
          </button>

          <button
            type="button"
            onClick={() => void refreshSubscription()}
            disabled={subscriptionLoading || initialLoading}
            className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:hover:bg-gray-800"
          >
            {initialLoading || subscriptionLoading
              ? "Refreshing..."
              : "Refresh"}
          </button>
        </div>

        <section className="mb-6 rounded-2xl bg-indigo-600 p-6 text-white">
          <p className="text-sm font-semibold tracking-wider text-indigo-100">
            TRIBE PREMIUM
          </p>

          <h1 className="mt-2 text-3xl font-extrabold">
            My subscription
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-6 text-indigo-100">
            View your membership status, plan details, billing period, and
            cancellation options.
          </p>
        </section>

        {error && !initialLoading && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
          >
            <p>{error}</p>

            <button
              type="button"
              onClick={() => void refreshSubscription()}
              className="mt-3 rounded-lg bg-red-100 px-4 py-2 font-semibold hover:bg-red-200 dark:bg-red-900 dark:hover:bg-red-800"
            >
              Try again
            </button>
          </div>
        )}

        {initialLoading ? (
          <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center dark:border-gray-700 dark:bg-gray-800">
            <div
              aria-label="Loading subscription"
              className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"
            />

            <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
              Loading your subscription...
            </p>
          </div>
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
          <section className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-800">
            <h2 className="text-xl font-bold">
              No active subscription
            </h2>

            <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-400">
              You don't currently have a Tribe Premium subscription.
              Explore the available plans to see what is included.
            </p>

            <button
              type="button"
              onClick={() => push("/main/premium/tribe")}
              className="mt-5 rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white transition hover:bg-indigo-700"
            >
              Explore Premium plans
            </button>
          </section>
        )}
      </div>
    </main>
  );
}