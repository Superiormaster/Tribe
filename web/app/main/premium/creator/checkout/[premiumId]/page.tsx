"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useNavigation } from "@/utils/useNavigation";
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Store,
  Wallet,
  Coins,
} from "lucide-react";

import {
  getPremium,
  getCreatorPremiumTRBCQuote,
  purchaseCreatorPremiumWithTRBC,
} from "@/lib/premium/api";

import type {
  CreatorPremium,
  CreatorPremiumTRBCQuote,
  CreatorPremiumTRBCPurchaseResponse,
} from "@/lib/premium/types";

function formatTRBC(value: string | number | undefined) {
  const amount = Number(value ?? 0);
  
  if (!Number.isFinite(amount)) {
    return "0 TRBC";
  }
  
  return `${amount.toLocaleString("en-US", { maximumFractionDigits: 8, })} TRBC`;
}

function formatFiat(
  value: string | number,
  currency: string
) {
  const amount = Number(value);
  
  if (!Number.isFinite(amount)) {
    return `${currency} ${value}`;
  }
  
  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString("en-NG")}`;
  }
}

export default function CreatorPremiumCheckoutPage() {
  const params = useParams();
  const { back, replace } = useNavigation();
  
  const rawPremiumId = params?.premiumId;
  const premiumId = Number(
    Array.isArray(rawPremiumId)
    ? rawPremiumId[0]
    : rawPremiumId
  );
  
  const [premium, setPremium] =
  useState<CreatorPremium | null>(null);
  
  const [quote, setQuote] =
  useState<CreatorPremiumTRBCQuote | null>(null);
  
  const [loading, setLoading] = useState(true);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  
  const [error, setError] = useState<string | null>(null);
  const [paymentError, setPaymentError] =
  useState<string | null>(null);
  
  const [purchaseResult, setPurchaseResult] =
  useState<CreatorPremiumTRBCPurchaseResponse | null>(null);
  
  const loadQuote = useCallback(async () => {
    if (!Number.isFinite(premiumId) || premiumId <= 0) {
      throw new Error("Invalid premium product.");
    }
    
    setQuoteLoading(true);
    
    try {
      const result =
        await getCreatorPremiumTRBCQuote(premiumId);
    
      setQuote(result);
      return result;
    } finally {
      setQuoteLoading(false);
    }
  
  }, [premiumId]);
  
  useEffect(() => {
    if (!Number.isFinite(premiumId) || premiumId <= 0) {
      setError("Invalid premium product.");
      setLoading(false);
      return;
    }
    
    let cancelled = false;
    
    async function loadCheckout() {
      try {
        const product = await getPremium(premiumId);
    
        if (cancelled) return;
    
        setPremium(product);
    
        const result =
          await getCreatorPremiumTRBCQuote(premiumId);
    
        if (!cancelled) {
          setQuote(result);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load this Creator Premium product."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    
    loadCheckout();
    
    return () => {
      cancelled = true;
    };
  
  }, [premiumId]);
  
  const handleTRBCPayment = async () => {
    if (!premium || !quote) return;
    
    setProcessing(true);
    setPaymentError(null);
    
    try {
      // Refresh the quote before purchase. The backend still
      // validates the balance and price during the transaction.
      const latestQuote = await loadQuote();
    
      if (latestQuote.already_purchased) {
        setPaymentError(
          "You have already purchased this premium content."
        );
        return;
      }
    
      if (!latestQuote.sufficient_balance) {
        throw new Error(
          `You need ${formatTRBC(
            latestQuote.required_trbc
          )}, but your available balance is ${formatTRBC(
            latestQuote.total_balance
          )}.`
        );
      }
    
      const result =
        await purchaseCreatorPremiumWithTRBC(premium.id);
    
      if (!result?.success) {
        throw new Error(
          result?.detail ||
            "Unable to complete your TRBC purchase."
        );
      }
    
      setPurchaseResult(result);
    
      // Refresh the quote so the displayed balance reflects
      // the completed transaction.
      try {
        const refreshedQuote = await loadQuote();
        setQuote(refreshedQuote);
      } catch {
        // The purchase has succeeded. A quote refresh failure
        // must not turn the completed purchase into a failure.
      }
    } catch (err) {
      setPaymentError(
        err instanceof Error
          ? err.message
          : "Unable to complete your TRBC purchase."
      );
    
      // Refresh the balance and purchase status after failure.
      try {
        await loadQuote();
      } catch {
        // Keep the original purchase error.
      }
    } finally {
      setProcessing(false);
    }
  };
  
  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <Loader2
          size={30}
          className="mx-auto animate-spin text-indigo-600"
          />
          <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
          Preparing Creator Premium checkout...
          </p>
        </div>
      </main>
    );
  }
  
  if (!premium) {
    return (
      <main className="min-h-screen bg-gray-50 px-4 py-8 dark:bg-gray-900">
        <div className="mx-auto max-w-xl">
          <button
            type="button"
            onClick={back}
            className="mb-6 flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300"
          >
            <ArrowLeft size={18} />
            Go back
          </button>
    
          <section className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800">
            <h1 className="text-xl text-gray-600 dark:text-white font-bold">
              Unable to open checkout
            </h1>
    
            <p className="mt-2 text-sm text-red-500">
              {error ?? "This premium product could not be found."}
            </p>
          </section>
        </div>
      </main>
    );
  }
  
  if (purchaseResult) {
    return (
      <main className="min-h-screen bg-gray-50 px-4 py-10 dark:bg-gray-900">
        <div className="mx-auto max-w-xl">
          <section className="rounded-3xl border border-green-200 bg-white p-6 text-center shadow-sm dark:border-green-900 dark:bg-gray-800 sm:p-8">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 dark:bg-green-950">
              <CheckCircle2
                size={34}
                className="text-green-600"
              />
            </div>
    
            <h1 className="mt-5 text-gray-700 dark:text-white text-2xl font-bold">
              Purchase successful!
            </h1>
    
            <p className="mt-3 text-sm leading-6 text-gray-600 dark:text-gray-300">
              You purchased {premium.title} using TRBC.
              Your payment has been recorded by Tribe.
            </p>
    
            <div className="mt-6 rounded-2xl bg-gray-50 p-4 text-left dark:bg-gray-700">
              <div className="flex justify-between gap-4">
                <span className="text-sm text-gray-500 dark:text-gray-300">
                  Amount paid
                </span>
                <span className="font-bold text-indigo-600">
                  {formatTRBC(purchaseResult.trbc_amount)}
                </span>
              </div>
    
              <div className="mt-3 flex justify-between gap-4">
                <span className="text-sm text-gray-500 dark:text-gray-300">
                  Creator earnings
                </span>
                <span className="text-gray-500 font-semibold">
                  {formatTRBC(
                    purchaseResult.creator_earnings_credited
                  )}
                </span>
              </div>
    
              <div className="mt-3 break-all border-t border-gray-200 pt-3 text-xs text-gray-500 dark:border-gray-600 dark:text-gray-300">
                Reference: {purchaseResult.reference}
              </div>
            </div>
    
            <button
              type="button"
              onClick={() =>
                replace(
                  `/main/premium/creator/detail/${premium.id}`
                )
              }
              className="mt-6 w-full rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700"
            >
              View premium content
            </button>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="mb-14 min-h-screen bg-gray-50 px-4 py-8 text-gray-900 dark:bg-gray-900 dark:text-white sm:px-6">
      <div className="mx-auto max-w-2xl">
      <button
        type="button"
        onClick={back}
        className="mb-6 flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800"
      >
        <ArrowLeft size={17} />
        Back
      </button>
  
      <section className="overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <div className="bg-indigo-600 p-6 text-white sm:p-8">
          <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-indigo-100">
            <Store size={19} />
            Tribe Creator Premium
          </div>
  
          <h1 className="text-2xl font-extrabold sm:text-3xl">
            Unlock {premium.title}
          </h1>
  
          <p className="mt-3 text-sm leading-6 text-indigo-100">
            By {premium.creator_username}
          </p>
  
          {premium.description && (
            <p className="mt-3 text-sm leading-6 text-indigo-100">
              {premium.description}
            </p>
          )}
        </div>
  
        <div className="p-5 sm:p-8">
          {/* Product price */}
          <section className="rounded-2xl bg-gray-50 p-5 dark:bg-gray-700">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-300">
              Creator's listed price
            </p>
  
            <p className="mt-2 text-3xl font-extrabold">
              {formatFiat(
                premium.price,
                premium.currency || "NGN"
              )}
            </p>
  
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-300">
              The final TRBC amount is calculated by Tribe using
              the current configured conversion rate.
            </p>
          </section>
  
          {/* TRBC payment */}
          <section className="mt-6 rounded-2xl border border-indigo-200 p-5 dark:border-indigo-900 sm:p-6">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-950">
                <Wallet
                  size={23}
                  className="text-indigo-600"
                />
              </div>
  
              <div>
                <h2 className="font-bold">
                  Pay with TRBC
                </h2>
  
                <p className="mt-1 text-sm leading-5 text-gray-500 dark:text-gray-300">
                  Use your purchased, rewarded, or earned Tribe
                  Coins. No card payment or bank transfer is
                  available for this checkout.
                </p>
              </div>
            </div>
  
            {quoteLoading && !quote ? (
              <div className="mt-6 flex items-center gap-2 text-sm text-gray-500 dark:text-gray-300">
                <Loader2
                  size={18}
                  className="animate-spin"
                />
                Calculating required TRBC...
              </div>
            ) : quote ? (
              <>
                <div className="mt-6 space-y-4 rounded-2xl bg-gray-50 p-4 dark:bg-gray-700">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-sm text-gray-500 dark:text-gray-300">
                      Listed price
                    </span>
  
                    <span className="font-semibold">
                      {formatFiat(
                        quote.price,
                        quote.price_currency
                      )}
                    </span>
                  </div>
  
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-sm text-gray-500 dark:text-gray-300">
                      USD equivalent
                    </span>
  
                    <span className="font-semibold">
                      {Number.isFinite(
                        Number(quote.price_usd)
                      )
                        ? `$${Number(
                            quote.price_usd
                          ).toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}`
                        : "Unavailable"}
                    </span>
                  </div>
  
                  <div className="flex items-center justify-between gap-4 border-t border-gray-200 pt-4 dark:border-gray-600">
                    <span className="text-sm font-semibold">
                      TRBC required
                    </span>
  
                    <span className="text-xl font-extrabold text-indigo-600 dark:text-indigo-400">
                      {formatTRBC(quote.required_trbc)}
                    </span>
                  </div>
                </div>
  
                <div className="mt-5 rounded-2xl border border-gray-200 p-4 dark:border-gray-600">
                  <h3 className="font-semibold">
                    Your Tribe Coin balance
                  </h3>
  
                  <div className="mt-4 space-y-3">
                    <div className="flex justify-between gap-3 text-sm">
                      <span className="text-gray-500 dark:text-gray-300">
                        Purchased TRBC
                      </span>
                      <span className="font-medium">
                        {formatTRBC(
                          quote.purchased_balance
                        )}
                      </span>
                    </div>
  
                    <div className="flex justify-between gap-3 text-sm">
                      <span className="text-gray-500 dark:text-gray-300">
                        Reward TRBC
                      </span>
                      <span className="font-medium">
                        {formatTRBC(quote.reward_balance)}
                      </span>
                    </div>
  
                    <div className="flex justify-between gap-3 text-sm">
                      <span className="text-gray-500 dark:text-gray-300">
                        Earnings TRBC
                      </span>
                      <span className="font-medium">
                        {formatTRBC(
                          quote.earnings_balance
                        )}
                      </span>
                    </div>
  
                    <div className="flex justify-between gap-3 border-t border-gray-200 pt-3 dark:border-gray-600">
                      <span className="font-bold">
                        Total balance
                      </span>
                      <span className="font-extrabold">
                        {formatTRBC(quote.total_balance)}
                      </span>
                    </div>
                  </div>
                </div>
  
                {quote.already_purchased ? (
                  <div className="mt-5 rounded-xl bg-green-50 p-4 dark:bg-green-950/30">
                    <p className="text-sm leading-5 text-green-800 dark:text-green-300">
                      You have already purchased this premium
                      content.
                    </p>
  
                    <button
                      type="button"
                      onClick={() =>
                        replace(
                          `/main/premium/creator/detail/${premium.id}`
                        )
                      }
                      className="mt-3 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
                    >
                      View premium content
                    </button>
                  </div>
                ) : quote.sufficient_balance ? (
                  <div className="mt-5 rounded-xl bg-green-50 p-4 dark:bg-green-950/30">
                    <p className="text-sm leading-5 text-green-800 dark:text-green-300">
                      Your balance is sufficient. Tribe will
                      deduct purchased TRBC first, followed by
                      reward TRBC and then earnings TRBC.
                    </p>
                  </div>
                ) : (
                  <div className="mt-5 rounded-xl bg-amber-50 p-4 dark:bg-amber-950/30">
                    <p className="text-sm leading-5 text-amber-800 dark:text-amber-300">
                      Insufficient TRBC. You need{" "}
                      {formatTRBC(quote.required_trbc)}, but
                      your current balance is{" "}
                      {formatTRBC(quote.total_balance)}.
                    </p>
    
                    <button
                      type="button"
                      onClick={() => replace("/main/coins/buy")}
                      className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
                      >
                      <Coins size={18} />
                      Buy TRBC
                    </button>
                  </div>
                )}
  
                {!quote.already_purchased && (
                  <button
                    type="button"
                    disabled={
                      processing ||
                      quoteLoading ||
                      !quote.sufficient_balance
                    }
                    onClick={handleTRBCPayment}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {processing ? (
                      <>
                        <Loader2
                          size={18}
                          className="animate-spin"
                        />
                        Processing TRBC payment...
                      </>
                    ) : !quote.sufficient_balance ? (
                      "Insufficient TRBC balance"
                    ) : (
                      `Pay ${formatTRBC(
                        quote.required_trbc
                      )}`
                    )}
                  </button>
                )}
              </>
            ) : (
              <div className="mt-5 rounded-xl bg-amber-50 p-4 dark:bg-amber-950/30">
                <p className="text-sm text-amber-800 dark:text-amber-300">
                  Unable to calculate your TRBC quote.
                </p>
  
                <button
                  type="button"
                  disabled={quoteLoading}
                  onClick={() =>
                    loadQuote().catch((err) => {
                      setPaymentError(
                        err instanceof Error
                          ? err.message
                          : "Unable to load the TRBC quote."
                      );
                    })
                  }
                  className="mt-3 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {quoteLoading ? "Retrying..." : "Retry"}
                </button>
              </div>
            )}
          </section>
  
          {(error || paymentError) && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
            >
              {paymentError || error}
            </div>
          )}
  
          <div className="mt-6 flex items-start gap-3 rounded-xl bg-green-50 p-4 dark:bg-green-950/30">
            <ShieldCheck
              size={21}
              className="mt-0.5 shrink-0 text-green-600"
            />
  
            <p className="text-sm leading-5 text-green-800 dark:text-green-300">
              Tribe validates the price and your available
              balance on the server before completing the
              purchase. The creator receives the full TRBC
              purchase amount, with no platform commission.
            </p>
          </div>
        </div>
      </section>
    </div>
  </main>
  
  );
}