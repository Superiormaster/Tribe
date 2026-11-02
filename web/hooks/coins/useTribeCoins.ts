"use client";

import { useCallback, useEffect, useState } from "react";

import {
  getTribeCoinBalance,
  getTribeCoinTransactions,
  getTribeCoinConversionRates,
  getTribeCoinRewards,
  spendTribeCoins,
} from "@/utils/monetization/services/monetization";

import type {
  TribeCoinBalance,
  TribeCoinTransaction,
  CoinConversionRate,
  TribeCoinSpendRequest,
} from "@/utils/monetization/types/monetization";

interface UseTribeCoinsReturn {
  balance: TribeCoinBalance | null;
  transactions: TribeCoinTransaction[];
  rewards: TribeCoinTransaction[];
  conversionRates: CoinConversionRate[];

  loading: boolean;
  spending: boolean;

  error: string | null;
  spendError: string | null;

  refresh: () => Promise<void>;

  spend: (
    payload: TribeCoinSpendRequest
  ) => Promise<TribeCoinTransaction[] | null>;

  resetSpendError: () => void;
}

export function useTribeCoins(): UseTribeCoinsReturn {
  const [balance, setBalance] =
    useState<TribeCoinBalance | null>(null);

  const [transactions, setTransactions] =
    useState<TribeCoinTransaction[]>([]);

  const [rewards, setRewards] =
    useState<TribeCoinTransaction[]>([]);

  const [conversionRates, setConversionRates] =
    useState<CoinConversionRate[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [spending, setSpending] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [spendError, setSpendError] =
    useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [
        balanceData,
        transactionsData,
        conversionData,
        rewardsData,
      ] = await Promise.all([
        getTribeCoinBalance(),
        getTribeCoinTransactions(),
        getTribeCoinConversionRates(),
        getTribeCoinRewards(),
      ]);

      setBalance(balanceData);
      setTransactions(transactionsData);
      setConversionRates(conversionData);
      setRewards(rewardsData);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load Tribe Coins."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const spend = useCallback(
    async (
      payload: TribeCoinSpendRequest
    ): Promise<TribeCoinTransaction[] | null> => {
      setSpending(true);
      setSpendError(null);

      try {
        const response =
          await spendTribeCoins(payload);

        await load();

        return response.transactions;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Unable to spend Tribe Coins.";

        setSpendError(message);

        return null;
      } finally {
        setSpending(false);
      }
    },
    [load]
  );

  const resetSpendError = useCallback(() => {
    setSpendError(null);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return {
    balance,
    transactions,
    rewards,
    conversionRates,

    loading,
    spending,

    error,
    spendError,

    refresh: load,

    spend,
    resetSpendError,
  };
}