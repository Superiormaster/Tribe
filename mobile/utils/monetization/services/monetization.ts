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
  MonetizationDashboardResponse,
  RevenueChartResponse,
  RevenuePeriod,
  ChartMetric,
  RevenueSource,
  MonetizedContent,
  Wallet,
  Transaction,
  TransactionsResponse,
  Payout,
  PayoutsResponse,
  CreatorGoal,
  MonetizationApplicationResponse,
  MonetizationInsight,
  InsightsResponse,
  WithdrawalRequest,
  WithdrawalResponse,
  BankAccount,
  MonetizationSettings,
  MonetizationProgressResponse,

  TribeCoinBalance,
  TribeCoinTransaction,
  CoinConversionRate,
  TribeCoinSpendRequest,
  TribeCoinSpendResponse,
  TribeCoinWithdrawalLimits,
  TribeCoinPackagesResponse,
  TribeCoinPurchaseRequest,
  TribeCoinPurchaseResponse,
  TribeCoinWithdrawalResponse,
  TribeCoinPurchaseVerifyRequest,
  TribeCoinPurchaseVerifyResponse,
} from "@/utils/monetization/types/monetization";

import { normalizePayout } from "@/utils/monetization/types/payout"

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
  return request<TribeCoinBalance>(
    TRIBE_COIN_ENDPOINTS.limit
  );
}

export async function getTribeCoinTransactions(): Promise<
  TribeCoinTransaction[]
> {
  const response = await request<
    TribeCoinTransaction[] | {
      results: TribeCoinTransaction[];
    }
  >(TRIBE_COIN_ENDPOINTS.transactions);

  return Array.isArray(response)
    ? response
    : response.results;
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

export async function withdrawTribeCoins(
  trbcAmount: string
): Promise<TribeCoinWithdrawalResponse> {
  return request<TribeCoinWithdrawalResponse>(
    TRIBE_COIN_ENDPOINTS.withdraw,
    {
      method: "POST",
      data: {
        trbc_amount: trbcAmount,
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

export async function applyForMonetization(): <MonetizationApplicationResponse>{
  return request<MonetizationApplicationResponse>(
    MONETIZATION_ENDPOINTS.apply,
    {
      method: "POST",
    }
  );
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

export async function withdraw(
  payload: WithdrawalRequest
): Promise<WithdrawalResponse> {
  return request<WithdrawalResponse>(
    MONETIZATION_ENDPOINTS.withdraw,
    {
      method: "POST",
      data: {
        amount: payload.amount,
        bank_account_id: payload.bankAccountId,
      },
    }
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

export async function getPayoutById(
  payoutId: string
): Promise<Payout> {
  const response = await apiRequest(
    `/api/wallets/payouts/${payoutId}/`
  );

  return normalizePayout(response as PayoutApiResponse);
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