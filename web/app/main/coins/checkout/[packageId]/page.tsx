"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  Loader2,
  ShieldCheck,
  Wallet,
} from "lucide-react";

import { useNavigation } from "@/utils/useNavigation";

import type {
  MonetizationCurrency,
  TribeCoinPurchasePackage,
  TribeCoinPurchaseVerifyResponse,
} from "@/utils/monetization/types/monetization";

import {
  getTribeCoinPackages,
  createTribeCoinPurchase,
  createTribeCoinTransfer,
  verifyTribeCoinPurchase,
} from "@/utils/monetization/services/monetization";

type PaymentMethod = "card" | "transfer";

interface TransferDetails {
  bank_name: string;
  account_name: string;
  account_number: string;
  amount: string | number;
  currency: string;
  transfer_reference: string;
  expires_at?: string | null;
}

export default function TribeCoinCheckoutPage() {
  const { back, push } = useNavigation();
  const params = useParams<{ packageId: string }>();
  const searchParams = useSearchParams();
  const packageId = params.packageId;
  
  const [packages, setPackages] = useState<TribeCoinPurchasePackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [transferPurchaseId, setTransferPurchaseId] =
    useState<number | null>(null);
  
  const [verifying, setVerifying] = useState(false);
  
  const [paymentSuccess, setPaymentSuccess] =
    useState(false);
  
  const [verifiedPurchase, setVerifiedPurchase] =
    useState<TribeCoinPurchaseVerifyResponse | null>(null);
  
  const verificationStarted = useRef(false);
  
  useEffect(() => {
    let cancelled = false;
  
    async function loadPackages() {
      setLoading(true);
      setError(null);
  
      try {
        const response = await getTribeCoinPackages();
  
        if (!cancelled) {
          setPackages(response.packages);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load Tribe Coin packages."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
  
    loadPackages();
  
    return () => {
      cancelled = true;
    };
  }, []);
  
  const selectedPackage =
    packages.find((item) => item.id === packageId) ?? null;

  const currencyParam =
  searchParams.get("currency") as MonetizationCurrency | null;
  const paymentCurrency = currencyParam ?? "NGN";
  const [paymentMethod, setPaymentMethod] =
  useState<PaymentMethod>("card");

  const [processing, setProcessing] = useState(false);

  const [transfer, setTransfer] =
    useState<TransferDetails | null>(null);

  const amount = Number(
    selectedPackage?.reference_price ?? 0
  );
  
  const currency =
    selectedPackage?.reference_currency ?? "USD";

  const formattedAmount = useMemo(() => {
    if (!Number.isFinite(amount)) {
      return `${currency} 0`;
    }

    try {
      return new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency,
        maximumFractionDigits: 2,
      }).format(amount);
    } catch {
      return `${currency} ${amount.toLocaleString()}`;
    }
  }, [amount, currency]);
  
  useEffect(() => {
    if (paymentCurrency !== "NGN") {
      setPaymentMethod("card");
      setTransfer(null);
      setError(null);
    }
  }, [paymentCurrency]);
  
  useEffect(() => {
    const transactionId =
      searchParams.get("transaction_id");
  
    const purchaseIdParam =
      searchParams.get("purchase_id");
  
    const paymentStatus =
      searchParams.get("status");
  
    if (!transactionId || verificationStarted.current) {
      return;
    }
  
    if (
      paymentStatus &&
      paymentStatus.toLowerCase() !== "successful"
    ) {
      setError("Your card payment was not successful.");
      return;
    }
  
    let purchaseId = Number(purchaseIdParam);
  
    // Recover the purchase ID if the redirect does not include it.
    if (!purchaseId || !Number.isInteger(purchaseId)) {
      const storedPurchases = Object.keys(sessionStorage).filter(
        (key) => key.startsWith("tribe_coin_purchase_")
      );
  
      if (storedPurchases.length > 0) {
        const stored = sessionStorage.getItem(
          storedPurchases[storedPurchases.length - 1]
        );
  
        if (stored) {
          try {
            purchaseId = JSON.parse(stored).purchase_id;
          } catch {
            purchaseId = 0;
          }
        }
      }
    }
  
    if (!purchaseId || !Number.isInteger(purchaseId)) {
      setError(
        "Unable to identify your purchase. Please contact support."
      );
      return;
    }
  
    verificationStarted.current = true;
  
    async function verifyReturnedPayment() {
      const result = await verifyPurchase(
        purchaseId,
        transactionId ?? undefined
      );
  
      if (result) {
        sessionStorage.removeItem(
          `tribe_coin_purchase_${purchaseId}`
        );
      }
    }
  
    verifyReturnedPayment();
  
    // Remove payment callback parameters from the URL.
    const cleanUrl = new URL(window.location.href);
  
    cleanUrl.searchParams.delete("transaction_id");
    cleanUrl.searchParams.delete("tx_ref");
    cleanUrl.searchParams.delete("status");
    cleanUrl.searchParams.delete("purchase_id");
  
    window.history.replaceState(
      {},
      "",
      cleanUrl.toString()
    );
  }, [searchParams]);

  async function verifyPurchase(
    purchaseId: number,
    transactionId?: string | number
  ) {
    if (verifying) return;
  
    setVerifying(true);
    setError(null);
  
    try {
      const result = await verifyTribeCoinPurchase({
        purchase_id: purchaseId,
        ...(transactionId !== undefined
          ? { transaction_id: transactionId }
          : {}),
      });
  
      if (!result.success) {
        throw new Error(
          "Payment has not been confirmed yet. Please try again."
        );
      }
  
      if (result.purchase.status !== "completed") {
        throw new Error(
          "Payment is still being processed. Please try again shortly."
        );
      }
  
      setVerifiedPurchase(result);
      setPaymentSuccess(true);
  
      return result;
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to verify payment. Please try again."
      );
  
      return null;
    } finally {
      setVerifying(false);
    }
  }
  
  async function handleCardPayment() {
    if (!selectedPackage || processing) return;
  
    setProcessing(true);
    setError(null);
    setPaymentSuccess(false);
  
    try {
      const response = await createTribeCoinPurchase({
        package_id: selectedPackage.id,
        payment_currency: paymentCurrency,
        redirect_url: window.location.href,
      });
  
      if (!response.checkout_url) {
        throw new Error(
          "The payment provider did not return a checkout URL."
        );
      }
  
      // Save purchase information before redirecting.
      sessionStorage.setItem(
        `tribe_coin_purchase_${response.purchase_id}`,
        JSON.stringify({
          purchase_id: response.purchase_id,
          package_id: response.package_id,
        })
      );
  
      const redirectUrl = new URL(response.checkout_url);
  
      window.location.assign(redirectUrl.toString());
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to start card payment."
      );
  
      setProcessing(false);
    }
  }

  const handleBankTransfer = async () => {
    if (paymentCurrency !== "NGN") {
      setError("Bank transfer is only available for NGN payments.");
      return;
    }
  
    if (!selectedPackage) {
      setError("Please select a Tribe Coin package.");
      return;
    }
  
    try {
      setProcessing(true);
      setError("");
      setTransfer(null);
  
      const result = await createTribeCoinTransfer(
        selectedPackage.id
      );
  
      if (!result.success || !result.virtual_account) {
        throw new Error(
          "Unable to generate bank transfer details."
        );
      }
  
      setTransferPurchaseId(result.purchase_id);
      setTransfer({
        bank_name: result.virtual_account.bank_name,
        account_name: result.virtual_account.account_name,
        account_number: result.virtual_account.account_number,
        amount: result.payment_amount,
        currency: result.payment_currency,
        transfer_reference: result.reference,
        expires_at: result.virtual_account.expires_at,
      });
    } catch (err: any) {
      setError(
        err?.message ||
          "Unable to generate bank transfer details. Please try again."
      );
    } finally {
      setProcessing(false);
    }
  };

  async function copyText(value: string) {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      setError(
        "Unable to copy. Please copy the details manually."
      );
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-200 px-4 py-6 text-gray-700 dark:bg-[#090909] dark:text-white">
        <div className="mx-auto flex min-h-[70vh] w-full max-w-2xl items-center justify-center">
          <div className="flex items-center gap-3 text-sm text-gray-500 dark:text-gray-400">
            <Loader2
              size={20}
              className="animate-spin"
            />
            Loading checkout...
          </div>
        </div>
      </main>
    );
  }

  if (!selectedPackage) {
    return (
      <main className="min-h-screen bg-gray-200 px-4 py-6 text-gray-700 dark:bg-[#090909] dark:text-white sm:px-6 lg:px-8">
        <div className="mx-auto w-full max-w-2xl">
          <button
            type="button"
            onClick={back}
            className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
          >
            <ArrowLeft size={18} />
            Back
          </button>

          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-[#111111]">
            <h1 className="text-xl font-bold">
              Package not found
            </h1>

            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              This Tribe Coin package may no longer be available.
            </p>

            {error && (
              <p className="mt-4 text-sm text-red-500">
                {error}
              </p>
            )}

            <button
              type="button"
              onClick={() => push("/main/coins/buy")}
              className="mt-6 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Back to Buy Coins
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-200 px-4 py-6 text-gray-700 dark:bg-[#090909] dark:text-white sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-2xl">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <button
            type="button"
            onClick={back}
            className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
          >
            <ArrowLeft size={18} />
            Back
          </button>
        </div>

        {/* Title */}
        <div className="mb-6">
          <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400">
            Tribe Coins
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight">
            Buy Tribe Coins
          </h1>

          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            Choose how you want to pay for your TRBC.
          </p>
        </div>

        {/* Order summary */}
        <section className="mb-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-[#111111]">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                You are buying
              </p>

              <p className="mt-1 text-xl font-bold">
                {Number(selectedPackage.coins).toLocaleString()} TRBC
              </p>
            </div>

            <div className="text-right">
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Total
              </p>

              <p className="mt-1 text-lg font-bold">
                {formattedAmount}
              </p>
            </div>
          </div>
        </section>

        {/* Payment methods */}
        <section>
          <h2 className="mb-3 text-base font-bold">
            Choose payment method
          </h2>

          <div className="space-y-3">
            {/* Card */}
            <button
              type="button"
              disabled={processing}
              onClick={() => {
                setPaymentMethod("card");
                setTransfer(null);
                setError(null);
              }}
              className={[
                "w-full rounded-2xl border p-4 text-left transition",
                paymentMethod === "card"
                  ? "border-indigo-600 bg-indigo-50 dark:border-indigo-500 dark:bg-indigo-500/10"
                  : "border-gray-200 bg-white hover:border-gray-300 dark:border-gray-800 dark:bg-[#111111] dark:hover:border-gray-700",
                processing
                  ? "cursor-not-allowed opacity-70"
                  : "",
              ].join(" ")}
            >
              <div className="flex items-center gap-4">
                <div
                  className={[
                    "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
                    paymentMethod === "card"
                      ? "bg-indigo-600 text-white"
                      : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300",
                  ].join(" ")}
                >
                  <CreditCard size={21} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    Card
                  </p>

                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    Pay securely with your debit or credit card
                  </p>
                </div>

                <ChevronRight
                  size={19}
                  className="shrink-0 text-gray-400"
                />
              </div>
            </button>

            {/* Bank transfer */}
            {paymentCurrency === "NGN" && (
              <button
                type="button"
                disabled={processing}
                onClick={() => {
                  setPaymentMethod("transfer");
                  setError(null);
                }}
                className={[
                  "w-full rounded-2xl border p-4 text-left transition",
                  paymentMethod === "transfer"
                    ? "border-indigo-600 bg-indigo-50 dark:border-indigo-500 dark:bg-indigo-500/10"
                    : "border-gray-200 bg-white hover:border-gray-300 dark:border-gray-800 dark:bg-[#111111] dark:hover:border-gray-700",
                  processing
                    ? "cursor-not-allowed opacity-70"
                    : "",
                ].join(" ")}
              >
                <div className="flex items-center gap-4">
                  <div
                    className={[
                      "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
                      paymentMethod === "transfer"
                        ? "bg-indigo-600 text-white"
                        : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300",
                    ].join(" ")}
                  >
                    <Building2 size={21} />
                  </div>
  
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      Bank Transfer
                    </p>
  
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      Transfer directly from your bank
                    </p>
                  </div>
  
                  <ChevronRight
                    size={19}
                    className="shrink-0 text-gray-400"
                  />
                </div>
              </button>
            )}
          </div>
        </section>

        {/* Selected payment method */}
        <section className="mt-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-[#111111]">
          {paymentMethod === "card" ? (
            <>
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
                  <CreditCard size={20} />
                </div>

                <div>
                  <h2 className="font-bold">
                    Pay with card
                  </h2>

                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    You will be redirected to a secure payment page
                    where you can enter your card details.
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-start gap-3 rounded-xl bg-gray-50 p-4 dark:bg-gray-900">
                <ShieldCheck
                  size={19}
                  className="mt-0.5 shrink-0 text-green-600"
                />

                <p className="text-xs leading-5 text-gray-600 dark:text-gray-400">
                  Your card details are entered directly on the
                  payment provider's secure checkout. Tribe does not
                  store your card number or CVV.
                </p>
              </div>

              <button
                type="button"
                disabled={processing}
                onClick={handleCardPayment}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {processing ? (
                  <>
                    <Loader2
                      size={18}
                      className="animate-spin"
                    />
                    Starting payment...
                  </>
                ) : (
                  <>
                    <CreditCard size={18} />
                    Pay {formattedAmount}
                  </>
                )}
              </button>
            </>
          ) : (
            <>
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
                  <Wallet size={20} />
                </div>

                <div>
                  <h2 className="font-bold">
                    Bank Transfer
                  </h2>

                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    Generate your transfer details and pay from
                    your bank.
                  </p>
                </div>
              </div>

              {!transfer ? (
                <button
                  type="button"
                  disabled={processing}
                  onClick={handleBankTransfer}
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {processing ? (
                    <>
                      <Loader2
                        size={18}
                        className="animate-spin"
                      />
                      Generating account...
                    </>
                  ) : (
                    <>
                      <Building2 size={18} />
                      Generate Transfer Details
                    </>
                  )}
                </button>
              ) : (
                <div className="mt-5 space-y-4">
                  <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-500/20 dark:bg-indigo-500/10">
                    <div className="flex items-center gap-2">
                      <CheckCircle2
                        size={18}
                        className="text-green-600"
                      />

                      <p className="text-sm font-semibold">
                        Transfer account generated
                      </p>
                    </div>

                    <p className="mt-2 text-xs leading-5 text-gray-600 dark:text-gray-400">
                      Transfer exactly the amount shown below using
                      the generated account details.
                    </p>
                  </div>

                  <TransferRow
                    label="Bank"
                    value={transfer.bank_name}
                    onCopy={() =>
                      copyText(transfer.bank_name)
                    }
                  />

                  <TransferRow
                    label="Account name"
                    value={transfer.account_name}
                    onCopy={() =>
                      copyText(transfer.account_name)
                    }
                  />

                  <TransferRow
                    label="Account number"
                    value={transfer.account_number}
                    onCopy={() =>
                      copyText(transfer.account_number)
                    }
                  />

                  <TransferRow
                    label="Amount"
                    value={`${transfer.currency} ${Number(
                      transfer.amount
                    ).toLocaleString()}`}
                    onCopy={() =>
                      copyText(String(transfer.amount))
                    }
                  />

                  <TransferRow
                    label="Transfer reference"
                    value={transfer.transfer_reference}
                    onCopy={() =>
                      copyText(
                        transfer.transfer_reference
                      )
                    }
                  />

                  {transfer.expires_at && (
                    <div className="rounded-xl bg-yellow-50 p-3 text-xs text-yellow-800 dark:bg-yellow-500/10 dark:text-yellow-300">
                      This transfer account expires at{" "}
                      {new Date(
                        transfer.expires_at
                      ).toLocaleString()}
                      .
                    </div>
                  )}

                  <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-900">
                    <p className="text-xs leading-5 text-gray-600 dark:text-gray-400">
                      Your TRBC will be credited after the payment
                      provider confirms the transfer. Do not rely
                      on the frontend alone to confirm payment.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={verifying || paymentSuccess}
                    onClick={() => {
                      if (transferPurchaseId) {
                        verifyPurchase(transferPurchaseId);
                      }
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {verifying ? (
                      <>
                        <Loader2 size={18} className="animate-spin" />
                        Verifying transfer...
                      </>
                    ) : paymentSuccess ? (
                      <>
                        <CheckCircle2 size={18} />
                        Transfer verified
                      </>
                    ) : (
                      <>
                        <ShieldCheck size={18} />
                        Verify Transfer
                      </>
                    )}
                  </button>
                </div>
              )}
            </>
          )}
        </section>

        {/* Error */}
        {error && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-500"
          >
            {error}
          </div>
        )}
  
        {paymentSuccess && verifiedPurchase && (
          <div
            role="status"
            className="mt-5 rounded-xl border border-green-500/20 bg-green-500/10 p-4"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2
                size={22}
                className="shrink-0 text-green-600"
              />
        
              <h3 className="font-bold text-green-700 dark:text-green-400">
                Payment successful!
              </h3>
            </div>
        
            <p className="mt-2 text-sm text-green-700 dark:text-green-400">
              Your payment has been verified and{" "}
              {Number(
                verifiedPurchase.purchase.coins
              ).toLocaleString()}{" "}
              TRBC has been credited to your wallet.
            </p>
        
            <p className="mt-2 text-xs text-green-700/80 dark:text-green-400/80">
              Updated purchased balance:{" "}
              {Number(
                verifiedPurchase.balance.purchased
              ).toLocaleString()} TRBC
            </p>
        
            <button
              type="button"
              onClick={() => push("/main/coins")}
              className="mt-4 rounded-xl bg-green-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-700"
            >
              View My Wallet
            </button>
          </div>
        )}

        {/* Security */}
        <div className="mt-5 flex items-start gap-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-[#111111]">
          <ShieldCheck
            size={19}
            className="mt-0.5 shrink-0 text-green-600"
          />

          <p className="text-xs leading-5 text-gray-500 dark:text-gray-400">
            Payments are processed securely. Tribe Coins are only
            credited after your payment has been verified by the
            server.
          </p>
        </div>
      </div>
    </main>
  );
}

function TransferRow({
  label,
  value,
  onCopy,
}: {
  label: string;
  value: string;
  onCopy: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-gray-200 pb-3 last:border-0 last:pb-0 dark:border-gray-700">
      <div className="min-w-0">
        <p className="text-xs text-gray-500 dark:text-gray-400">
          {label}
        </p>

        <p className="break-all font-semibold">
          {value || "—"}
        </p>
      </div>

      <button
        type="button"
        onClick={onCopy}
        className="shrink-0 rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium hover:bg-gray-100 dark:border-gray-600 dark:hover:bg-gray-700"
      >
        Copy
      </button>
    </div>
  );
}