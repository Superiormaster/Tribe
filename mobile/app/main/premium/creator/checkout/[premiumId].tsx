import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import {
  ArrowLeft,
  CheckCircle2,
  ShieldCheck,
  Store,
  Wallet,
  Coins,
} from "lucide-react-native";

import { useNavigation } from "@/utils/useNavigation";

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

interface CreatorPremiumCheckoutPageProps {
  premiumId?: string | number;
}

function formatTRBC(value: string | number | undefined) {
  const amount = Number(value ?? 0);

  if (!Number.isFinite(amount)) {
    return "0 TRBC";
  }

  return `${amount.toLocaleString("en-US", {
    maximumFractionDigits: 8,
  })} TRBC`;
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

function getErrorMessage(
  err: unknown,
  fallback: string
): string {
  if (err instanceof Error) {
    return err.message;
  }

  if (typeof err === "object" && err !== null) {
    const responseError = err as {
      message?: string;
      detail?: string;
    };

    return (
      responseError.message ||
      responseError.detail ||
      fallback
    );
  }

  return fallback;
}

interface ActionButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: "primary" | "secondary";
  icon?: React.ReactNode;
}

function ActionButton({
  label,
  onPress,
  disabled = false,
  loading = false,
  variant = "primary",
  icon,
}: ActionButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      className={`w-full flex-row items-center justify-center gap-2 rounded-xl px-5 py-3 ${
        variant === "primary"
          ? "bg-indigo-600"
          : "border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800"
      } ${isDisabled ? "opacity-60" : ""}`}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === "primary" ? "#FFFFFF" : "#2563EB"}
        />
      ) : (
        icon
      )}

      <Text
        className={`text-sm font-semibold ${
          variant === "primary"
            ? "text-white"
            : "text-gray-700 dark:text-gray-200"
        }`}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function BalanceRow({
  label,
  value,
  bold = false,
}: {
  label: string;
  value: string;
  bold?: boolean;
}) {
  return (
    <View className="flex-row items-center justify-between gap-3">
      <Text
        className={`flex-1 text-sm ${
          bold
            ? "font-bold text-gray-900 dark:text-white"
            : "text-gray-500 dark:text-gray-300"
        }`}
      >
        {label}
      </Text>

      <Text
        className={`shrink text-right ${
          bold
            ? "font-extrabold text-gray-900 dark:text-white"
            : "font-medium text-gray-800 dark:text-gray-200"
        }`}
      >
        {value}
      </Text>
    </View>
  );
}

export default function CreatorPremiumCheckoutPage({
  premiumId: premiumIdParam,
}: CreatorPremiumCheckoutPageProps) {
  const { back, replace } = useNavigation();

  const premiumId = Number(premiumIdParam);

  const [premium, setPremium] =
    useState<CreatorPremium | null>(null);

  const [quote, setQuote] =
    useState<CreatorPremiumTRBCQuote | null>(null);

  const [loading, setLoading] = useState(true);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [processing, setProcessing] = useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [paymentError, setPaymentError] =
    useState<string | null>(null);

  const [purchaseResult, setPurchaseResult] =
    useState<CreatorPremiumTRBCPurchaseResponse | null>(
      null
    );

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
      } catch (err: unknown) {
        if (!cancelled) {
          setError(
            getErrorMessage(
              err,
              "Unable to load this Creator Premium product."
            )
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
    if (!premium || !quote || processing) return;

    setProcessing(true);
    setPaymentError(null);

    try {
      // Refresh the quote before purchase.
      // The backend still validates the balance and price.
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
        await purchaseCreatorPremiumWithTRBC(
          premium.id
        );

      if (!result?.success) {
        throw new Error(
          result?.detail ||
            "Unable to complete your TRBC purchase."
        );
      }

      setPurchaseResult(result);

      // Refresh the quote after successful purchase.
      // A refresh failure must not undo the purchase result.
      try {
        const refreshedQuote = await loadQuote();
        setQuote(refreshedQuote);
      } catch {
        // Purchase already succeeded.
      }
    } catch (err: unknown) {
      setPaymentError(
        getErrorMessage(
          err,
          "Unable to complete your TRBC purchase."
        )
      );

      // Refresh balance and purchase status after failure.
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
      <View className="flex-1 items-center justify-center bg-gray-50 dark:bg-gray-900">
        <ActivityIndicator
          size="large"
          color="#4F46E5"
        />

        <Text className="mt-4 text-sm text-gray-500 dark:text-gray-400">
          Preparing Creator Premium checkout...
        </Text>
      </View>
    );
  }

  if (!premium) {
    return (
      <ScrollView className="flex-1 bg-gray-50 dark:bg-gray-900">
        <View className="w-full max-w-xl self-center px-4 py-8">
          <Pressable
            onPress={back}
            className="mb-6 flex-row items-center gap-2 self-start"
          >
            <ArrowLeft
              size={18}
              color="#6B7280"
            />

            <Text className="text-sm text-gray-600 dark:text-gray-300">
              Go back
            </Text>
          </Pressable>

          <View className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800">
            <Text className="text-xl font-bold text-gray-600 dark:text-white">
              Unable to open checkout
            </Text>

            <Text className="mt-2 text-sm text-red-500">
              {error ??
                "This premium product could not be found."}
            </Text>
          </View>
        </View>
      </ScrollView>
    );
  }

  // Successful purchase screen
  if (purchaseResult) {
    return (
      <ScrollView className="flex-1 bg-gray-50 dark:bg-gray-900">
        <View className="w-full max-w-xl self-center px-4 py-10">
          <View className="rounded-3xl border border-green-200 bg-white p-6 dark:border-green-900 dark:bg-gray-800">
            <View className="h-16 w-16 items-center justify-center self-center rounded-full bg-green-100 dark:bg-green-950">
              <CheckCircle2
                size={34}
                color="#16A34A"
              />
            </View>

            <Text className="mt-5 text-center text-2xl font-bold text-gray-700 dark:text-white">
              Purchase successful!
            </Text>

            <Text className="mt-3 text-center text-sm leading-6 text-gray-600 dark:text-gray-300">
              You purchased {premium.title} using TRBC.
              Your payment has been recorded by Tribe.
            </Text>

            <View className="mt-6 rounded-2xl bg-gray-50 p-4 dark:bg-gray-700">
              <BalanceRow
                label="Amount paid"
                value={formatTRBC(
                  purchaseResult.trbc_amount
                )}
              />

              <View className="mt-3">
                <BalanceRow
                  label="Creator earnings"
                  value={formatTRBC(
                    purchaseResult.creator_earnings_credited
                  )}
                />
              </View>

              <View className="mt-3 border-t border-gray-200 pt-3 dark:border-gray-600">
                <Text className="text-xs text-gray-500 dark:text-gray-300">
                  Reference
                </Text>

                <Text className="mt-1 break-all text-xs text-gray-600 dark:text-gray-300">
                  {purchaseResult.reference}
                </Text>
              </View>
            </View>

            <View className="mt-6">
              <ActionButton
                label="View premium content"
                onPress={() =>
                  replace(
                    `/main/premium/creator/detail/${premium.id}`
                  )
                }
              />
            </View>
          </View>
        </View>
      </ScrollView>
    );
  }

  return (
    <View className="mb-14 flex-1 bg-gray-50 dark:bg-gray-900">
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-4 py-8"
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-2xl self-center">
          {/* Back button */}
          <Pressable
            onPress={back}
            className="mb-6 flex-row items-center gap-2 self-start rounded-lg border border-gray-200 bg-white px-4 py-2 dark:border-gray-700 dark:bg-gray-800"
          >
            <ArrowLeft
              size={17}
              color="#6B7280"
            />

            <Text className="text-sm font-medium text-gray-700 dark:text-gray-200">
              Back
            </Text>
          </Pressable>

          <View className="overflow-hidden rounded-3xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800">
            {/* Product header */}
            <View className="bg-indigo-600 p-6">
              <View className="mb-4 flex-row items-center gap-2">
                <Store
                  size={19}
                  color="#E0E7FF"
                />

                <Text className="text-sm font-semibold text-indigo-100">
                  Tribe Creator Premium
                </Text>
              </View>

              <Text className="text-2xl font-extrabold text-white">
                Unlock {premium.title}
              </Text>

              <Text className="mt-3 text-sm leading-6 text-indigo-100">
                By {premium.creator_username}
              </Text>

              {!!premium.description && (
                <Text className="mt-3 text-sm leading-6 text-indigo-100">
                  {premium.description}
                </Text>
              )}
            </View>

            <View className="p-5">
              {/* Product price */}
              <View className="rounded-2xl bg-gray-50 p-5 dark:bg-gray-700">
                <Text className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-300">
                  Creator's listed price
                </Text>

                <Text className="mt-2 text-3xl font-extrabold text-gray-900 dark:text-white">
                  {formatFiat(
                    premium.price,
                    premium.currency || "NGN"
                  )}
                </Text>

                <Text className="mt-2 text-sm leading-5 text-gray-500 dark:text-gray-300">
                  The final TRBC amount is calculated by Tribe
                  using the current configured conversion rate.
                </Text>
              </View>

              {/* TRBC payment */}
              <View className="mt-6 rounded-2xl border border-indigo-200 p-5 dark:border-indigo-900">
                <View className="flex-row items-start gap-3">
                  <View className="h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-950">
                    <Wallet
                      size={23}
                      color="#4F46E5"
                    />
                  </View>

                  <View className="flex-1">
                    <Text className="font-bold text-gray-900 dark:text-white">
                      Pay with TRBC
                    </Text>

                    <Text className="mt-1 text-sm leading-5 text-gray-500 dark:text-gray-300">
                      Use your purchased, rewarded, or earned
                      Tribe Coins. No card payment or bank
                      transfer is available for this checkout.
                    </Text>
                  </View>
                </View>

                {/* Quote loading */}
                {quoteLoading && !quote ? (
                  <View className="mt-6 flex-row items-center gap-2">
                    <ActivityIndicator
                      size="small"
                      color="#4F46E5"
                    />

                    <Text className="text-sm text-gray-500 dark:text-gray-300">
                      Calculating required TRBC...
                    </Text>
                  </View>
                ) : quote ? (
                  <>
                    {/* Price breakdown */}
                    <View className="mt-6 rounded-2xl bg-gray-50 p-4 dark:bg-gray-700">
                      <BalanceRow
                        label="Listed price"
                        value={formatFiat(
                          quote.price,
                          quote.price_currency
                        )}
                      />

                      <View className="mt-4">
                        <BalanceRow
                          label="USD equivalent"
                          value={
                            Number.isFinite(
                              Number(quote.price_usd)
                            )
                              ? `$${Number(
                                  quote.price_usd
                                ).toLocaleString("en-US", {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })}`
                              : "Unavailable"
                          }
                        />
                      </View>

                      <View className="mt-4 border-t border-gray-200 pt-4 dark:border-gray-600">
                        <BalanceRow
                          label="TRBC required"
                          value={formatTRBC(
                            quote.required_trbc
                          )}
                          bold
                        />
                      </View>
                    </View>

                    {/* Tribe Coin balance */}
                    <View className="mt-5 rounded-2xl border border-gray-200 p-4 dark:border-gray-600">
                      <Text className="font-semibold text-gray-900 dark:text-white">
                        Your Tribe Coin balance
                      </Text>

                      <View className="mt-4 gap-3">
                        <BalanceRow
                          label="Purchased TRBC"
                          value={formatTRBC(
                            quote.purchased_balance
                          )}
                        />

                        <BalanceRow
                          label="Reward TRBC"
                          value={formatTRBC(
                            quote.reward_balance
                          )}
                        />

                        <BalanceRow
                          label="Earnings TRBC"
                          value={formatTRBC(
                            quote.earnings_balance
                          )}
                        />

                        <View className="border-t border-gray-200 pt-3 dark:border-gray-600">
                          <BalanceRow
                            label="Total balance"
                            value={formatTRBC(
                              quote.total_balance
                            )}
                            bold
                          />
                        </View>
                      </View>
                    </View>

                    {/* Already purchased */}
                    {quote.already_purchased ? (
                      <View className="mt-5 rounded-xl bg-green-50 p-4 dark:bg-green-950/30">
                        <Text className="text-sm leading-5 text-green-800 dark:text-green-300">
                          You have already purchased this
                          premium content.
                        </Text>

                        <View className="mt-3">
                          <ActionButton
                            label="View premium content"
                            onPress={() =>
                              replace(
                                `/main/premium/creator/detail/${premium.id}`
                              )
                            }
                          />
                        </View>
                      </View>
                    ) : quote.sufficient_balance ? (
                      <View className="mt-5 rounded-xl bg-green-50 p-4 dark:bg-green-950/30">
                        <Text className="text-sm leading-5 text-green-800 dark:text-green-300">
                          Your balance is sufficient. Tribe
                          will deduct purchased TRBC first,
                          followed by reward TRBC and then
                          earnings TRBC.
                        </Text>
                      </View>
                    ) : (
                      <View className="mt-5 rounded-xl bg-amber-50 p-4 dark:bg-amber-950/30">
                        <Text className="text-sm leading-5 text-amber-800 dark:text-amber-300">
                          Insufficient TRBC. You need{" "}
                          {formatTRBC(
                            quote.required_trbc
                          )}
                          , but your current balance is{" "}
                          {formatTRBC(
                            quote.total_balance
                          )}
                          .
                        </Text>

                        <View className="mt-4">
                          <ActionButton
                            label="Buy TRBC"
                            icon={
                              <Coins
                                size={18}
                                color="#FFFFFF"
                              />
                            }
                            onPress={() =>
                              replace("/main/coins/buy")
                            }
                          />
                        </View>
                      </View>
                    )}

                    {/* Payment button */}
                    {!quote.already_purchased && (
                      <View className="mt-5">
                        <ActionButton
                          disabled={
                            processing ||
                            quoteLoading ||
                            !quote.sufficient_balance
                          }
                          loading={processing}
                          label={
                            processing
                              ? "Processing TRBC payment..."
                              : !quote.sufficient_balance
                                ? "Insufficient TRBC balance"
                                : `Pay ${formatTRBC(
                                    quote.required_trbc
                                  )}`
                          }
                          onPress={handleTRBCPayment}
                        />
                      </View>
                    )}
                  </>
                ) : (
                  <View className="mt-5 rounded-xl bg-amber-50 p-4 dark:bg-amber-950/30">
                    <Text className="text-sm text-amber-800 dark:text-amber-300">
                      Unable to calculate your TRBC quote.
                    </Text>

                    <View className="mt-3">
                      <ActionButton
                        label={
                          quoteLoading
                            ? "Retrying..."
                            : "Retry"
                        }
                        loading={quoteLoading}
                        disabled={quoteLoading}
                        onPress={() => {
                          loadQuote().catch((err: unknown) => {
                            setPaymentError(
                              getErrorMessage(
                                err,
                                "Unable to load the TRBC quote."
                              )
                            );
                          });
                        }}
                      />
                    </View>
                  </View>
                )}
              </View>

              {/* Error feedback */}
              {(error || paymentError) && (
                <View className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/30">
                  <Text className="text-sm text-red-700 dark:text-red-300">
                    {paymentError || error}
                  </Text>
                </View>
              )}

              {/* Security information */}
              <View className="mt-6 flex-row items-start gap-3 rounded-xl bg-green-50 p-4 dark:bg-green-950/30">
                <ShieldCheck
                  size={21}
                  color="#16A34A"
                />

                <Text className="flex-1 text-sm leading-5 text-green-800 dark:text-green-300">
                  Tribe validates the price and your available
                  balance on the server before completing the
                  purchase. The creator receives the full TRBC
                  purchase amount, with no platform commission.
                </Text>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}