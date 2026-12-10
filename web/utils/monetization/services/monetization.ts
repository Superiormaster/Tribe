import { apiRequest } from "@/utils/api";

import {
  MONETIZATION_ENDPOINTS,
  TRIBE_COIN_ENDPOINTS,
  DEFAULT_REVENUE_PERIOD,
  DEFAULT_CHART_METRIC,
  TRANSACTIONS_PAGE_SIZE,
  PAYOUTS_PAGE_SIZE,
  TOP_CONTENT_LIMIT,
} from "@/utils/monetization/constants/monetization";

import type {
  CurrencyCode,
} from "@/utils/monetization/formatCurrency";

import {
  normalizePayout,
  type PayoutApiResponse,
} from "@/utils/monetization/types/payout";

import type {
  MonetizationDashboardResponse,
  RevenueChartResponse,
  RevenuePeriod,
  ChartMetric,
  RevenueSource,
  MonetizedContent,
  Wallet,
  WithdrawalDetails,
  PendingWithdrawalsResponse,
  Transaction,
  TransactionsResponse,
  Payout,
  PayoutsResponse,
  CreatorGoal,
  MonetizationInsight,
  InsightsResponse,
  MonetizationApplicationResponse,
  TribeCoinWithdrawalLimits,
  WithdrawalRequest,
  WithdrawalResponse,
  BankAccount,
  MonetizationSettings,
  TribeCoinBalance,
  TribeCoinTransaction,
  CoinConversionRate,
  TribeCoinSpendRequest,
  TribeCoinWithdrawalResponse,
  TribeCoinSpendResponse,
  TribeCoinPackagesResponse,
  TribeCoinPurchaseRequest,
  TribeCoinPurchaseResponse,
  TribeCoinPurchaseVerifyRequest,
  TribeCoinPurchaseVerifyResponse,
  TribeCoinTransferResponse,
  MonetizationProgressResponse,
} from "@/utils/monetization/types/monetization";

type ApiResponse<T> = {
  ok: boolean;
  data?: T;
  error?: unknown;
};

async function request<T>(
  endpoint: string,
  options?: {
    method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
    data?: unknown;
  }
): Promise<T> {
  try {
    const response = await apiRequest(endpoint, {
      method: options?.method ?? "GET",
      ...(options?.data !== undefined
        ? { data: options.data }
        : {}),
    });

    return response as T;
  } catch (error: any) {
    console.error(
      "MONETIZATION API ERROR:",
      endpoint,
      error
    );

    if (
      typeof error?.detail === "string"
    ) {
      throw new Error(error.detail);
    }

    if (
      typeof error?.message === "string"
    ) {
      throw new Error(error.message);
    }

    if (
      typeof error === "string"
    ) {
      throw new Error(error);
    }

    throw new Error(
      "Unable to complete monetization request."
    );
  }
}

export async function getTribeCoinBalance(): Promise<TribeCoinBalance> {
  return request<TribeCoinBalance>(
    TRIBE_COIN_ENDPOINTS.balance
  );
}

export async function getTribeCoinWithdrawalLimits(): Promise<TribeCoinWithdrawalLimits> {
  return request<TribeCoinWithdrawalLimits>(
    TRIBE_COIN_ENDPOINTS.limit
  );
}

export interface PaginatedTribeCoinTransactions {
  count: number;
  next: string | null;
  previous: string | null;
  results: TribeCoinTransaction[];
}

export async function getTribeCoinTransactions(
  page = 1,
  pageSize = TRANSACTIONS_PAGE_SIZE,
): Promise<PaginatedTribeCoinTransactions> {
  const response = await request<
    PaginatedTribeCoinTransactions
  >(
    `${TRIBE_COIN_ENDPOINTS.transactions}?page=${page}&page_size=${pageSize}`
  );

  return response;
}

export async function getTribeCoinConversionRates(): Promise<
  CoinConversionRate[]
> {
  const response = await request<
    CoinConversionRate[] | {
      results: CoinConversionRate[];
    }
  >(TRIBE_COIN_ENDPOINTS.conversion);

  return Array.isArray(response)
    ? response
    : response.results;
}

export async function getTribeCoinRewards(): Promise<
  TribeCoinTransaction[]
> {
  const response = await request<
    TribeCoinTransaction[] | {
      results: TribeCoinTransaction[];
    }
  >(TRIBE_COIN_ENDPOINTS.rewards);

  return Array.isArray(response)
    ? response
    : response.results;
}

export async function spendTribeCoins(
  payload: TribeCoinSpendRequest
): Promise<TribeCoinSpendResponse> {
  return request<TribeCoinSpendResponse>(
    TRIBE_COIN_ENDPOINTS.spend,
    {
      method: "POST",
      data: payload,
    }
  );
}

export type TribeCoinWithdrawalBalanceType =
  | "earnings"
  | "reward";

export async function withdrawTribeCoins(
  trbcAmount: string,
  balanceType: TribeCoinWithdrawalBalanceType
): Promise<TribeCoinWithdrawalResponse> {
  return request<TribeCoinWithdrawalResponse>(
    TRIBE_COIN_ENDPOINTS.withdraw,
    {
      method: "POST",
      data: {
        trbc_amount: trbcAmount,
        balance_type: balanceType,
      },
    }
  );
}

export async function createTribeCoinTransfer(
  packageId: string
): Promise<TribeCoinTransferResponse> {
  return request<TribeCoinTransferResponse>(
    TRIBE_COIN_ENDPOINTS.transfer,
    {
      method: "POST",
      data: {
        package_id: packageId,
      },
    }
  );
}

export async function getMonetizationDashboard(
  currency?: string
): Promise<MonetizationDashboardResponse> {
  const query = new URLSearchParams();

  if (currency) {
    query.set("currency", currency);
  }

  const endpoint = query.toString()
    ? `${MONETIZATION_ENDPOINTS.dashboard}?${query.toString()}`
    : MONETIZATION_ENDPOINTS.dashboard;

  return request<MonetizationDashboardResponse>(
    endpoint
  );
}

export async function getMonetizationProgress(): Promise<MonetizationProgressResponse> {
  return request<MonetizationProgressResponse>(
    MONETIZATION_ENDPOINTS.progress
  );
}


export async function applyForMonetization(): Promise <MonetizationApplicationResponse>{
  return request<MonetizationApplicationResponse>(
    MONETIZATION_ENDPOINTS.apply,
    {
      method: "POST",
    }
  );
}

export interface RevenueChartParams {
  period?: RevenuePeriod;
  metric?: ChartMetric;
  currency?: CurrencyCode;
}

export async function getRevenueChart(
  params: RevenueChartParams = {}
): Promise<RevenueChartResponse> {
  const period =
    params.period ?? DEFAULT_REVENUE_PERIOD;

  const metric =
    params.metric ?? DEFAULT_CHART_METRIC;

  const query = new URLSearchParams({
    period,
    metric,
  });

  if (params.currency) {
    query.set(
      "currency",
      params.currency
    );
  }

  return request<RevenueChartResponse>(
    `${MONETIZATION_ENDPOINTS.chart}?${query.toString()}`
  );
}

export async function getRevenueSources(): Promise<RevenueSource[]> {
  const response = await request<
    RevenueSource[] | { results: RevenueSource[] }
  >(MONETIZATION_ENDPOINTS.revenueSources);

  return Array.isArray(response)
    ? response
    : response.results;
}

export interface TopContentParams {
  limit?: number;
  type?: string;
}

export async function getTopContent(
  params: TopContentParams = {}
): Promise<MonetizedContent[]> {
  const query = new URLSearchParams({
    limit: String(params.limit ?? TOP_CONTENT_LIMIT),
  });

  if (params.type) {
    query.set("type", params.type);
  }

  const response = await request<
    MonetizedContent[] | { results: MonetizedContent[] }
  >(
    `${MONETIZATION_ENDPOINTS.topContent}?${query.toString()}`
  );

  return Array.isArray(response)
    ? response
    : response.results;
}

export async function getWallet(): Promise<Wallet> {
  return request<Wallet>(MONETIZATION_ENDPOINTS.wallet);
}

export interface TransactionParams {
  page?: number;
  pageSize?: number;
  status?: string;
  type?: string;
  source?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
  currency?: CurrencyCode;
}

export async function getTransactions(
  params: TransactionParams = {}
): Promise<TransactionsResponse> {
  const query = new URLSearchParams({
    page: String(params.page ?? 1),
    page_size: String(
      params.pageSize ?? TRANSACTIONS_PAGE_SIZE
    ),
  });

  if (params.status) {
    query.set("status", params.status);
  }

  if (params.type) {
    query.set("type", params.type);
  }

  if (params.source) {
    query.set("source", params.source);
  }

  if (params.search) {
    query.set("search", params.search);
  }

  if (params.startDate) {
    query.set("start_date", params.startDate);
  }

  if (params.endDate) {
    query.set("end_date", params.endDate);
  }
  
  if (params.currency) {
    query.set(
      "currency",
      params.currency
    );
  }

  return request<TransactionsResponse>(
    `${MONETIZATION_ENDPOINTS.transactions}?${query.toString()}`
  );
}

export async function getTransaction(
  transactionId: string
): Promise<Transaction> {
  return request<Transaction>(
    `${MONETIZATION_ENDPOINTS.transactions}${transactionId}/`
  );
}

export interface PayoutParams {
  page?: number;
  pageSize?: number;
  status?: string;
}

export async function getPayouts(
  params: PayoutParams = {}
): Promise<PayoutsResponse> {
  const query = new URLSearchParams({
    page: String(params.page ?? 1),
    page_size: String(
      params.pageSize ?? PAYOUTS_PAGE_SIZE
    ),
  });

  if (params.status) {
    query.set(
      "status",
      params.status
    );
  }

  return request<PayoutsResponse>(
    `${MONETIZATION_ENDPOINTS.payouts}?${query.toString()}`
  );
}

export async function getPayoutById(
  payoutId: string
): Promise<Payout> {
  const response = await apiRequest(
    `/api/wallets/payouts/${payoutId}/`
  );

  return normalizePayout(response as PayoutApiResponse);
}

export async function withdraw(
  payload: WithdrawalRequest
): Promise<WithdrawalResponse> {
  const result = await request<{
    detail: string;
    withdrawal: {
      id?: number;
      reference?: string;
      status: string;
      currency: string;
      payout_currency?: string;
      amount?: string | number;
      response_deadline?: string;
      created_at?: string;
    };
  }>(
    MONETIZATION_ENDPOINTS.withdraw,
    {
      method: "POST",
      data: {
        amount: payload.amount,
        bank_account_id: payload.bankAccountId,
        currency: payload.currency,
      },
    }
  );

  return {
    success: true,
    message:
      result.detail ||
      "Your withdrawal request has been submitted successfully.",
    detail: result.detail,
    withdrawal: result.withdrawal,
  };
}

/**

* Retrieve the authenticated user's pending withdrawals.
* 
* GET /api/wallets/withdrawals/pending/
  */
export async function getPendingWithdrawals(): Promise<PendingWithdrawalsResponse> {
  const response = await request<
  | WithdrawalDetails[]
  | {
    results: WithdrawalDetails[];
    count?: number;
    next?: string | null;
    previous?: string | null;
  }>
  (
    MONETIZATION_ENDPOINTS.pendingWithdrawals
  );
  
  if (Array.isArray(response)) {
    return {
      results: response,
      count: response.length,
      next: null,
      previous: null,
    };
  }

  return {
    results: response.results,
    count: response.count ?? response.results.length,
    next: response.next ?? null,
    previous: response.previous ?? null,
  };
}

/**

* Retrieve one withdrawal with its bank account,
* ledger transactions, and audit history.
* 
* GET /api/wallets/withdrawals/<id>/
  */
export async function getWithdrawalById(
  withdrawalId: number | string
): Promise<WithdrawalDetails> {
  const id = String(withdrawalId);

  if (!/^\d+$/.test(id) || Number(id) <= 0) {
    throw new Error("A valid withdrawal ID is required.");
  }
  
  return request<WithdrawalDetails>(
    `${MONETIZATION_ENDPOINTS.withdrawalDetails}${id}/`
  );
}

export async function getBankAccounts(): Promise<BankAccount[]> {
  const response = await request<
    BankAccount[] | { results: BankAccount[] }
  >(
    "/api/wallets/payments/"
  );

  return Array.isArray(response)
    ? response
    : response.results;
}

export async function getCreatorGoal(): Promise<CreatorGoal | null> {
  return request<CreatorGoal | null>(
    MONETIZATION_ENDPOINTS.goals
  );
}

export async function getMonetizationInsights(): Promise<MonetizationInsight[]> {
  const response = await request<
    MonetizationInsight[] | InsightsResponse
  >(MONETIZATION_ENDPOINTS.insights);

  if (Array.isArray(response)) {
    return response;
  }

  return response.insights;
}

export async function getMonetizationSettings(): Promise<MonetizationSettings> {
  return request<MonetizationSettings>(
    MONETIZATION_ENDPOINTS.settings
  );
}

export async function updateMonetizationSettings(
  data: Partial<MonetizationSettings>
): Promise<MonetizationSettings> {
  return request<MonetizationSettings>(
    MONETIZATION_ENDPOINTS.settings,
    {
      method: "PATCH",
      data,
    }
  );
}

export async function getMonetizationOverview(
  currency?: string
): Promise<MonetizationDashboardResponse> {
  return getMonetizationDashboard(currency);
}

export async function getTribeCoinPackages(): Promise<
  TribeCoinPackagesResponse
> {
  return request<TribeCoinPackagesResponse>(
    TRIBE_COIN_ENDPOINTS.packages
  );
}


export async function createTribeCoinPurchase(
  payload: TribeCoinPurchaseRequest
): Promise<TribeCoinPurchaseResponse> {
  return request<TribeCoinPurchaseResponse>(
    TRIBE_COIN_ENDPOINTS.purchase,
    {
      method: "POST",
      data: payload,
    }
  );
}


export async function verifyTribeCoinPurchase(
  payload: TribeCoinPurchaseVerifyRequest
): Promise<TribeCoinPurchaseVerifyResponse> {
  return request<TribeCoinPurchaseVerifyResponse>(
    TRIBE_COIN_ENDPOINTS.verifyPurchase,
    {
      method: "POST",
      data: payload,
    }
  );
}