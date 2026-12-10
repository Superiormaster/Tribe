import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams } from "expo-router";

import {
  ArrowLeft,
  CheckCircle2,
  Coins,
  ShieldCheck,
} from "lucide-react-native";

import { useNavigation } from "@/utils/useNavigation";
import { useTribePremium } from "@/hooks/premium/useTribePremium";
import PremiumPlanFeatures from "@/components/premium/PremiumPlanFeatures";

type PaymentMethod = "trbc";

export default function PremiumSubscribePage() {
  const { push, back, replace } = useNavigation();

  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("trbc");

  const [processing, setProcessing] = useState(false);

  const [paymentError, setPaymentError] =
    useState<string | null>(null);

  const params = useLocalSearchParams<{
    planId?: string | string[];
    id?: string | string[];
  }>();
  
  const routePlanId = Array.isArray(params.planId)
    ? params.planId[0]
    : params.planId;
  
  const routeId = Array.isArray(params.id)
    ? params.id[0]
    : params.id;
  
  const planId = Number(
    routePlanId ?? routeId
  );

  const {
    plans,
    hasPremium,
    subscription,
    loading,
    checkoutLoading,
    error,
    startCheckout,
    trbcQuote,
    quoteLoading,
    subscriptionLoading,
    loadTRBCQuote,
    refresh,
  } = useTribePremium();

  const plan = useMemo(() => {
    if (!Number.isFinite(planId) || planId <= 0) {
      return null;
    }

    return plans.find((item) => item.id === planId) ?? null;
  }, [plans, planId]);

  useEffect(() => {
    if (paymentMethod !== "trbc" || !plan) {
      return;
    }

    loadTRBCQuote(plan.id).catch(() => {
      // The hook stores the error for the page to display.
    });
  }, [paymentMethod, plan, loadTRBCQuote]);

  const handleTRBCPayment = async () => {
    if (!plan || processing) return;

    setProcessing(true);
    setPaymentError(null);

    try {
      const quote = await loadTRBCQuote(plan.id);

      if (!quote.sufficient_balance) {
        throw new Error(
          `You need ${quote.required_trbc} TRBC, but your balance is ${quote.total_balance} TRBC.`
        );
      }

      // Payment method is handled by the API service.
      const result = await startCheckout(plan.id);

      if (!result.success) {
        throw new Error(
          "Unable to complete your TRBC payment."
        );
      }

      // Refresh subscription state after successful payment.
      await refresh();

      replace("/main/premium/subscription");
    } catch (err: unknown) {
      setPaymentError(
        err instanceof Error
          ? err.message
          : "Unable to complete TRBC payment."
      );
    } finally {
      setProcessing(false);
    }
  };

  const amount = Number(plan?.price ?? 0);

  let formattedPrice = `${plan?.currency ?? "NGN"} ${
    plan?.price ?? "0"
  }`;

  if (Number.isFinite(amount) && plan) {
    try {
      formattedPrice = new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency: plan.currency,
        maximumFractionDigits: 2,
      }).format(amount);
    } catch {
      formattedPrice = `${plan.currency} ${amount.toLocaleString()}`;
    }
  }

  const billingLabel =
    plan?.billing_period === "yearly"
      ? "per year"
      : "per month";

  /*
   * Loading
   */
  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50 dark:bg-gray-900">
        <ActivityIndicator size="large" color="#4F46E5" />

        <Text className="mt-4 text-sm text-gray-500 dark:text-gray-400">
          Preparing checkout...
        </Text>
      </View>
    );
  }

  /*
   * Plans loading error
   */
  if (
    error &&
    !loading &&
    !subscriptionLoading &&
    plans.length === 0
  ) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50 px-4 dark:bg-gray-900">
        <View className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800">
          <Text className="text-center text-xl font-bold text-gray-900 dark:text-white">
            Unable to load Premium plans
          </Text>

          <Text className="mt-2 text-center text-sm text-gray-600 dark:text-gray-400">
            {error}
          </Text>

          <Pressable
            onPress={() => refresh()}
            className="mt-5 items-center rounded-xl bg-indigo-600 px-5 py-3 active:bg-indigo-700"
          >
            <Text className="font-semibold text-white">
              Try again
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  /*
   * Plan not found
   */
  if (!plan) {
    return (
      <ScrollView
        className="flex-1 bg-gray-50 dark:bg-gray-900"
        contentContainerStyle={{ padding: 16 }}
      >
        <Pressable
          onPress={back}
          className="mb-6 flex-row items-center self-start gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 dark:border-gray-700 dark:bg-gray-800"
        >
          <ArrowLeft size={17} color="#6B7280" />

          <Text className="text-sm font-medium text-gray-800 dark:text-white">
            Back
          </Text>
        </Pressable>

        <View className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
          <Text className="text-xl font-bold text-gray-900 dark:text-white">
            Plan not found
          </Text>

          <Text className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            This Premium plan is unavailable or may have been removed.
          </Text>

          <Pressable
            onPress={() => push("/main/premium/tribe")}
            className="mt-5 items-center rounded-xl bg-indigo-600 px-5 py-3"
          >
            <Text className="font-semibold text-white">
              View Premium plans
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    );
  }

  /*
   * Already subscribed
   */
  if (hasPremium) {
    return (
      <ScrollView
        className="flex-1 bg-gray-50 dark:bg-gray-900"
        contentContainerStyle={{ padding: 16 }}
      >
        <View className="rounded-2xl border border-indigo-200 bg-white p-7 dark:border-indigo-900 dark:bg-gray-900">
          <View className="mb-4 h-12 w-12 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-950">
            <CheckCircle2 size={25} color="#4F46E5" />
          </View>

          <Text className="text-2xl font-bold text-gray-700 dark:text-white">
            Premium is already active
          </Text>

          <Text className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-400">
            You already have an active Tribe Premium subscription.
            You do not need to purchase this plan again.
          </Text>

          {subscription && (
            <Text className="mt-3 text-sm font-medium text-indigo-600 dark:text-indigo-400">
              Current plan: {subscription.plan.name}
            </Text>
          )}

          <Pressable
            onPress={() =>
              replace("/main/premium/subscription")
            }
            className="mt-6 items-center rounded-xl bg-indigo-600 px-5 py-3"
          >
            <Text className="font-semibold text-white">
              Manage subscription
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      className="mb-14 flex-1 bg-gray-50 dark:bg-gray-900"
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingTop: 24,
        paddingBottom: 40,
      }}
      keyboardShouldPersistTaps="handled"
    >
      <Pressable
        onPress={back}
        className="mb-6 flex-row items-center self-start gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 dark:border-gray-700 dark:bg-gray-800"
      >
        <ArrowLeft size={17} color="#6B7280" />

        <Text className="text-sm font-medium text-gray-800 dark:text-white">
          Back
        </Text>
      </Pressable>

      <View className="rounded-3xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
        {/* Header */}
        <View className="rounded-lg bg-indigo-600 p-6">
          <Text className="text-xs font-bold uppercase tracking-wider text-indigo-100">
            Tribe Premium
          </Text>

          <Text className="mt-2 text-3xl font-extrabold text-white">
            Subscribe to {plan.name}
          </Text>

          {!!plan.description && (
            <Text className="mt-3 text-sm leading-6 text-indigo-100">
              {plan.description}
            </Text>
          )}
        </View>

        {/* Price */}
        <View className="my-7 rounded-2xl bg-gray-50 p-5 dark:bg-gray-700">
          <Text className="text-xs font-medium text-gray-500 dark:text-gray-400">
            Subscription price
          </Text>

          <Text className="mt-1 text-4xl font-extrabold text-gray-900 dark:text-white">
            {formattedPrice}
          </Text>

          <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {billingLabel}
          </Text>
        </View>

        {/* Features */}
        <PremiumPlanFeatures
          features={plan.features}
          title="Your Premium benefits"
        />

        {/* Payment methods */}
        <View className="mt-7">
          <Text className="mb-4 text-lg font-bold text-gray-900 dark:text-white">
            Pay for Premium
          </Text>

          <Pressable
            onPress={() => {
              setPaymentMethod("trbc");
              setPaymentError(null);
            }}
            className={`rounded-2xl border p-4 ${
              paymentMethod === "trbc"
                ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950/30"
                : "border-gray-200 dark:border-gray-700"
            }`}
          >
            <View className="flex-row items-center gap-3">
              <View className="h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-950">
                <Text className="text-sm font-bold text-indigo-600">
                  T
                </Text>
              </View>

              <View className="flex-1">
                <Text className="font-semibold text-gray-900 dark:text-white">
                  Pay with TRBC
                </Text>

                <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Use your Tribe Coins.
                </Text>
              </View>
            </View>
          </Pressable>
        </View>

        {/* TRBC payment section */}
        {paymentMethod === "trbc" && (
          <View className="mt-5 rounded-2xl border border-gray-200 p-5 dark:border-gray-700">
            <View className="flex-row items-start gap-3">
              <View className="h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-950">
                <Text className="font-bold text-indigo-600">
                  T
                </Text>
              </View>

              <View className="flex-1">
                <Text className="font-semibold text-gray-900 dark:text-white">
                  Pay with TRBC
                </Text>

                <Text className="mt-1 text-sm leading-5 text-gray-500 dark:text-gray-400">
                  Use your purchased or earned Tribe Coins to subscribe
                  to Premium.
                </Text>
              </View>
            </View>

            {quoteLoading ? (
              <View className="mt-5 flex-row items-center gap-2">
                <ActivityIndicator size="small" color="#4F46E5" />

                <Text className="flex-1 text-sm text-gray-500 dark:text-gray-400">
                  Checking your TRBC balance and subscription price...
                </Text>
              </View>
            ) : trbcQuote ? (
              <>
                {/* Quote breakdown */}
                <View className="mt-5 rounded-2xl bg-gray-50 p-4 dark:bg-gray-700">
                  <View className="flex-row items-center justify-between gap-3">
                    <Text className="flex-1 text-sm text-gray-500 dark:text-gray-400">
                      Premium price
                    </Text>

                    <Text className="font-semibold text-gray-900 dark:text-white">
                      {trbcQuote.price_currency}{" "}
                      {Number(trbcQuote.price).toLocaleString()}
                    </Text>
                  </View>

                  <View className="mt-4 flex-row items-center justify-between gap-3">
                    <Text className="flex-1 text-sm text-gray-500 dark:text-gray-400">
                      USD equivalent
                    </Text>

                    <Text className="font-semibold text-gray-900 dark:text-white">
                      ${Number(trbcQuote.price_usd).toFixed(2)}
                    </Text>
                  </View>

                  <View className="mt-4 flex-row items-center justify-between gap-3 border-t border-gray-200 pt-4 dark:border-gray-600">
                    <Text className="flex-1 text-sm text-gray-500 dark:text-gray-400">
                      TRBC required
                    </Text>

                    <Text className="text-xl font-extrabold text-indigo-600 dark:text-indigo-400">
                      {Number(
                        trbcQuote.required_trbc
                      ).toLocaleString()}{" "}
                      TRBC
                    </Text>
                  </View>
                </View>

                {/* Tribe Coin balance */}
                <View className="mt-4 rounded-2xl border border-gray-200 p-4 dark:border-gray-700">
                  <Text className="font-semibold text-gray-900 dark:text-white">
                    Your Tribe Coin balance
                  </Text>

                  <View className="mt-3 gap-3">
                    <View className="flex-row justify-between gap-3">
                      <Text className="flex-1 text-sm text-gray-500 dark:text-gray-400">
                        Purchased TRBC
                      </Text>

                      <Text className="font-medium text-gray-900 dark:text-white">
                        {Number(
                          trbcQuote.purchased_balance
                        ).toLocaleString()}{" "}
                        TRBC
                      </Text>
                    </View>

                    <View className="flex-row justify-between gap-3">
                      <Text className="flex-1 text-sm text-gray-500 dark:text-gray-400">
                        Earned TRBC
                      </Text>

                      <Text className="font-medium text-gray-900 dark:text-white">
                        {Number(
                          trbcQuote.reward_balance
                        ).toLocaleString()}{" "}
                        TRBC
                      </Text>
                    </View>

                    <View className="flex-row justify-between gap-3 border-t border-gray-200 pt-3 dark:border-gray-700">
                      <Text className="font-semibold text-gray-900 dark:text-white">
                        Total balance
                      </Text>

                      <Text className="font-bold text-gray-900 dark:text-white">
                        {Number(
                          trbcQuote.total_balance
                        ).toLocaleString()}{" "}
                        TRBC
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Balance status */}
                {trbcQuote.sufficient_balance ? (
                  <View className="mt-4 rounded-xl bg-green-50 p-4 dark:bg-green-950/30">
                    <Text className="text-sm leading-5 text-green-800 dark:text-green-300">
                      Your balance is sufficient for this subscription.
                      Purchased TRBC will be used first, followed by
                      earned TRBC if needed.
                    </Text>
                  </View>
                ) : (
                  <View className="mt-4 rounded-xl bg-amber-50 p-4 dark:bg-amber-950/30">
                    <Text className="text-sm leading-5 text-amber-800 dark:text-amber-300">
                      You do not have enough TRBC for this plan. You
                      need{" "}
                      {Number(
                        trbcQuote.required_trbc
                      ).toLocaleString()}{" "}
                      TRBC, but your current balance is{" "}
                      {Number(
                        trbcQuote.total_balance
                      ).toLocaleString()}{" "}
                      TRBC.
                    </Text>

                    <Pressable
                      onPress={() => push("/main/coins/buy")}
                      className="mt-4 flex-row items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 active:bg-indigo-700"
                    >
                      <Coins size={18} color="#FFFFFF" />

                      <Text className="text-sm font-semibold text-white">
                        Buy TRBC
                      </Text>
                    </Pressable>
                  </View>
                )}

                {/* Payment button */}
                <Pressable
                  disabled={
                    processing ||
                    checkoutLoading ||
                    quoteLoading ||
                    !trbcQuote.sufficient_balance
                  }
                  onPress={handleTRBCPayment}
                  className={`mt-5 flex-row items-center justify-center gap-2 rounded-xl px-5 py-3 ${
                    processing ||
                    checkoutLoading ||
                    quoteLoading ||
                    !trbcQuote.sufficient_balance
                      ? "bg-indigo-400 opacity-60"
                      : "bg-indigo-600 active:bg-indigo-700"
                  }`}
                >
                  {processing || checkoutLoading ? (
                    <>
                      <ActivityIndicator
                        size="small"
                        color="#FFFFFF"
                      />

                      <Text className="font-semibold text-white">
                        Processing TRBC payment...
                      </Text>
                    </>
                  ) : !trbcQuote.sufficient_balance ? (
                    <Text className="font-semibold text-white">
                      Insufficient TRBC balance
                    </Text>
                  ) : (
                    <Text className="font-semibold text-white">
                      Pay{" "}
                      {Number(
                        trbcQuote.required_trbc
                      ).toLocaleString()}{" "}
                      TRBC
                    </Text>
                  )}
                </Pressable>
              </>
            ) : (
              <View className="mt-4 rounded-xl bg-amber-50 p-4 dark:bg-amber-950/30">
                <Text className="text-sm text-amber-800 dark:text-amber-300">
                  Unable to load your TRBC quote. Please try again.
                </Text>

                <Pressable
                  onPress={() =>
                    loadTRBCQuote(plan.id).catch(() => {})
                  }
                  className="mt-3 self-start rounded-lg bg-indigo-600 px-4 py-2"
                >
                  <Text className="text-sm font-semibold text-white">
                    Retry
                  </Text>
                </Pressable>
              </View>
            )}
          </View>
        )}

        {/* Errors */}
        {(error || paymentError) && (
          <View className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/30">
            <Text className="text-sm leading-5 text-red-700 dark:text-red-300">
              {paymentError || error}
            </Text>
          </View>
        )}

        {/* Security notice */}
        <View className="mt-6 flex-row items-start rounded-xl bg-green-50 p-4 dark:bg-green-950/30">
          <ShieldCheck
            size={20}
            color="#16A34A"
            style={{ marginRight: 12, marginTop: 2 }}
          />

          <Text className="flex-1 text-sm leading-5 text-green-800 dark:text-green-300">
            Your payment is processed securely. Tribe Premium will
            only be activated after the payment is successfully
            verified.
          </Text>
        </View>

        <Text className="mt-5 text-center text-xs leading-5 text-gray-500 dark:text-gray-400">
          By subscribing, you agree to the applicable Tribe Premium
          subscription terms.
        </Text>
      </View>
    </ScrollView>
  );
}