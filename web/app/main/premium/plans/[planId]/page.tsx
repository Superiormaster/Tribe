"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { useNavigation } from "@/utils/useNavigation";
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Loader2,
  ShieldCheck,
  Wallet,
  Coins
} from "lucide-react";

import { apiRequest } from "@/utils/api";

import { useTribePremium } from "@/hooks/premium/useTribePremium";
import PremiumPlanFeatures from "@/components/premium/PremiumPlanFeatures";

type PaymentMethod = "trbc";

export default function PremiumSubscribePage() {
  const { push, back, replace } = useNavigation();
  const params = useParams();

  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("trbc");

  const [processing, setProcessing] = useState(false);

  const [transferRequested, setTransferRequested] =
    useState(false);

  const [paymentError, setPaymentError] =
    useState<string | null>(null);

  const planId = Number(params?.planId);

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
    if (!Number.isFinite(planId)) {
      return null;
    }

    return (
      plans.find((item) => item.id === planId) ??
      null
    );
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
    if (!plan) return;
  
    setProcessing(true);
    setPaymentError(null);
  
    try {
      const quote = await loadTRBCQuote(plan.id);
  
      if (!quote.sufficient_balance) {
        throw new Error(
          `You need ${quote.required_trbc} TRBC, but your balance is ${quote.total_balance} TRBC.`
        );
      }
  
      // Payment method is already handled by the API service.
      const result = await startCheckout(plan.id);
  
      if (!result.success) {
        throw new Error(
          "Unable to complete your TRBC payment."
        );
      }
  
      // Refresh subscription state after successful payment.
      await refresh();
  
      replace("/main/premium/subscription");
    } catch (err) {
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

  let formattedPrice = `${plan?.currency ?? "NGN"} ${plan?.price ?? "0"}`;

  if (Number.isFinite(amount) && plan) {
    try {
      formattedPrice = new Intl.NumberFormat(
        "en-NG",
        {
          style: "currency",
          currency: plan.currency,
          maximumFractionDigits: 2,
        }
      ).format(amount);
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
      <main className="flex min-h-screen items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />

          <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
            Preparing checkout...
          </p>
        </div>
      </main>
    );
  }

  if (error && !loading && !subscriptionLoading && plans.length === 0) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 dark:bg-gray-900">
        <section className="max-w-md rounded-2xl border border-gray-200 bg-white p-6 text-center dark:border-gray-700 dark:bg-gray-800">
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">
            Unable to load Premium plans
          </h1>
  
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            {error}
          </p>
  
          <button
            type="button"
            onClick={() => refresh()}
            className="mt-5 rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700"
          >
            Try again
          </button>
        </section>
      </main>
    );
  }

  if (!plan) {
    return (
      <main className="min-h-screen bg-gray-50 px-4 py-8 dark:bg-gray-900">
        <div className="mx-auto max-w-2xl">
          <button
            type="button"
            onClick={back}
            className="mb-6 flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium dark:border-gray-700 dark:bg-gray-800"
          >
            <ArrowLeft size={17} />
            Back
          </button>

          <section className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
            <h1 className="text-xl font-bold">
              Plan not found
            </h1>

            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              This Premium plan is unavailable or may have
              been removed.
            </p>

            <button
              type="button"
              onClick={() =>
                push("/main/premium/tribe")
              }
              className="mt-5 rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700"
            >
              View Premium plans
            </button>
          </section>
        </div>
      </main>
    );
  }

  /*
   * Already subscribed
   */
  if (hasPremium) {
    return (
      <main className="min-h-screen bg-gray-50 px-4 py-8 dark:bg-gray-900">
        <div className="mx-auto max-w-2xl">
          <section className="rounded-2xl border border-indigo-200 bg-white p-7 dark:border-indigo-900 dark:bg-gray-900">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-xl dark:bg-indigo-950">
              <CheckCircle2
                className="text-indigo-600"
                size={25}
              />
            </div>

            <h1 className="text-2xl text-gray-700 dark:text-white font-bold">
              Premium is already active
            </h1>

            <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-400">
              You already have an active Tribe Premium
              subscription. You do not need to purchase
              this plan again.
            </p>

            {subscription && (
              <p className="mt-3 text-sm font-medium text-indigo-600 dark:text-indigo-400">
                Current plan: {subscription.plan.name}
              </p>
            )}

            <button
              type="button"
              onClick={() =>
                replace("/main/premium/subscription")
              }
              className="mt-6 rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700"
            >
              Manage subscription
            </button>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 text-gray-900 dark:bg-gray-900 mb-14 dark:text-white sm:px-6">
      <div className="mx-auto max-w-2xl">
        <button
          type="button"
          onClick={back}
          className="mb-6 flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:hover:bg-gray-800"
        >
          <ArrowLeft size={17} />
          Back
        </button>

        <section className="rounded-3xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800 sm:p-8">
          {/* Header */}
          <div className="bg-indigo-600 p-8 text-white rounded-lg">
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-100">
              Tribe Premium
            </p>
  
            <h1 className="mt-2 text-3xl font-extrabold">
              Subscribe to {plan.name}
            </h1>
  
            {plan.description && (
              <p className="mt-3 text-sm leading-6 text-gray-600 dark:text-gray-400">
                {plan.description}
              </p>
            )}
          </div>

          {/* Price */}
          <div className="my-7 rounded-2xl bg-gray-50 p-5 dark:bg-gray-700">
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
              Subscription price
            </p>

            <p className="mt-1 text-4xl font-extrabold">
              {formattedPrice}
            </p>

            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {billingLabel}
            </p>
          </div>

          {/* Features */}
          <PremiumPlanFeatures
            features={plan.features}
            title="Your Premium benefits"
          />

          {/* Payment methods */}
          <div className="mt-7">
            <h2 className="mb-4 text-lg font-bold">
              Pay for Premium
            </h2>

            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  setPaymentMethod("trbc");
                  setPaymentError(null);
                }}
                className={`rounded-2xl border p-4 text-left transition ${
                  paymentMethod === "trbc"
                    ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950/30"
                    : "border-gray-200 hover:border-indigo-300 dark:border-gray-700"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-950">
                    <span className="text-sm font-bold text-indigo-600">
                      T
                    </span>
                  </div>
              
                  <div>
                    <p className="font-semibold">
                      Pay with TRBC
                    </p>
              
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      Use your Tribe Coins.
                    </p>
                  </div>
                </div>
              </button>
            </div>
          </div>
  
          {/* TRBC payment section */}
          {paymentMethod === "trbc" && (
            <div className="mt-5 rounded-2xl border border-gray-200 p-5 dark:border-gray-700">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-950">
                  <span className="font-bold text-indigo-600">
                    T
                  </span>
                </div>
          
                <div>
                  <h3 className="font-semibold">
                    Pay with TRBC
                  </h3>
          
                  <p className="mt-1 text-sm leading-5 text-gray-500 dark:text-gray-400">
                    Use your purchased or earned Tribe Coins
                    to subscribe to Premium.
                  </p>
                </div>
              </div>
          
              {quoteLoading ? (
                <div className="mt-5 flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                  <Loader2 size={18} className="animate-spin" />
                  Checking your TRBC balance and subscription price...
                </div>
              ) : trbcQuote ? (
                <>
                  <div className="mt-5 space-y-4 rounded-2xl bg-gray-50 p-4 dark:bg-gray-700">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm text-gray-500 dark:text-gray-400">
                        Premium price
                      </span>
          
                      <span className="font-semibold">
                        {trbcQuote.price_currency}{" "}
                        {Number(trbcQuote.price).toLocaleString()}
                      </span>
                    </div>
          
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm text-gray-500 dark:text-gray-400">
                        USD equivalent
                      </span>
          
                      <span className="font-semibold">
                        ${Number(trbcQuote.price_usd).toFixed(2)}
                      </span>
                    </div>
          
                    <div className="flex items-center justify-between gap-3 border-t border-gray-200 pt-4 dark:border-gray-600">
                      <span className="text-sm text-gray-500 dark:text-gray-400">
                        TRBC required
                      </span>
          
                      <span className="text-xl font-extrabold text-indigo-600 dark:text-indigo-400">
                        {Number(
                          trbcQuote.required_trbc
                        ).toLocaleString()}{" "}
                        TRBC
                      </span>
                    </div>
                  </div>
          
                  <div className="mt-4 rounded-2xl border border-gray-200 p-4 dark:border-gray-700">
                    <h4 className="font-semibold">
                      Your Tribe Coin balance
                    </h4>
          
                    <div className="mt-3 space-y-3">
                      <div className="flex justify-between gap-3 text-sm">
                        <span className="text-gray-500 dark:text-gray-400">
                          Purchased TRBC
                        </span>
          
                        <span className="font-medium">
                          {Number(
                            trbcQuote.purchased_balance
                          ).toLocaleString()}{" "}
                          TRBC
                        </span>
                      </div>
          
                      <div className="flex justify-between gap-3 text-sm">
                        <span className="text-gray-500 dark:text-gray-400">
                          Earned TRBC
                        </span>
          
                        <span className="font-medium">
                          {Number(
                            trbcQuote.reward_balance
                          ).toLocaleString()}{" "}
                          TRBC
                        </span>
                      </div>
          
                      <div className="flex justify-between gap-3 border-t border-gray-200 pt-3 dark:border-gray-700">
                        <span className="font-semibold">
                          Total balance
                        </span>
          
                        <span className="font-bold">
                          {Number(
                            trbcQuote.total_balance
                          ).toLocaleString()}{" "}
                          TRBC
                        </span>
                      </div>
                    </div>
                  </div>
          
                  {trbcQuote.sufficient_balance ? (
                    <div className="mt-4 rounded-xl bg-green-50 p-4 dark:bg-green-950/30">
                      <p className="text-sm leading-5 text-green-800 dark:text-green-300">
                        Your balance is sufficient for this
                        subscription. Purchased TRBC will be used
                        first, followed by earned TRBC if needed.
                      </p>
                    </div>
                  ) : (
                    <div className="mt-4 rounded-xl bg-amber-50 p-4 dark:bg-amber-950/30">
                      <p className="text-sm leading-5 text-amber-800 dark:text-amber-300">
                        You do not have enough TRBC for this plan.
                        You need{" "}
                        {Number(
                          trbcQuote.required_trbc
                        ).toLocaleString()}{" "}
                        TRBC, but your current balance is{" "}
                        {Number(
                          trbcQuote.total_balance
                        ).toLocaleString()}{" "}
                        TRBC.
                      </p>
                      <button
                        type="button"
                        onClick={() => push("/main/coins/buy")}
                        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
                      >
                        <Coins size={18} />
                        Buy TRBC
                      </button>
                    </div>
                  )}
          
                  <button
                    type="button"
                    disabled={
                      processing ||
                      checkoutLoading ||
                      quoteLoading ||
                      !trbcQuote.sufficient_balance
                    }
                    onClick={handleTRBCPayment}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {processing || checkoutLoading ? (
                      <>
                        <Loader2
                          size={18}
                          className="animate-spin"
                        />
                        Processing TRBC payment...
                      </>
                    ) : !trbcQuote.sufficient_balance ? (
                      "Insufficient TRBC balance"
                    ) : (
                      <>
                        Pay{" "}
                        {Number(
                          trbcQuote.required_trbc
                        ).toLocaleString()}{" "}
                        TRBC
                      </>
                    )}
                  </button>
                </>
              ) : (
                <div className="mt-4 rounded-xl bg-amber-50 p-4 dark:bg-amber-950/30">
                  <p className="text-sm text-amber-800 dark:text-amber-300">
                    Unable to load your TRBC quote. Please try again.
                  </p>
          
                  <button
                    type="button"
                    onClick={() =>
                      loadTRBCQuote(plan.id).catch(() => {})
                    }
                    className="mt-3 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
                  >
                    Retry
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Errors */}
          {(error || paymentError) && (
            <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/30">
              <p className="text-sm leading-5 text-red-700 dark:text-red-300">
                {paymentError || error}
              </p>
            </div>
          )}

          {/* Security notice */}
          <div className="mt-6 flex items-start rounded-xl bg-green-50 p-4 dark:bg-green-950/30">
            <ShieldCheck
              className="mr-3 mt-0.5 shrink-0 text-green-600"
              size={20}
            />

            <p className="text-sm leading-5 text-green-800 dark:text-green-300">
              Your payment is processed securely. Tribe
              Premium will only be activated after the
              payment is successfully verified.
            </p>
          </div>

          <p className="mt-5 text-center text-xs leading-5 text-gray-500 dark:text-gray-400">
            By subscribing, you agree to the applicable
            Tribe Premium subscription terms.
          </p>
        </section>
      </div>
    </main>
  );
}