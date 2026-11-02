import { apiRequest } from "@/utils/api";

import type {
  CreatorPremium,
  CreatorPremiumPurchase,
  PremiumAccess,
  PremiumCheckoutResponse,
  PremiumContentResponse,
  TribePremiumTRBCQuote,
  PremiumPaymentVerification,
  StartPremiumPurchaseResponse,
  PremiumPlan,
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
* /api/wallets/creator-premium/trbc-quote/
* 
* Returns the authoritative TRBC price and buyer balances.
  */
export async function getCreatorPremiumTRBCQuote(
  premiumId: number
): Promise<CreatorPremiumTRBCQuote> {
  return apiRequest(
    "api/wallets/creator-premium/trbc-quote/",
    {
      method: "POST",
      data: {
        premium_id: premiumId,
      },
    }
  );
}

/**

* POST
* /api/wallets/creator-premium/purchase-trbc/
* 
* Completes the purchase and transfers TRBC to the creator.
  */
export async function purchaseCreatorPremiumWithTRBC(
  premiumId: number
): Promise<CreatorPremiumTRBCPurchaseResponse> {
  return apiRequest(
    "api/wallets/creator-premium/purchase-trbc/",
    {
      method: "POST",
      data: {
        premium_id: premiumId,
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
    `api/wallets/creator-premium/${premiumId}/edit/`,
    {
      method: "PATCH",
      data: data,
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

export async function getAccessiblePremiumContent(
  premiumId: number
): Promise<PremiumContentResponse> {
  return apiRequest(
    `api/wallets/creator-premium/${premiumId}/view-content/`,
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
): Promise<{
  success: boolean;
  payment_method: "trbc";
  reference: string;
  trbc_amount: string;
  subscription: {
    id: number;
    status: string;
    current_period_start: string;
    current_period_end: string;
  };
}> {
  return apiRequest(
    "api/wallets/premium/checkout/",
    {
    method: "POST",
      data: {
        plan_id: planId,
        payment_method: "trbc",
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

export interface BoostCampaignDelivery {
  id: number;
  status: string;
  budget: string;
  spent: string;
  currency: string;
  superior_campaign_id: string | null;
  reference: string;
  started_at: string | null;
  ends_at: string | null;
  completed_at: string | null;
  remaining_budget: string;
}

export interface BoostCampaign {
  id: number;
  post_id: number;
  post: {
    id: number;
    caption?: string | null;
    content?: string | null;
    content_type?: string | null;
    created_at?: string;
    media?: any[];
    media_files?: any[];
    [key: string]: any;
  };
  objective: string;
  budget: string;
  spent: string;
  currency: string;
  status: string;
  audience: {
    type: string;
    countries: string[];
    tribes: Array<string | number>;
    age_min: number;
    age_max: number;
    gender: string;
  };
  start_date: string;
  end_date: string;
  payment_transaction_id: string | null;
  paid_at: string | null;
  activated_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  delivery: BoostCampaignDelivery | null;
}

export interface MyBoostCampaignsResponse {
  results: BoostCampaign[];
  count: number;
  next_page: number | null;
  previous_page: number | null;
}

export async function getMyBoostCampaigns(
  page = 1,
): Promise<MyBoostCampaignsResponse> {
  return apiRequest(
    `api/advertising/boosts/mine/?page=${page}`,
    {
      method: "GET",
    },
  );
}