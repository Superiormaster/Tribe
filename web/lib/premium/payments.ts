import {
startPremiumCheckout,
verifyPremiumPayment,
} from "@/lib/premium/api";

import type {
PremiumCheckoutResponse,
PremiumPaymentVerification,
} from "@/lib/premium/types";

/**

* Initialize Flutterwave checkout for a premium purchase.
* 
* The backend is responsible for creating the actual
* Flutterwave transaction.
  */
  export async function initializePremiumPayment(
  premiumId: number,
  paymentReference: string
  ): Promise<PremiumCheckoutResponse> {
  if (!premiumId) {
  throw new Error("Premium ID is required.");
  }

if (!paymentReference) {
throw new Error("Payment reference is required.");
}

return startPremiumCheckout(
premiumId,
paymentReference
);
}

/**

* Verify a completed Flutterwave payment.
* 
* Verification must always happen through the backend.
* The frontend must never decide that a payment succeeded
* based only on the redirect/callback.
  */
  export async function verifyPremiumPaymentResult(
  reference: string,
  transactionId: string
  ): Promise<PremiumPaymentVerification> {
  if (!reference) {
  throw new Error("Payment reference is required.");
  }

if (!transactionId) {
throw new Error("Transaction ID is required.");
}

return verifyPremiumPayment(
reference,
transactionId
);
}

/**

* Complete the payment initialization flow.
* 
* This only prepares checkout. It does not mark the
* purchase as paid.
  */
  export async function preparePremiumCheckout(
  premiumId: number,
  paymentReference: string
  ): Promise<PremiumCheckoutResponse> {
  const checkout = await initializePremiumPayment(
  premiumId,
  paymentReference
  );

if (!checkout.checkout_url) {
throw new Error("Payment checkout URL was not returned.");
}

return checkout;
}