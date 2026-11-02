import { apiRequest } from "@/utils/api";

import type {
  CreatorPremium,
  CreatorPremiumPurchase,
  PremiumAccess,
  PremiumCheckoutResponse,
  PremiumContentResponse,
  PremiumPaymentVerification,
  StartPremiumPurchaseResponse,
  PremiumPlan,
  TribePremiumTRBCQuote,
  MyPremiumSubscriptionResponse,
  CancelPremiumSubscriptionResponse,
} from "@/lib/premium/types";

/**
 * GET
 * /api/wallets/creator-premium/
 */
export async function getPremiums(): Promise<
  CreatorPremium[]
> {
  const response = await apiRequest(
    "api/wallets/creator-premium/",
    {
      method: "GET",
    }
  );

  return Array.isArray(response)
    ? response
    : response?.results ?? [];
}

export async function addPremiumContent(
  premiumId: number,
  postId: number
) {
  return apiRequest(
    `api/wallets/creator-premium/${premiumId}/content/`,
    {
      method: "POST",
      data: {
        post: postId,
      },
    }
  );
}

export async function getCurrentUserProfile() {
  return apiRequest(
    "api/users/me/",
    {
      method: "GET",
    }
  );
}

export async function getMyPosts(
  username: string,
  page = 1
) {
  return apiRequest(
    `api/users/profile/${encodeURIComponent(username)}/posts/?page=${page}`,
    {
      method: "GET",
    }
  );
}

export async function removePremiumContent(
  premiumId: number,
  itemId: number
) {
  return apiRequest(
    `api/wallets/creator-premium/${premiumId}/content/${itemId}/`,
    {
      method: "DELETE",
    }
  );
}

/**
 * GET
 * /api/wallets/creator-premium/:id/
 */
export async function getPremium(
  premiumId: number
): Promise<CreatorPremium> {
  return apiRequest(
    `api/wallets/creator-premium/${premiumId}/`,
    {
      method: "GET",
    }
  );
}

/**
 * GET
 * /api/wallets/creator-premium/:id/access/
 */
export async function getPremiumAccess(
  premiumId: number
): Promise<PremiumAccess> {
  return apiRequest(
    `api/wallets/creator-premium/${premiumId}/access/`,
    {
      method: "GET",
    }
  );
}

/**
 * POST
 * /api/wallets/creator-premium/purchase/
 *
 * Creates the pending purchase record.
 */
export async function startPremiumPurchase(
  premiumId: number
): Promise<StartPremiumPurchaseResponse> {
  return apiRequest(
    "api/wallets/creator-premium/purchase/",
    {
      method: "POST",
      data: {
        premium_id: premiumId,
      },
    }
  );
}

export async function getCreatorPremiumPurchases() {
  return apiRequest(
    "api/wallets/creator-premium/purchases/",
    {
      method: "GET",
    }
  );
}

/**
 * POST
 * /api/wallets/creator-premium/checkout/
 *
 * Initializes the Flutterwave checkout.
 */
export async function startPremiumCheckout(
  premiumId: number,
  paymentReference: string
): Promise<PremiumCheckoutResponse> {
  return apiRequest(
    "api/wallets/creator-premium/checkout/",
    {
      method: "POST",
      data: {
        premium_id: premiumId,
        payment_reference: paymentReference,
      },
    }
  );
}

/**
 * POST
 * /api/wallets/payments/verify/
 *
 * Verifies the Flutterwave transaction
 * and fulfils the purchase on the backend.
 */
export async function verifyPremiumPayment(
  reference: string,
  transactionId: string
): Promise<PremiumPaymentVerification> {
  return apiRequest(
    "api/wallets/payments/verify/",
    {
      method: "POST",
      data: {
        reference,
        transaction_id: transactionId,
      },
    }
  );
}

/**
 * GET
 * /api/wallets/creator-premium/mine/
 *
 * Phase 2.
 */
export async function getMyPremiums(): Promise<
  CreatorPremium[]
> {
  const response = await apiRequest(
    "api/wallets/creator-premium/mine/",
    {
      method: "GET",
    }
  );

  return Array.isArray(response)
    ? response
    : response?.results ?? [];
}

/**
 * PATCH
 * /api/wallets/creator-premium/:id/edit/
 *
 * Phase 2.
 */
export async function updateCreatorPremium(
  premiumId: number,
  data: Partial<CreatorPremium>
): Promise<CreatorPremium> {
  return apiRequest(
    `/api/wallets/creator-premium/${premiumId}/edit/`,
    {
      method: "PATCH",
      data: {data},
    }
  );
}

/**
 * POST
 * /api/wallets/creator-premium/:id/publish/
 *
 * Phase 2.
 */
export async function publishCreatorPremium(
  premiumId: number
): Promise<CreatorPremium> {
  return apiRequest(
    `api/wallets/creator-premium/${premiumId}/publish/`,
    {
      method: "POST",
    }
  );
}

/**
 * Protected premium content.
 *
 * IMPORTANT:
 * This endpoint must exist on the Django side before
 * the frontend calls it.
 */
export async function getPremiumContent(
  premiumId: number
): Promise<PremiumContentResponse> {
  return apiRequest(
    `api/wallets/creator-premium/${premiumId}/content/`,
    {
      method: "GET",
    }
  );
}

export async function getPremiumPlans(): Promise<PremiumPlan[]> {
  const response = await apiRequest(
    "api/wallets/premium/plans/",
    {
      method: "GET",
    }
  );

  return Array.isArray(response)
    ? response
    : response?.results ?? [];
}

export async function getMyPremiumSubscription(): Promise<
  MyPremiumSubscriptionResponse
> {
  return apiRequest(
    "api/wallets/premium/subscription/",
    {
      method: "GET",
    }
  );
}

export async function cancelPremiumSubscription(): Promise<
  CancelPremiumSubscriptionResponse
> {
  return apiRequest(
    "api/wallets/premium/subscription/cancel/",
    {
      method: "POST",
    }
  );
}

export async function startTribePremiumCheckout(
  planId: number
): Promise<any> {
  return apiRequest(
    "api/wallets/premium/checkout/",
    {
      method: "POST",
      data: {
        plan_id: planId,
      },
    }
  );
}

export async function getTribePremiumTRBCQuote(
  planId: number
): Promise<TribePremiumTRBCQuote> {
  return apiRequest(
    "api/wallets/premium/trbc-quote/",
    {
      method: "POST",
      data: {
        plan_id: planId,
      },
    }
  );
}