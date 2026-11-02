import { useCallback, useEffect, useState } from "react";

import {
  cancelPremiumSubscription,
  getMyPremiumSubscription,
  getPremiumPlans,
  startTribePremiumCheckout,
  getTribePremiumTRBCQuote,
} from "@/lib/premium/api";

import type {
  TribePremiumTRBCQuote,
  PremiumPlan,
  PremiumSubscription,
  MyPremiumSubscriptionResponse,
} from "@/lib/premium/types";

interface UseTribePremiumReturn {
  plans: PremiumPlan[];
  subscription: PremiumSubscription | null;
  hasPremium: boolean;

  loading: boolean;
  subscriptionLoading: boolean;
  checkoutLoading: boolean;
  cancelLoading: boolean;

  error: string | null;
  trbcQuote: TribePremiumTRBCQuote | null;
  quoteLoading: boolean;
  
  loadTRBCQuote: (
    planId: number
  ) => Promise<TribePremiumTRBCQuote>;

  refreshPlans: () => Promise<void>;
  refreshSubscription: () => Promise<void>;
  refresh: () => Promise<void>;

  startCheckout: (
    planId: number,
    paymentMethod?: "flutterwave" | "trbc"
  ) => Promise<any>;
  cancelSubscription: () => Promise<void>;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "detail" in error
  ) {
    const detail = (error as { detail?: unknown }).detail;

    if (typeof detail === "string") {
      return detail;
    }
  }

  return "Something went wrong. Please try again.";
}

export function useTribePremium(
  autoLoad = true
): UseTribePremiumReturn {
  const [plans, setPlans] = useState<PremiumPlan[]>([]);
  const [subscription, setSubscription] =
    useState<PremiumSubscription | null>(null);

  const [hasPremium, setHasPremium] = useState(false);
  const [trbcQuote, setTrbcQuote] =
    useState<TribePremiumTRBCQuote | null>(null);
  
  const [quoteLoading, setQuoteLoading] =
    useState(false);

  const [loading, setLoading] = useState(autoLoad);
  const [subscriptionLoading, setSubscriptionLoading] = useState(false);
  const [checkoutLoading, setCheckoutLoading] =
    useState(false);
  const [cancelLoading, setCancelLoading] =
    useState(false);

  const [error, setError] = useState<string | null>(null);

  const refreshPlans = useCallback(async () => {
    try {
      setError(null);

      const data = await getPremiumPlans();

      setPlans(data);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, []);

  /**
   * Load the authenticated user's current
   * Tribe Premium subscription.
   */
  const refreshSubscription = useCallback(async () => {
    try {
      setSubscriptionLoading(true);
      setError(null);

      const data: MyPremiumSubscriptionResponse =
        await getMyPremiumSubscription();

      setHasPremium(Boolean(data.has_premium));
      setSubscription(data.subscription ?? null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubscriptionLoading(false);
    }
  }, []);

  const loadTRBCQuote = useCallback(
    async (planId: number) => {
      try {
        setQuoteLoading(true);
        setError(null);
  
        const result =
          await getTribePremiumTRBCQuote(planId);
  
        setTrbcQuote(result);
  
        return result;
      } catch (err) {
        setTrbcQuote(null);
        setError(getErrorMessage(err));
        throw err;
      } finally {
        setQuoteLoading(false);
      }
    },
    []
  );

  /**
   * Load both plans and subscription.
   */
  const refresh = useCallback(async () => {
    try {
      setLoading(true);
      setSubscriptionLoading(true);
      setError(null);

      const [plansData, subscriptionData] =
        await Promise.all([
          getPremiumPlans(),
          getMyPremiumSubscription(),
        ]);

      setPlans(plansData);

      setHasPremium(
        Boolean(subscriptionData.has_premium)
      );

      setSubscription(
        subscriptionData.subscription ?? null
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
      setSubscriptionLoading(false);
    }
  }, []);

  const startCheckout = useCallback(
    async (
      planId: number,
      paymentMethod: "flutterwave" | "trbc" = "flutterwave"
    ) => {
      try {
        setCheckoutLoading(true);
        setError(null);
  
        const result = await startTribePremiumCheckout(
          planId,
          paymentMethod
        );
  
        return result;
      } catch (err) {
        setError(getErrorMessage(err));
        throw err;
      } finally {
        setCheckoutLoading(false);
      }
    },
    []
  );
  
  const cancelSubscription = useCallback(async () => {
    try {
      setCancelLoading(true);
      setError(null);

      const result =
        await cancelPremiumSubscription();

      setSubscription(result.subscription);

      setHasPremium(
        result.subscription?.status === "active"
      );
    } catch (err) {
      setError(getErrorMessage(err));

      throw err;
    } finally {
      setCancelLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!autoLoad) {
      return;
    }

    refresh();
  }, [autoLoad, refresh]);

  return {
    plans,
    subscription,
    hasPremium,

    loading,
    subscriptionLoading,
    checkoutLoading,
    cancelLoading,

    error,

    refreshPlans,
    refreshSubscription,
    refresh,

    startCheckout,
    cancelSubscription,
  };
}

export default useTribePremium;import { useCallback, useEffect, useState } from "react";

import {
  cancelPremiumSubscription,
  getMyPremiumSubscription,
  getPremiumPlans,
  startTribePremiumCheckout,
} from "@/lib/premium/api";

import type {
  PremiumPlan,
  PremiumSubscription,
  MyPremiumSubscriptionResponse,
} from "@/lib/premium/types";

interface UseTribePremiumReturn {
  plans: PremiumPlan[];
  subscription: PremiumSubscription | null;
  hasPremium: boolean;

  loading: boolean;
  subscriptionLoading: boolean;
  checkoutLoading: boolean;
  cancelLoading: boolean;

  error: string | null;

  refreshPlans: () => Promise<void>;
  refreshSubscription: () => Promise<void>;
  refresh: () => Promise<void>;

  startCheckout: (planId: number) => Promise<any>;
  cancelSubscription: () => Promise<void>;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "detail" in error
  ) {
    const detail = (error as { detail?: unknown }).detail;

    if (typeof detail === "string") {
      return detail;
    }
  }

  return "Something went wrong. Please try again.";
}

export function useTribePremium(
  autoLoad = true
): UseTribePremiumReturn {
  const [plans, setPlans] = useState<PremiumPlan[]>([]);
  const [subscription, setSubscription] =
    useState<PremiumSubscription | null>(null);

  const [hasPremium, setHasPremium] = useState(false);

  const [loading, setLoading] = useState(false);
  const [subscriptionLoading, setSubscriptionLoading] =
    useState(false);
  const [checkoutLoading, setCheckoutLoading] =
    useState(false);
  const [cancelLoading, setCancelLoading] =
    useState(false);

  const [error, setError] = useState<string | null>(null);

  /**
   * Load available Tribe Premium plans.
   *
   * This endpoint is public, so it can be used
   * before authentication as well.
   */
  const refreshPlans = useCallback(async () => {
    try {
      setError(null);

      const data = await getPremiumPlans();

      setPlans(data);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, []);

  /**
   * Load the authenticated user's current
   * Tribe Premium subscription.
   */
  const refreshSubscription = useCallback(async () => {
    try {
      setSubscriptionLoading(true);
      setError(null);

      const data: MyPremiumSubscriptionResponse =
        await getMyPremiumSubscription();

      setHasPremium(Boolean(data.has_premium));
      setSubscription(data.subscription ?? null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubscriptionLoading(false);
    }
  }, []);

  /**
   * Load both plans and subscription.
   */
  const refresh = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const [plansData, subscriptionData] =
        await Promise.all([
          getPremiumPlans(),
          getMyPremiumSubscription(),
        ]);

      setPlans(plansData);

      setHasPremium(
        Boolean(subscriptionData.has_premium)
      );

      setSubscription(
        subscriptionData.subscription ?? null
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Start Flutterwave checkout for a Tribe Premium plan.
   *
   * The backend creates the payment reference
   * and initializes the Flutterwave transaction.
   */
  const startCheckout = useCallback(
    async (planId: number) => {
      try {
        setCheckoutLoading(true);
        setError(null);

        const result =
          await startTribePremiumCheckout(planId);

        return result;
      } catch (err) {
        const message = getErrorMessage(err);

        setError(message);

        throw err;
      } finally {
        setCheckoutLoading(false);
      }
    },
    []
  );

  /**
   * Cancel the current Tribe Premium subscription.
   */
  const cancelSubscription = useCallback(async () => {
    try {
      setCancelLoading(true);
      setError(null);

      const result =
        await cancelPremiumSubscription();

      setSubscription(result.subscription);

      /*
       * The backend currently marks the subscription
       * as cancelled. We therefore derive hasPremium
       * from the returned subscription status rather
       * than assuming cancellation means immediate expiry.
       */
      setHasPremium(
        result.subscription?.status === "active"
      );
    } catch (err) {
      setError(getErrorMessage(err));

      throw err;
    } finally {
      setCancelLoading(false);
    }
  }, []);

  /**
   * Automatically load data when requested.
   *
   * Plans are public, but subscription requires
   * authentication. Therefore, if your app allows
   * this hook to run while logged out, you may want
   * to call refreshPlans() separately on public screens.
   */
  useEffect(() => {
    if (!autoLoad) {
      return;
    }

    refresh();
  }, [autoLoad, refresh]);

  return {
    plans,
    subscription,
    hasPremium,

    loading,
    subscriptionLoading,
    checkoutLoading,
    cancelLoading,

    error,

    refreshPlans,
    refreshSubscription,
    refresh,

    trbcQuote,
    quoteLoading,
    loadTRBCQuote,

    startCheckout,
    cancelSubscription,
  };
}

export default useTribePremium;