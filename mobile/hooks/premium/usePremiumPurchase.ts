import { useCallback } from "react";

import {
  startPremiumPurchase,
  startPremiumCheckout,
  verifyPremiumPayment,
} from "@/lib/premium/api";

import { usePremiumStore } from "@/stores/premiumStore";

interface UsePremiumPurchaseResult {
  purchase: (premiumId: number) => Promise<void>;
  verify: (
    reference: string,
    transactionId: string
  ) => Promise<boolean>;

  purchaseState:
    | "idle"
    | "creating"
    | "checkout"
    | "verifying"
    | "success"
    | "failed";

  checkout: ReturnType<
    typeof usePremiumStore.getState
  >["checkout"];

  verification: ReturnType<
    typeof usePremiumStore.getState
  >["verification"];

  error: string | null;

  reset: () => void;
}

export function usePremiumPurchase(): UsePremiumPurchaseResult {
  const purchaseState = usePremiumStore(
    (state) => state.purchaseState
  );

  const checkout = usePremiumStore(
    (state) => state.checkout
  );

  const verification = usePremiumStore(
    (state) => state.verification
  );

  const error = usePremiumStore(
    (state) => state.error
  );

  const setPurchaseState = usePremiumStore(
    (state) => state.setPurchaseState
  );

  const setCheckout = usePremiumStore(
    (state) => state.setCheckout
  );

  const setVerification = usePremiumStore(
    (state) => state.setVerification
  );

  const setError = usePremiumStore(
    (state) => state.setError
  );

  const clearPurchase = usePremiumStore(
    (state) => state.clearPurchase
  );

  const purchase = useCallback(
    async (premiumId: number) => {
      setPurchaseState("creating");
      setError(null);
      setCheckout(null);
      setVerification(null);

      try {
        /*
         * Step 1:
         * Create the pending purchase record.
         */
        const purchaseResponse =
          await startPremiumPurchase(
            premiumId
          );

        if (!purchaseResponse.payment_required) {
          throw new Error(
            "Payment is not required for this purchase."
          );
        }

        /*
         * Step 2:
         * Initialize Flutterwave checkout.
         */
        setPurchaseState("checkout");

        const checkout =
          await startPremiumCheckout(
            premiumId,
            purchaseResponse.purchase
              .payment_reference
          );

        setCheckout(checkout);

        /*
         * The UI is now responsible for opening
         * checkout_url.
         *
         * Verification happens only after Flutterwave
         * returns the user to Tribe.
         */
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Unable to start purchase.";

        setError(message);
        setPurchaseState("failed");
      }
    },
    [
      setPurchaseState,
      setError,
      setCheckout,
      setVerification,
    ]
  );

  const verify = useCallback(
    async (
      reference: string,
      transactionId: string
    ): Promise<boolean> => {
      setPurchaseState("verifying");
      setError(null);

      try {
        const result =
          await verifyPremiumPayment(
            reference,
            transactionId
          );

        setVerification(result);

        if (!result.success) {
          setPurchaseState("failed");
          return false;
        }

        setPurchaseState("success");

        return true;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Payment verification failed.";

        setError(message);
        setPurchaseState("failed");

        return false;
      }
    },
    [
      setPurchaseState,
      setError,
      setVerification,
    ]
  );

  return {
    purchase,
    verify,
    purchaseState,
    checkout,
    verification,
    error,
    reset: clearPurchase,
  };
}