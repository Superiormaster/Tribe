"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  getCurrencyRates,
} from "@/lib/currency/currencyService";

import {
  useNetwork,
} from "@/components/networkConnection/NetworkContext";

import type {
  CurrencyCode,
  CurrencyContextValue,
  CurrencyRatesResponse,
} from "@/utils/types/currency";

const CurrencyContext =
  createContext<CurrencyContextValue>({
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
  const {
    canCommunicate,
    isOnline,
  } = useNetwork();

  const [rates, setRates] =
    useState<CurrencyRatesResponse | null>(null);

  const [loading, setLoading] =
    useState(false);

  const [refreshing, setRefreshing] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const fetchRates =
    useCallback(
      async ({
        initial = false,
      }: {
        initial?: boolean;
      } = {}) => {
        if (!isOnline || !canCommunicate) {
          return;
        }

        if (initial) {
          setLoading(true);
        } else {
          setRefreshing(true);
        }

        setError(null);

        try {
          const response =
            await getCurrencyRates();

          setRates(response);

          if (
            response.provider_available === false
          ) {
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
          setLoading(false);
          setRefreshing(false);
        }
      },
      [
        isOnline,
        canCommunicate,
      ]
    );

  /*
   * Initial fetch.
   *
   * This happens when the application has:
   *
   * 1. Internet
   * 2. Backend connectivity
   */
  useEffect(() => {
    if (!canCommunicate) {
      return;
    }

    if (rates !== null) {
      return;
    }

    void fetchRates({
      initial: true,
    });
  }, [
    canCommunicate,
    rates,
    fetchRates,
  ]);

  /*
   * When the network comes back, ask the backend
   * for the current rates.
   *
   * The backend decides whether its cache is still
   * valid or needs to contact Frankfurter.
   */
  useEffect(() => {
    const handleNetworkAvailable =
      () => {
        if (
          navigator.onLine
        ) {
          void fetchRates();
        }
      };

    window.addEventListener(
      "network:available",
      handleNetworkAvailable
    );

    return () => {
      window.removeEventListener(
        "network:available",
        handleNetworkAvailable
      );
    };
  }, [
    fetchRates,
  ]);

  /*
   * Refresh when the currently known rate
   * reaches its expiration time.
   *
   * The backend remains authoritative.
   */
  useEffect(() => {
    if (
      !rates?.expires_at
    ) {
      return;
    }

    const expiresAt =
      new Date(
        rates.expires_at
      ).getTime();

    const now =
      Date.now();

    const delay =
      Math.max(
        expiresAt - now,
        0
      );

    const timeout =
      window.setTimeout(() => {
        if (
          navigator.onLine
        ) {
          void fetchRates();
        }
      }, delay + 1000);

    return () => {
      window.clearTimeout(
        timeout
      );
    };
  }, [
    rates?.expires_at,
    fetchRates,
  ]);

  const getRate =
    useCallback(
      (
        currency: CurrencyCode
      ) => {
        if (
          currency === "NGN"
        ) {
          return "1";
        }

        return (
          rates?.rates?.[
            currency
          ] ?? null
        );
      },
      [
        rates,
      ]
    );

  const value =
    useMemo(
      () => ({
        rates,

        loading,

        refreshing,

        error,

        isAvailable:
          Boolean(
            rates?.available
          ),

        isExpired:
          Boolean(
            rates?.expired
          ),

        refresh:
          async () => {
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
    <CurrencyContext.Provider
      value={value}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  return useContext(
    CurrencyContext
  );
}