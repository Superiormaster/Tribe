import {
startPremiumPurchase,
} from "@/lib/premium/api";

import type {
StartPremiumPurchaseResponse,
} from "@/lib/premium/types";

/**

* Create the pending purchase record for premium content.
* 
* This does NOT grant access.
* Payment must still be initialized and verified by the backend.
  */
  export async function createPremiumPurchase(
  premiumId: number
  ): Promise<StartPremiumPurchaseResponse> {
  if (!premiumId) {
  throw new Error("Premium ID is required.");
  }

return startPremiumPurchase(premiumId);
}

/**

* Start a premium purchase and return the pending purchase.
  */
  export async function preparePremiumPurchase(
  premiumId: number
  ): Promise<StartPremiumPurchaseResponse> {
  const result = await createPremiumPurchase(premiumId);

if (!result.purchase) {
throw new Error("Unable to create premium purchase.");
}

return result;
}