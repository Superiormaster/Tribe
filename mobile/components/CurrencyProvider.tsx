import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { DeviceEventEmitter } from "react-native";

import { getCurrencyRates } from "@/lib/currency/currencyService";

import { useNetwork } from "@/components/networkConnection/NetworkContext";

import type {
  CurrencyCode,
  CurrencyContextValue,
  CurrencyRatesResponse,
} from "@/utils/types/currency";

const CurrencyContext = createContext<CurrencyContextValue>({
  rates: null,
  loading: false,
  refreshing: false,
  error: null,
  isAvailable: false,
  isExpired: false,
  refresh: async () => {},
  getRate: () => null,
});

export function CurrencyProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { canCommunicate, isOnline } = useNetwork();
  const fetchingRef = useRef(false);

  const [rates, setRates] =
    useState<CurrencyRatesResponse | null>(null);

  const [loading, setLoading] = useState(false);

  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState<string | null>(null);

  // Track previous connectivity state.
  const previousConnectivity = useRef({
    isOnline,
    canCommunicate,
  });

  /*
   * Fetch currency rates.
   */
  const fetchRates = useCallback(
    async ({
      initial = false,
    }: {
      initial?: boolean;
    } = {}) => {
      if (
        !isOnline ||
        !canCommunicate ||
        fetchingRef.current
      ) {
        return;
      }
  
      fetchingRef.current = true;
  
      if (initial) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }
  
      setError(null);
  
      try {
        const response = await getCurrencyRates();
  
        setRates(response);
  
        if (response.provider_available === false) {
          setError(
            response.message ??
              "Currency rates could not be refreshed."
          );
        }
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load currency rates."
        );
      } finally {
        fetchingRef.current = false;
        setLoading(false);
        setRefreshing(false);
      }
    },
    [isOnline, canCommunicate]
  );

  /*
   * Listen for native network availability events.
   */
  useEffect(() => {
    const subscription = DeviceEventEmitter.addListener(
      "network:available",
      () => {
        if (isOnline && canCommunicate) {
          void fetchRates();
        }
      }
    );

    return () => {
      subscription.remove();
    };
  }, [isOnline, canCommunicate, fetchRates]);

  /*
   * Initial fetch.
   *
   * Wait until internet and backend connectivity
   * are both available.
   */
  useEffect(() => {
    if (!isOnline || !canCommunicate || rates !== null) {
      return;
    }

    void fetchRates({
      initial: true,
    });
  }, [isOnline, canCommunicate, rates, fetchRates]);

  /*
   * Network recovery.
   *
   * Refresh existing currency rates when connectivity
   * changes from unavailable to available.
   */
  useEffect(() => {
    const wasCommunicating =
      previousConnectivity.current.canCommunicate;

    const isNowCommunicating =
      isOnline && canCommunicate;

    if (
      !wasCommunicating &&
      isNowCommunicating &&
      rates !== null
    ) {
      void fetchRates();
    }

    previousConnectivity.current = {
      isOnline,
      canCommunicate,
    };
  }, [isOnline, canCommunicate, rates, fetchRates]);

  /*
   * Listen for currency rate expiration.
   */
  useEffect(() => {
    if (!rates?.expires_at) {
      return;
    }

    const expiresAt = new Date(rates.expires_at).getTime();

    if (!Number.isFinite(expiresAt)) {
      return;
    }

    const delay = Math.max(expiresAt - Date.now(), 0);

    const timeout = setTimeout(() => {
      if (isOnline && canCommunicate) {
        void fetchRates();
      }
    }, delay + 1000);

    return () => {
      clearTimeout(timeout);
    };
  }, [
    rates?.expires_at,
    isOnline,
    canCommunicate,
    fetchRates,
  ]);

  /*
   * Get exchange rate.
   */
  const getRate = useCallback(
    (currency: CurrencyCode) => {
      if (currency === "NGN") {
        return "1";
      }

      return rates?.rates?.[currency] ?? null;
    },
    [rates]
  );

  /*
   * Context value.
   */
  const value = useMemo(
    () => ({
      rates,
      loading,
      refreshing,
      error,

      isAvailable: Boolean(rates?.available),

      isExpired: Boolean(rates?.expired),

      refresh: async () => {
        await fetchRates();
      },

      getRate,
    }),
    [
      rates,
      loading,
      refreshing,
      error,
      fetchRates,
      getRate,
    ]
  );

  return (
    <CurrencyContext.Provider value={value}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  return useContext(CurrencyContext);
}