import {
  useCallback,
  useEffect,
  useState,
} from "react";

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

  trbcQuote: TribePremiumTRBCQuote | null;
  quoteLoading: boolean;

  loadTRBCQuote: (
    planId: number
  ) => Promise<TribePremiumTRBCQuote>;

  error: string | null;

  refreshPlans: () => Promise<void>;
  refreshSubscription: () => Promise<void>;
  refresh: () => Promise<void>;

  startCheckout: (
    planId: number
  ) => Promise<{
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
  }>;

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
    const detail = (error as {
      detail?: unknown;
    }).detail;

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

  const [subscriptionLoading, setSubscriptionLoading] =
    useState(false);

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
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    }
  }, []);

  const refreshSubscription = useCallback(async () => {
    try {
      setSubscriptionLoading(true);
      setError(null);

      const data: MyPremiumSubscriptionResponse =
        await getMyPremiumSubscription();

      setHasPremium(Boolean(data.has_premium));
      setSubscription(data.subscription ?? null);
    } catch (err: unknown) {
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
      } catch (err: unknown) {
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
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
      setSubscriptionLoading(false);
    }
  }, []);

  const startCheckout = useCallback(
    async (planId: number) => {
      try {
        setCheckoutLoading(true);
        setError(null);

        const result = await startTribePremiumCheckout(
          planId
        );

        return result;
      } catch (err: unknown) {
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
    } catch (err: unknown) {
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

    void refresh();
  }, [autoLoad, refresh]);

  return {
    plans,
    subscription,
    hasPremium,

    loading,
    subscriptionLoading,
    checkoutLoading,
    cancelLoading,

    trbcQuote,
    quoteLoading,

    error,

    refreshPlans,
    refreshSubscription,
    refresh,

    loadTRBCQuote,

    startCheckout,
    cancelSubscription,
  };
}

export default useTribePremium;