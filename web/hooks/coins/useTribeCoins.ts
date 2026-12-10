"use client";

import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  getTribeCoinBalance,
  getTribeCoinTransactions,
  getTribeCoinConversionRates,
  getTribeCoinRewards,
  spendTribeCoins,
} from "@/utils/monetization/services/monetization";

import {
  TRANSACTIONS_PAGE_SIZE,
} from "@/utils/monetization/constants/monetization";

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

  transactionsPage: number;
  transactionsCount: number;
  transactionsPageSize: number;
  transactionsTotalPages: number;
  transactionsHasNext: boolean;
  transactionsHasPrevious: boolean;

  setTransactionsPage: (page: number) => void;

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

  const [transactionsPage, setTransactionsPageState] =
    useState(1);

  const [transactionsCount, setTransactionsCount] =
    useState(0);

  const [transactionsHasNext, setTransactionsHasNext] =
    useState(false);

  const [transactionsHasPrevious, setTransactionsHasPrevious] =
    useState(false);

  const [loading, setLoading] =
    useState(true);

  const [spending, setSpending] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [spendError, setSpendError] =
    useState<string | null>(null);

  const transactionsTotalPages = Math.ceil(
    transactionsCount / TRANSACTIONS_PAGE_SIZE
  );

  const load = useCallback(
    async (page = transactionsPage) => {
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

          getTribeCoinTransactions(
            page,
            TRANSACTIONS_PAGE_SIZE,
          ),

          getTribeCoinConversionRates(),

          getTribeCoinRewards(),
        ]);

        setBalance(balanceData);

        setTransactions(
          transactionsData.results
        );

        setTransactionsCount(
          transactionsData.count
        );

        setTransactionsHasNext(
          Boolean(transactionsData.next)
        );

        setTransactionsHasPrevious(
          Boolean(transactionsData.previous)
        );

        setTransactionsPageState(page);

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
    },
    [transactionsPage]
  );

  const setTransactionsPage = useCallback(
    (page: number) => {
      if (
        !Number.isSafeInteger(page) ||
        page < 1
      ) {
        return;
      }

      if (
        transactionsTotalPages > 0 &&
        page > transactionsTotalPages
      ) {
        return;
      }

      if (page === transactionsPage) {
        return;
      }

      void load(page);
    },
    [
      load,
      transactionsPage,
      transactionsTotalPages,
    ]
  );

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
    void load(1);
  }, []);

  return {
    balance,

    transactions,
    rewards,
    conversionRates,

    transactionsPage,
    transactionsCount,
    transactionsPageSize: TRANSACTIONS_PAGE_SIZE,
    transactionsTotalPages,
    transactionsHasNext,
    transactionsHasPrevious,

    setTransactionsPage,

    loading,
    spending,

    error,
    spendError,

    refresh: () => load(),

    spend,
    resetSpendError,
  };
}