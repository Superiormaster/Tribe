import { getPremiumAccess } from "@/lib/premium/api";
import type { PremiumAccess } from "@/lib/premium/types";

/**

* Check whether the current authenticated user
* can access a premium product.
  */
  export async function checkPremiumAccess(
  premiumId: number
  ): Promise<PremiumAccess> {
  if (!premiumId) {
  throw new Error("Premium ID is required.");
  }

return getPremiumAccess(premiumId);
}

/**

* Convenience helper when only a boolean is needed.
  */
  export async function hasPremiumAccess(
  premiumId: number
  ): Promise<boolean> {
  const access = await checkPremiumAccess(premiumId);

return access.has_access === true;
}