import {
  useCallback,
  useEffect,
  useState,
} from "react";

import { Linking } from "react-native";

import {
  createTribeCoinPurchase,
  getTribeCoinPackages,
  verifyTribeCoinPurchase,
} from "@/utils/monetization/services/monetization";

import type {
  MonetizationCurrency,
  TribeCoinPackagesResponse,
  TribeCoinPurchasePackage,
  TribeCoinPurchaseResponse,
  TribeCoinPurchaseVerifyResponse,
} from "@/utils/monetization/types/monetization";

interface UseTribeCoinPurchaseOptions {
  paymentCurrency?: MonetizationCurrency;

  redirectUrl: string;

  onPurchaseComplete?: (
    response: TribeCoinPurchaseVerifyResponse
  ) => void;
}

interface UseTribeCoinPurchaseReturn {
  packages: TribeCoinPurchasePackage[];

  loadingPackages: boolean;

  purchasing: boolean;

  verifying: boolean;

  error: string | null;

  purchaseError: string | null;

  verificationError: string | null;

  pendingPurchase:
    | TribeCoinPurchaseResponse
    | null;

  lastPurchase:
    | TribeCoinPurchaseVerifyResponse
    | null;

  loadPackages: () => Promise<void>;

  purchase: (
    packageId: string
  ) => Promise<TribeCoinPurchaseResponse | null>;

  verifyPurchase: (
    transactionId: string | number
  ) => Promise<TribeCoinPurchaseVerifyResponse | null>;

  resetErrors: () => void;
}

export function useTribeCoinPurchase(
  options: UseTribeCoinPurchaseOptions
): UseTribeCoinPurchaseReturn {
  const {
    paymentCurrency = "NGN",
    redirectUrl,
    onPurchaseComplete,
  } = options;

  const [packages, setPackages] =
    useState<TribeCoinPurchasePackage[]>([]);

  const [loadingPackages, setLoadingPackages] =
    useState(true);

  const [purchasing, setPurchasing] =
    useState(false);

  const [verifying, setVerifying] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [purchaseError, setPurchaseError] =
    useState<string | null>(null);

  const [verificationError, setVerificationError] =
    useState<string | null>(null);

  const [pendingPurchase, setPendingPurchase] =
    useState<TribeCoinPurchaseResponse | null>(
      null
    );

  const [lastPurchase, setLastPurchase] =
    useState<TribeCoinPurchaseVerifyResponse | null>(
      null
    );

  const loadPackages = useCallback(
    async () => {
      setLoadingPackages(true);
      setError(null);

      try {
        const response =
          await getTribeCoinPackages();

        setPackages(
          response.packages
        );
      } catch (err: unknown) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load Tribe Coin packages."
        );
      } finally {
        setLoadingPackages(false);
      }
    },
    []
  );

  const purchase = useCallback(
    async (
      packageId: string
    ): Promise<TribeCoinPurchaseResponse | null> => {
      if (!packageId) {
        setPurchaseError(
          "Please select a Tribe Coin package."
        );

        return null;
      }

      setPurchasing(true);
      setPurchaseError(null);
      setVerificationError(null);

      try {
        const response =
          await createTribeCoinPurchase({
            package_id: packageId,

            payment_currency:
              paymentCurrency,

            redirect_url:
              redirectUrl,
          });

        setPendingPurchase(
          response
        );

        /*
         * The API decides the actual price and
         * coin amount.
         *
         * The client only supplies package_id.
         */

        if (response.checkout_url) {
          await Linking.openURL(
            response.checkout_url
          );
        }

        return response;
      } catch (err: unknown) {
        setPurchaseError(
          err instanceof Error
            ? err.message
            : "Unable to start Tribe Coin purchase."
        );

        return null;
      } finally {
        setPurchasing(false);
      }
    },
    [
      paymentCurrency,
      redirectUrl,
    ]
  );

  const verifyPurchase = useCallback(
    async (
      transactionId: string | number
    ): Promise<TribeCoinPurchaseVerifyResponse | null> => {
      if (!pendingPurchase) {
        setVerificationError(
          "No pending Tribe Coin purchase was found."
        );

        return null;
      }

      if (!transactionId) {
        setVerificationError(
          "Payment transaction ID is missing."
        );

        return null;
      }

      setVerifying(true);
      setVerificationError(null);

      try {
        const response =
          await verifyTribeCoinPurchase({
            purchase_id:
              pendingPurchase.purchase_id,

            transaction_id:
              transactionId,
          });

        setLastPurchase(
          response
        );

        /*
         * The purchase is now server-verified.
         */

        if (
          response.success &&
          response.purchase.status ===
            "completed"
        ) {
          setPendingPurchase(null);

          onPurchaseComplete?.(
            response
          );
        }

        return response;
      } catch (err: unknown) {
        setVerificationError(
          err instanceof Error
            ? err.message
            : "Unable to verify Tribe Coin payment."
        );

        return null;
      } finally {
        setVerifying(false);
      }
    },
    [
      pendingPurchase,
      onPurchaseComplete,
    ]
  );

  const resetErrors = useCallback(
    () => {
      setError(null);
      setPurchaseError(null);
      setVerificationError(null);
    },
    []
  );

  useEffect(() => {
    void loadPackages();
  }, [loadPackages]);

  return {
    packages,

    loadingPackages,

    purchasing,

    verifying,

    error,

    purchaseError,

    verificationError,

    pendingPurchase,

    lastPurchase,

    loadPackages,

    purchase,

    verifyPurchase,

    resetErrors,
  };
}

export default useTribeCoinPurchase;