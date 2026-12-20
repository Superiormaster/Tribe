import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import * as ExpoLinking from "expo-linking";

import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  ShieldCheck,
  Wallet,
} from "lucide-react-native";

import * as Clipboard from "expo-clipboard";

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

import AsyncStorage from "@react-native-async-storage/async-storage";
import { useLocalSearchParams } from "expo-router";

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

function getErrorMessage(
  error: unknown,
  fallback: string
): string {
  if (error instanceof Error) {
    return error.message;
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return fallback;
}

export default function TribeCoinCheckoutPage() {
  const { back, push } = useNavigation();
  const {
    packageId,
    currency: routeCurrencyParam,
  } = useLocalSearchParams<{
    packageId?: string | string[];
    currency?: string | string[];
  }>();
  
  const routePackageId = Array.isArray(packageId)
    ? packageId[0]
    : packageId;
  
  const routeCurrency = Array.isArray(routeCurrencyParam)
    ? routeCurrencyParam[0]
    : routeCurrencyParam;
  
  const paymentCurrency: MonetizationCurrency =
    (routeCurrency as MonetizationCurrency) || "NGN";

  const [packages, setPackages] = useState<
    TribeCoinPurchasePackage[]
  >([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("card");

  const [processing, setProcessing] = useState(false);

  const [transfer, setTransfer] =
    useState<TransferDetails | null>(null);
  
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
      } catch (err: unknown) {
        if (!cancelled) {
          setError(
            getErrorMessage(
              err,
              "Unable to load Tribe Coin packages."
            )
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadPackages();

    return () => {
      cancelled = true;
    };
  }, []);

  const validPackageId =
    typeof routePackageId === "string" &&
    routePackageId.trim().length > 0;
  
  const selectedPackage = validPackageId
    ? packages.find(
        (item) =>
          String(item.id).trim() === routePackageId.trim()
      ) ?? null
    : null;

  const amount = Number(
    selectedPackage?.reference_price ?? 0
  );

  const displayCurrency =
    selectedPackage?.reference_currency ?? "USD";

  const formattedAmount = useMemo(() => {
    if (!Number.isFinite(amount)) {
      return `${displayCurrency} 0`;
    }
  
    try {
      return new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency: displayCurrency,
        maximumFractionDigits: 2,
      }).format(amount);
    } catch {
      return `${displayCurrency} ${amount.toLocaleString()}`;
    }
  }, [amount, displayCurrency]);

  useEffect(() => {
    if (paymentCurrency !== "NGN") {
      setPaymentMethod("card");
      setTransfer(null);
      setError(null);
    }
  }, [paymentCurrency]);

  async function verifyPurchase(
    purchaseId: number,
    transactionId?: string | number
  ) {
    if (verifying) return null;
  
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
    } catch (err: unknown) {
      setError(
        getErrorMessage(
          err,
          "Unable to verify payment. Please try again."
        )
      );
  
      return null;
    } finally {
      setVerifying(false);
    }
  }
  
  useEffect(() => {
    let mounted = true;
  
    async function handlePaymentReturn(url: string) {
      const parsed = ExpoLinking.parse(url);
      const params = parsed.queryParams ?? {};
  
      function getParam(
        key: string
      ): string | undefined {
        const value = params[key];
  
        if (Array.isArray(value)) {
          return value[0];
        }
  
        return typeof value === "string"
          ? value
          : undefined;
      }
  
      const transactionId = getParam("transaction_id");
      const purchaseIdParam = getParam("purchase_id");
      const status = getParam("status");
  
      if (!transactionId || verificationStarted.current) {
        return;
      }
  
      if (
        status &&
        status.toLowerCase() !== "successful"
      ) {
        if (mounted) {
          setError("Your card payment was not successful.");
        }
  
        return;
      }
  
      let purchaseId = Number(purchaseIdParam);
  
      if (!Number.isInteger(purchaseId) || purchaseId <= 0) {
        const storedPurchaseId =
          await AsyncStorage.getItem(
            "tribe_coin_pending_purchase"
          );
  
        purchaseId = Number(storedPurchaseId);
      }
  
      if (!Number.isInteger(purchaseId) || purchaseId <= 0) {
        if (mounted) {
          setError(
            "Unable to identify your purchase. Please contact support."
          );
        }
  
        return;
      }
  
      verificationStarted.current = true;
  
      const result = await verifyPurchase(
        purchaseId,
        transactionId
      );
  
      if (result) {
        await AsyncStorage.removeItem(
          "tribe_coin_pending_purchase"
        );
      } else {
        verificationStarted.current = false;
      }
    }
  
    const subscription = Linking.addEventListener(
      "url",
      ({ url }) => {
        void handlePaymentReturn(url);
      }
    );
  
    void Linking.getInitialURL().then((url) => {
      if (url && mounted) {
        void handlePaymentReturn(url);
      }
    });
  
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);
  
  async function handleCardPayment() {
    if (!selectedPackage || processing) return;
  
    setProcessing(true);
    setError(null);
    setPaymentSuccess(false);
    setVerifiedPurchase(null);
  
    try {
      const redirectUrl = ExpoLinking.createURL(
        `/main/coins/checkout/${routePackageId}`,
        {
          queryParams: {
            currency: paymentCurrency,
          },
        }
      );
  
      const response = await createTribeCoinPurchase({
        package_id: selectedPackage.id,
        payment_currency: paymentCurrency,
        redirect_url: redirectUrl,
      });
  
      if (!response.checkout_url) {
        throw new Error(
          "The payment provider did not return a checkout URL."
        );
      }
  
      // Save the purchase ID before opening external checkout.
      await AsyncStorage.setItem(
        "tribe_coin_pending_purchase",
        String(response.purchase_id)
      );
  
      await Linking.openURL(response.checkout_url);
    } catch (err: unknown) {
      setError(
        getErrorMessage(
          err,
          "Unable to start card payment."
        )
      );
  
      setProcessing(false);
    }
  }

  async function handleBankTransfer() {
    if (paymentCurrency !== "NGN") {
      setError(
        "Bank transfer is only available for NGN payments."
      );
      return;
    }

    if (!selectedPackage) {
      setError("Please select a Tribe Coin package.");
      return;
    }

    if (processing) return;

    try {
      setProcessing(true);
      setError(null);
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
        account_number:
          result.virtual_account.account_number,
        amount: result.payment_amount,
        currency: result.payment_currency,
        transfer_reference: result.reference,
        expires_at: result.virtual_account.expires_at,
      });
    } catch (err: unknown) {
      setError(
        getErrorMessage(
          err,
          "Unable to generate bank transfer details. Please try again."
        )
      );
    } finally {
      setProcessing(false);
    }
  }

  async function copyText(value: string) {
    try {
      await Clipboard.setStringAsync(value);
    } catch {
      Alert.alert(
        "Copy failed",
        "Unable to copy. Please copy the details manually."
      );
    }
  }

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-200 px-4 py-6 dark:bg-[#090909]">
        <View className="flex-row items-center gap-3">
          <ActivityIndicator
            size="small"
            color="#6366f1"
          />

          <Text className="text-sm text-gray-500 dark:text-gray-400">
            Loading checkout...
          </Text>
        </View>
      </View>
    );
  }

  if (!selectedPackage) {
    return (
      <ScrollView
        className="flex-1 bg-gray-200 px-4 py-6 dark:bg-[#090909]"
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "center",
        }}
      >
        <View className="w-full max-w-2xl self-center">
          <Pressable
            onPress={back}
            className="mb-6 flex-row items-center gap-2"
          >
            <ArrowLeft size={18} color="#9ca3af" />

            <Text className="text-sm font-medium text-gray-600 dark:text-gray-400">
              Back
            </Text>
          </Pressable>

          <View className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-[#111111]">
            <Text className="text-xl font-bold text-gray-900 dark:text-white">
              Package not found
            </Text>

            <Text className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              This Tribe Coin package may no longer be available.
            </Text>

            {error && (
              <Text className="mt-4 text-sm text-red-500">
                {error}
              </Text>
            )}

            <Pressable
              onPress={() => push("/main/coins/buy")}
              className="mt-6 items-center rounded-xl bg-indigo-600 px-5 py-3"
            >
              <Text className="text-sm font-semibold text-white">
                Back to Buy Coins
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-gray-200 dark:bg-[#090909]"
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingVertical: 24,
        paddingBottom: 48,
      }}
      showsVerticalScrollIndicator={false}
    >
      <View className="w-full max-w-2xl self-center">
        {/* Header */}
        <View className="mb-6">
          <Pressable
            onPress={back}
            className="flex-row items-center gap-2 self-start"
          >
            <ArrowLeft size={18} color="#9ca3af" />

            <Text className="text-sm font-medium text-gray-600 dark:text-gray-400">
              Back
            </Text>
          </Pressable>
        </View>

        {/* Title */}
        <View className="mb-6">
          <Text className="text-sm font-medium text-indigo-600 dark:text-indigo-400">
            Tribe Coins
          </Text>

          <Text className="mt-1 text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
            Buy Tribe Coins
          </Text>

          <Text className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            Choose how you want to pay for your TRBC.
          </Text>
        </View>

        {/* Order summary */}
        <View className="mb-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-[#111111]">
          <View className="flex-row items-center justify-between gap-4">
            <View className="flex-1">
              <Text className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                You are buying
              </Text>

              <Text className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
                {Number(
                  selectedPackage.coins
                ).toLocaleString()}{" "}
                TRBC
              </Text>
            </View>

            <View className="items-end">
              <Text className="text-xs text-gray-500 dark:text-gray-400">
                Total
              </Text>

              <Text className="mt-1 text-lg font-bold text-gray-900 dark:text-white">
                {formattedAmount}
              </Text>
            </View>
          </View>
        </View>

        {/* Payment methods */}
        <View>
          <Text className="mb-3 text-base font-bold text-gray-900 dark:text-white">
            Choose payment method
          </Text>

          <View className="gap-3">
            {/* Card */}
            <Pressable
              disabled={processing}
              onPress={() => {
                setPaymentMethod("card");
                setTransfer(null);
                setError(null);
              }}
              className={`rounded-2xl border p-4 ${
                paymentMethod === "card"
                  ? "border-indigo-600 bg-indigo-50 dark:border-indigo-500 dark:bg-indigo-500/10"
                  : "border-gray-200 bg-white dark:border-gray-800 dark:bg-[#111111]"
              } ${processing ? "opacity-70" : ""}`}
            >
              <View className="flex-row items-center gap-4">
                <View
                  className={`h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                    paymentMethod === "card"
                      ? "bg-indigo-600"
                      : "bg-gray-100 dark:bg-gray-800"
                  }`}
                >
                  <CreditCard
                    size={21}
                    color={
                      paymentMethod === "card"
                        ? "#ffffff"
                        : "#9ca3af"
                    }
                  />
                </View>

                <View className="min-w-0 flex-1">
                  <Text className="font-semibold text-gray-900 dark:text-white">
                    Card
                  </Text>

                  <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    Pay securely with your debit or credit card
                  </Text>
                </View>

                <ChevronRight
                  size={19}
                  color="#9ca3af"
                />
              </View>
            </Pressable>

            {/* Bank transfer */}
            {paymentCurrency === "NGN" && (
              <Pressable
                disabled={processing}
                onPress={() => {
                  setPaymentMethod("transfer");
                  setError(null);
                }}
                className={`rounded-2xl border p-4 ${
                  paymentMethod === "transfer"
                    ? "border-indigo-600 bg-indigo-50 dark:border-indigo-500 dark:bg-indigo-500/10"
                    : "border-gray-200 bg-white dark:border-gray-800 dark:bg-[#111111]"
                } ${processing ? "opacity-70" : ""}`}
              >
                <View className="flex-row items-center gap-4">
                  <View
                    className={`h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                      paymentMethod === "transfer"
                        ? "bg-indigo-600"
                        : "bg-gray-100 dark:bg-gray-800"
                    }`}
                  >
                    <Building2
                      size={21}
                      color={
                        paymentMethod === "transfer"
                          ? "#ffffff"
                          : "#9ca3af"
                      }
                    />
                  </View>

                  <View className="min-w-0 flex-1">
                    <Text className="font-semibold text-gray-900 dark:text-white">
                      Bank Transfer
                    </Text>

                    <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      Transfer directly from your bank
                    </Text>
                  </View>

                  <ChevronRight
                    size={19}
                    color="#9ca3af"
                  />
                </View>
              </Pressable>
            )}
          </View>
        </View>

        {/* Selected payment method */}
        <View className="mt-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-[#111111]">
          {paymentMethod === "card" ? (
            <>
              <View className="flex-row items-start gap-3">
                <View className="h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-500/10">
                  <CreditCard
                    size={20}
                    color="#6366f1"
                  />
                </View>

                <View className="flex-1">
                  <Text className="font-bold text-gray-900 dark:text-white">
                    Pay with card
                  </Text>

                  <Text className="mt-1 text-sm leading-5 text-gray-500 dark:text-gray-400">
                    You will be redirected to a secure payment page
                    where you can enter your card details.
                  </Text>
                </View>
              </View>

              <View className="mt-4 flex-row items-start gap-3 rounded-xl bg-gray-50 p-4 dark:bg-gray-900">
                <ShieldCheck
                  size={19}
                  color="#16a34a"
                />

                <Text className="flex-1 text-xs leading-5 text-gray-600 dark:text-gray-400">
                  Your card details are entered directly on the
                  payment provider's secure checkout. Tribe does not
                  store your card number or CVV.
                </Text>
              </View>

              <Pressable
                disabled={processing}
                onPress={handleCardPayment}
                className={`mt-5 min-h-12 flex-row items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3.5 ${
                  processing ? "opacity-60" : ""
                }`}
              >
                {processing ? (
                  <>
                    <ActivityIndicator
                      size="small"
                      color="#ffffff"
                    />

                    <Text className="text-sm font-semibold text-white">
                      Starting payment...
                    </Text>
                  </>
                ) : (
                  <>
                    <CreditCard
                      size={18}
                      color="#ffffff"
                    />

                    <Text className="text-sm font-semibold text-white">
                      Pay {formattedAmount}
                    </Text>
                  </>
                )}
              </Pressable>
            </>
          ) : (
            <>
              <View className="flex-row items-start gap-3">
                <View className="h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-500/10">
                  <Wallet
                    size={20}
                    color="#6366f1"
                  />
                </View>

                <View className="flex-1">
                  <Text className="font-bold text-gray-900 dark:text-white">
                    Bank Transfer
                  </Text>

                  <Text className="mt-1 text-sm leading-5 text-gray-500 dark:text-gray-400">
                    Generate your transfer details and pay from
                    your bank.
                  </Text>
                </View>
              </View>

              {!transfer ? (
                <Pressable
                  disabled={processing}
                  onPress={handleBankTransfer}
                  className={`mt-5 min-h-12 flex-row items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3.5 ${
                    processing ? "opacity-60" : ""
                  }`}
                >
                  {processing ? (
                    <>
                      <ActivityIndicator
                        size="small"
                        color="#ffffff"
                      />

                      <Text className="text-sm font-semibold text-white">
                        Generating account...
                      </Text>
                    </>
                  ) : (
                    <>
                      <Building2
                        size={18}
                        color="#ffffff"
                      />

                      <Text className="text-sm font-semibold text-white">
                        Generate Transfer Details
                      </Text>
                    </>
                  )}
                </Pressable>
              ) : (
                <View className="mt-5 gap-4">
                  <View className="rounded-xl border border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-500/20 dark:bg-indigo-500/10">
                    <View className="flex-row items-center gap-2">
                      <CheckCircle2
                        size={18}
                        color="#16a34a"
                      />

                      <Text className="flex-1 text-sm font-semibold text-gray-900 dark:text-white">
                        Transfer account generated
                      </Text>
                    </View>

                    <Text className="mt-2 text-xs leading-5 text-gray-600 dark:text-gray-400">
                      Transfer exactly the amount shown below using
                      the generated account details.
                    </Text>
                  </View>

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
                      copyText(transfer.transfer_reference)
                    }
                  />

                  {transfer.expires_at && (
                    <View className="rounded-xl bg-yellow-50 p-3 dark:bg-yellow-500/10">
                      <Text className="text-xs leading-5 text-yellow-800 dark:text-yellow-300">
                        This transfer account expires at{" "}
                        {new Date(
                          transfer.expires_at
                        ).toLocaleString()}
                        .
                      </Text>
                    </View>
                  )}

                  <View className="rounded-xl bg-gray-50 p-4 dark:bg-gray-900">
                    <Text className="text-xs leading-5 text-gray-600 dark:text-gray-400">
                      Your TRBC will be credited after the payment
                      provider confirms the transfer. Do not rely
                      on the frontend alone to confirm payment.
                    </Text>
                  </View>
  
                  <Pressable
                    disabled={verifying || paymentSuccess}
                    onPress={() => {
                      if (transferPurchaseId !== null) {
                        void verifyPurchase(transferPurchaseId);
                      }
                    }}
                    className={`min-h-12 flex-row items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3.5 ${
                      verifying || paymentSuccess ? "opacity-60" : ""
                    }`}
                  >
                    {verifying ? (
                      <>
                        <ActivityIndicator
                          size="small"
                          color="#ffffff"
                        />
                  
                        <Text className="text-sm font-semibold text-white">
                          Verifying transfer...
                        </Text>
                      </>
                    ) : paymentSuccess ? (
                      <>
                        <CheckCircle2
                          size={18}
                          color="#ffffff"
                        />
                  
                        <Text className="text-sm font-semibold text-white">
                          Transfer verified
                        </Text>
                      </>
                    ) : (
                      <>
                        <ShieldCheck
                          size={18}
                          color="#ffffff"
                        />
                  
                        <Text className="text-sm font-semibold text-white">
                          Verify Transfer
                        </Text>
                      </>
                    )}
                  </Pressable>
                </View>
              )}
            </>
          )}
        </View>

        {/* Error */}
        {error && (
          <View className="mt-5 rounded-xl border border-red-500/20 bg-red-500/10 p-4">
            <Text className="text-sm text-red-500">
              {error}
            </Text>
          </View>
        )}
  
        {paymentSuccess && verifiedPurchase && (
          <View
            className="mt-5 rounded-xl border border-green-500/20 bg-green-500/10 p-4"
          >
            <View className="flex-row items-center gap-2">
              <CheckCircle2
                size={22}
                color="#16a34a"
              />
        
              <Text className="font-bold text-green-700 dark:text-green-400">
                Payment successful!
              </Text>
            </View>
        
            <Text className="mt-2 text-sm leading-5 text-green-700 dark:text-green-400">
              Your payment has been verified and{" "}
              {Number(
                verifiedPurchase.purchase.coins
              ).toLocaleString()}{" "}
              TRBC has been credited to your wallet.
            </Text>
        
            <Text className="mt-2 text-xs text-green-700 dark:text-green-400">
              Updated purchased balance:{" "}
              {Number(
                verifiedPurchase.balance.purchased
              ).toLocaleString()} TRBC
            </Text>
        
            <Pressable
              onPress={() => push("/main/coins")}
              className="mt-4 self-start rounded-xl bg-green-600 px-5 py-3"
            >
              <Text className="text-sm font-semibold text-white">
                View My Wallet
              </Text>
            </Pressable>
          </View>
        )}

        {/* Security */}
        <View className="mt-5 flex-row items-start gap-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-[#111111]">
          <ShieldCheck
            size={19}
            color="#16a34a"
          />

          <Text className="flex-1 text-xs leading-5 text-gray-500 dark:text-gray-400">
            Payments are processed securely. Tribe Coins are only
            credited after your payment has been verified by the
            server.
          </Text>
        </View>
      </View>
    </ScrollView>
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
    <View className="flex-row items-center justify-between gap-3 border-b border-gray-200 pb-3 dark:border-gray-700">
      <View className="min-w-0 flex-1">
        <Text className="text-xs text-gray-500 dark:text-gray-400">
          {label}
        </Text>

        <Text
          selectable
          className="font-semibold text-gray-900 dark:text-white"
        >
          {value || "—"}
        </Text>
      </View>

      <Pressable
        onPress={onCopy}
        className="shrink-0 rounded-lg border border-gray-300 px-3 py-2 dark:border-gray-600"
      >
        <Text className="text-xs font-medium text-gray-700 dark:text-gray-200">
          Copy
        </Text>
      </Pressable>
    </View>
  );
}