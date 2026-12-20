/**
 * Tribe Monetization Types
 *
 * Shared TypeScript contracts for:
 * - Earnings
 * - Wallet
 * - Revenue analytics
 * - Transactions
 * - Payouts
 * - Top content
 * - Creator goals
 * - Monetization insights
 */

export type MonetizationCurrency =
  | "NGN"
  | "USD"
  | "GBP"
  | "EUR";

export type GrowthDirection =
  | "up"
  | "down"
  | "neutral";

export type TribeCoinWithdrawalLimits = {
  currency: string;
  minimum: string;
};

export interface TribeCoinBalance {
  id: number;
  reward_balance: string;
  purchased_balance: string;
  earnings_balance: string;
  total_balance: string;
  withdrawable_balance: string;
  lifetime_rewarded: string;
  lifetime_purchased: string;
  lifetime_earned: string;
  lifetime_spent: string;
  lifetime_withdrawn: string;
  created_at: string;
  updated_at: string;
}

export type TribeCoinTransaction = {
  id: number;

  transaction_type: string;
  transaction_type_display: string;

  source: string;
  source_display: string;
  counterparty_name?: string | null;
  counterparty_username?: string | null;
  gift_message?: string | null;

  balance_type: string;
  balance_type_display: string;

  direction: string;
  direction_display: string;

  amount: string;
  description: string;
  reference: string;

  source_type: string;
  source_id: string;

  metadata: Record<string, unknown>;

  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type CoinConversionRate = {
  id: number;

  currency: string;
  currency_display: string;

  coins: string;
  fiat_amount: string;

  is_active: boolean;

  effective_from: string | null;
  effective_until: string | null;

  created_at: string;
  updated_at: string;
};

export type CoinRewardPool = {
  id: number;

  name: string;

  period_type: string;
  period_type_display: string;

  total_coins: string;
  distributed_coins: string;
  remaining_coins: string;

  status: string;
  status_display: string;

  starts_at: string;
  ends_at: string;
  distributed_at: string | null;

  created_at: string;
};

export type TribeCoinSpendRequest = {
  amount: string | number;
  source: "boost" | "gift" | "premium" | "challenge";
  description?: string;
  metadata?: Record<string, unknown>;
};

export type TribeCoinSpendResponse = {
  transactions: TribeCoinTransaction[];
};

export type TribeCoinWithdrawal = {
  id: number;

  reference: string;

  trbc_amount: string;
  trbc_rate_usd: string;

  usd_amount: string;
  usd_ngn_rate: string;

  wallet_amount: string;
  wallet_currency: MonetizationCurrency;

  status:
    | "pending"
    | "processing"
    | "completed"
    | "failed"
    | "cancelled";

  created_at: string;
  completed_at: string | null;
};

export type TribeCoinWithdrawalResponse = {
  success: boolean;

  message: string;

  withdrawal: TribeCoinWithdrawal;
};

export interface Growth {
  value: number;
  percentage: number;
  direction: GrowthDirection;
  label: string;
}

export interface MonetizationDashboard {
  currency: MonetizationCurrency;

  // Add this:
  monetization?: MonetizationStatus;

  totalEarnings: number;
  availableBalance: number;
  pendingBalance: number;
  lifetimeEarnings: number;
  withdrawnAmount?: number;

  minimumWithdrawal: number;

  todayEarnings: number;
  todayGrowth: number;

  weeklyEarnings: number;
  weeklyGrowth: number;

  monthlyEarnings: number;
  monthlyGrowth: number;

  totalViews: number;
  monetizedViews: number;

  averageRpm: number;

  lastUpdated: string;

  periodLabel?: string;
  previousPeriodEarnings?: number;
  completedTransactions?: number;
  pendingTransactions?: number;

  revenueSources?: RevenueSource[];
  audienceRewards?: AudienceReward[];
  topContent?: MonetizedContent[];
  payouts?: Payout[];
  insights?: MonetizationInsight[];
  goal?: CreatorGoal | null;
}

export interface EarningsOverview {
  totalEarnings: number;
  availableBalance: number;
  pendingBalance: number;
  lifetimeEarnings: number;

  totalEarningsGrowth: number;
  availableBalanceGrowth: number;
  monthlyGrowth: number;

  currency: MonetizationCurrency;
}

export type RevenuePeriod =
  | "1d"
  | "7d"
  | "30d"
  | "3m"
  | "6m"
  | "1y"
  | "all";

export type ChartMetric =
  | "revenue"
  | "views"
  | "rpm"
  | "engagement";

export interface RevenueChartPoint {
  date: string;
  value: number;
  amount: number;
  revenue?: number;
  views?: number;
  rpm?: number;
  engagement?: number;
}

export interface RevenueChartResponse {
  currency: MonetizationCurrency;
  period: RevenuePeriod;
  metric: ChartMetric;
  data: RevenueChartPoint[];

  total: number;
  average: number;
  highest: number;
  lowest: number;

  growth: number;
}

export type RevenueSourceKey =
  | "ads"
  | "subscriptions"
  | "tips"
  | "rewards"
  | "sponsorship"
  | "content"
  | "other";

export interface RevenueSource {
  id?: string;

  key: RevenueSourceKey;
  name: string;
  description?: string;

  amount: number;
  percentage: number;

  previousAmount?: number;
  growth: number;

  currency: MonetizationCurrency;

  enabled: boolean;

  chart?: RevenueChartPoint[];
}

export interface Wallet {
  id?: string;

  currency: MonetizationCurrency;

  availableBalance: number;
  pendingBalance: number;

  totalEarnings: number;
  lifetimeEarnings: number;
  totalWithdrawn: number;

  minimumWithdrawal: number;

  lastPayout?: Payout | null;

  updatedAt: string;
}

export interface BankAccount {
  id: number;

  bank_name: string;
  account_name: string;
  account_number: string;

  // Optional camelCase API aliases
  bankName?: string;
  accountName?: string;
  accountNumber?: string;
  isDefault?: boolean;

  masked_account_number?: string;
  bank_code?: string;

  is_verified: boolean;
  is_default: boolean;

  created_at?: string;
}

export interface WithdrawalRequest {
  amount: number;
  bankAccountId: number;
  currency: MonetizationCurrency;
}

export interface WithdrawalResponse {
  success: boolean;
  message: string;

  detail?: string;

  withdrawal?: {
    id?: number;
    reference?: string;
    status: string;
    currency: string;
    payout_currency?: string;
    amount?: string | number;
    response_deadline?: string;
    created_at?: string;
  };

  transaction?: Transaction;
  payout?: Payout;
  newAvailableBalance?: number;
}

export type WithdrawalStatus =
  | "pending"
  | "under_review"
  | "approved"
  | "processing"
  | "completed"
  | "rejected"
  | "failed"
  | "cancelled";

export type WithdrawalAuditAction =
  | "requested"
  | "review_started"
  | "approved"
  | "rejected"
  | "cancelled"
  | "processing"
  | "completed"
  | "failed";

export interface WithdrawalBankAccount {
  id: number;

  bank_name: string;
  account_name: string;
  account_number: string;
  masked_account_number?: string | null;
  bank_code: string;

  provider: string;
  account_type: string;

  country: string;
  currency: string | null;

  verification_status: string;
  is_verified: boolean;
  is_active: boolean;
  is_default: boolean;

  verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface WithdrawalLedgerTransaction {
  id: number;
  
  reference: string;
  
  transaction_type: string;
  direction: "credit" | "debit";
  
  status:
    | "pending"
    | "completed"
    | "failed"
    | "cancelled"
    | "reversed";
  
  amount: string;
  currency: string;
  description: string;
  
  created_at: string;
  completed_at: string | null;
}

export interface WithdrawalAuditEntry {
  action: WithdrawalAuditAction | string;
  
  previous_status: string;
  new_status: string;
  
  reason: string;
  
  created_at: string;
}

export interface WithdrawalDetails {
  id: number;
  
  reference: string;
  provider_reference: string | null;
  
  amount: string;
  currency: string;
  payout_currency: string;
  
  status: WithdrawalStatus;
  
  failure_reason: string;
  
  response_deadline: string | null;
  
  requested_at: string;
  created_at: string;
  updated_at: string;
  
  approved_at: string | null;
  rejected_at: string | null;
  processed_at: string | null;
  completed_at: string | null;
  requested_amount: string;
  
  bank_account: WithdrawalBankAccount;
  
  transactions: WithdrawalLedgerTransaction[];
  
  audit_history: WithdrawalAuditEntry[];
}

export interface PendingWithdrawalsResponse {
  results: WithdrawalDetails[];
  count: number;
  next: string | null;
  previous: string | null;
}

export type TransactionStatus =
  | "completed"
  | "pending"
  | "processing"
  | "failed"
  | "cancelled";

export type TransactionType =
  | "earning"
  | "withdrawal"
  | "refund"
  | "adjustment"
  | "bonus";

export interface Transaction {
  id: string;

  reference: string;

  type: TransactionType;

  source?: RevenueSourceKey;

  description: string;

  amount: number;

  fee?: number;

  netAmount?: number;

  currency: MonetizationCurrency;

  status: TransactionStatus;

  createdAt: string;

  completedAt?: string | null;

  metadata?: Record<string, unknown>;
}

export interface MonetizationApplicationResponse {
  detail: string;
  status: string;
  applicationSubmittedAt?: string;
}

export interface TransactionsResponse {
  results: Transaction[];

  count: number;

  next?: string | null;

  previous?: string | null;

  available_balance: string;

  currency: MonetizationCurrency;
}

export type PayoutStatus =
  | "completed"
  | "pending"
  | "processing"
  | "failed";

export interface Payout {
  id: string;
  reference: string;

  amount: number;
  currency: MonetizationCurrency;

  fee?: number;
  netAmount?: number;

  status: PayoutStatus;

  bankAccount?: BankAccount | null;

  createdAt: string;
  processedAt?: string | null;
  completedAt?: string | null;
  estimatedArrival?: string | null;

  // Additional payout details
  sourceAmount?: number | null;
  sourceCurrency?: MonetizationCurrency;
  exchangeRate?: number | null;

  provider?: string | null;
  providerReference?: string | null;
  failureReason?: string | null;

  withdrawal?: {
    id?: string | number;
    reference?: string;
    amount?: number;
    currency?: MonetizationCurrency;
    payoutCurrency?: MonetizationCurrency;
    status?: string;
    requestedAt?: string | null;
    processedAt?: string | null;
    completedAt?: string | null;
    bankAccount?: BankAccount | null;
  } | null;
}

export interface PayoutsResponse {
  results: Payout[];

  count: number;

  next?: string | null;

  previous?: string | null;
}

export type MonetizableContentType =
  | "post"
  | "reel"
  | "video"
  | "article"
  | "community";

export interface MonetizedContent {
  id: string;

  type: MonetizableContentType;

  title?: string | null;

  caption?: string | null;

  thumbnailUrl?: string | null;

  createdAt: string;

  views: number;

  likes: number;

  comments: number;

  shares: number;

  engagementRate: number;

  revenue: number;

  rpm: number;

  currency: MonetizationCurrency;

  growth?: number;
}

export interface TopContentResponse {
  results: MonetizedContent[];

  total: number;
}

export type AudienceRewardType =
  | "tip"
  | "gift"
  | "paid_like"
  | "subscription"
  | "coin";

export interface AudienceReward {
  id: string;

  type: AudienceRewardType;

  label: string;

  amount: number;

  count: number;

  percentage: number;

  growth: number;
  createdAt: string;
  description: string;

  currency: MonetizationCurrency;
}

export type GoalPeriod =
  | "monthly"
  | "quarterly"
  | "yearly";

export interface CreatorGoal {
  id: string;

  title: string;

  period: GoalPeriod;

  target: number;

  current: number;

  percentage: number;

  currency: MonetizationCurrency;

  startDate: string;

  endDate: string | null;

  completed: boolean;
}

export type InsightType =
  | "best_posting_time"
  | "highest_paying_tribe"
  | "best_content_type"
  | "best_rpm"
  | "highest_engagement";

export interface MonetizationInsight {
  id: string;

  type: InsightType;

  title: string;

  description: string;

  value?: string | number | null;

  unit?: string | null;

  change?: number | null;

  createdAt?: string;
}

export interface InsightsResponse {
  insights: MonetizationInsight[];
}

export interface TribeMonetization {
  id: string;

  name: string;

  avatarUrl?: string | null;

  members: number;

  views: number;

  engagementRate: number;

  revenue: number;

  rpm: number;

  growth: number;

  currency: MonetizationCurrency;
}

export interface CreatorAnalytics {
  views: number;

  uniqueViewers: number;

  engagementRate: number;

  likes: number;

  comments: number;

  shares: number;

  subscribers: number;

  newSubscribers: number;

  rpm: number;

  revenue: number;

  revenueGrowth: number;

  currency: MonetizationCurrency;
}

export interface MonetizationSettings {
  currency: MonetizationCurrency;

  rewardNotifications: boolean;
  payoutNotifications: boolean;

  monetizationEnabled: boolean;
  adsEnabled: boolean;
  subscriptionsEnabled: boolean;
  tipsEnabled: boolean;
  giftsEnabled: boolean;
  sponsoredPostsEnabled: boolean;
  affiliateEnabled: boolean;
  marketplaceEnabled: boolean;

  payoutCurrency: MonetizationCurrency;
  minimumWithdrawal: number;
}

export interface MonetizationDashboardResponse {
  dashboard: MonetizationDashboard;

  earnings: EarningsOverview;

  wallet: Wallet;

  revenueSources: RevenueSource[];

  chart: RevenueChartResponse;

  topContent: MonetizedContent[];

  monetization: MonetizationStatus;

  audienceRewards: AudienceReward[];

  goal: CreatorGoal | null;

  insights: MonetizationInsight[];

  settings?: MonetizationSettings;
}

export interface MonetizationApiError {
  detail?: string;

  message?: string;

  code?: string;

  errors?: Record<string, string[]>;
}

export interface MonetizationLoadingState {
  dashboard: boolean;
  chart: boolean;
  wallet: boolean;
  transactions: boolean;
  payouts: boolean;
  topContent: boolean;
  insights: boolean;
  withdrawal: boolean;
}

export interface MonetizationErrorState {
  dashboard: string | null;
  chart: string | null;
  wallet: string | null;
  transactions: string | null;
  payouts: string | null;
  topContent: string | null;
  insights: string | null;
  withdrawal: string | null;
}

export interface PaginationMeta {
  count: number;

  next: string | null;

  previous: string | null;
}

export interface MonetizationListResponse<T>
  extends PaginationMeta {
  results: T[];
}

export type TribeCoinPurchasePackage = {
  id: string;
  coins: string;
  reference_currency: "USD";
  reference_price: string;
};

export type TribeCoinPackagesResponse = {
  currency: "TRBC";
  packages: TribeCoinPurchasePackage[];
};

export type TribeCoinPurchaseRequest = {
  package_id: string;
  payment_currency?: MonetizationCurrency;
  redirect_url: string;
};

export type TribeCoinPurchaseResponse = {
  purchase_id: number;
  reference: string;

  package_id: string;

  coins: string;

  payment_amount: string;
  payment_currency: MonetizationCurrency;

  exchange_rate: string;

  checkout_url: string;

  status: "pending" | "completed" | "failed";
};

export interface TribeCoinTransferResponse {
  success: boolean;
  purchase_id: number;
  reference: string;
  package_id: string;
  coins: string;
  payment_amount: string;
  payment_currency: "NGN";
  exchange_rate: string;
  payment_method: "bank_transfer";
  virtual_account: {
    account_number: string;
    bank_name: string;
    account_name: string;
    order_reference: string;
    expires_at: string | null;
  };
  status: string;
}

export type TribeCoinPurchaseVerifyRequest = {
  purchase_id: number;
  transaction_id?: string | number;
};

export type TribeCoinPurchaseVerifyResponse = {
  success: boolean;

  already_processed: boolean;

  purchase: {
    id: number;
    reference: string;
    status: "pending" | "completed" | "failed";

    coins: string;

    payment_amount: string;
    payment_currency: MonetizationCurrency;
  };

  balance: {
    reward: string;
    purchased: string;
    total: string;
  };
};

export interface MonetizationStatus {
  status: string;

  isEligible: boolean;
  isMonetized: boolean;

  criteria: Record<string, boolean>;

  progress: {
    accountAge: {
      current: number;
      required: number;
      met: boolean;
    };

    views: {
      current: number;
      required: number;
      met: boolean;
    };

    posts: {
      current: number;
      required: number;
      met: boolean;
    };

    engagement: {
      current: number;
      required: number;
      rate: number;
      requiredRate: number;
      met: boolean;
    };
  };

  requirements: {
    minimumAccountAgeDays: number;
    minimumViews: number;
    viewPeriodDays: number;
    minimumPosts: number;
    postPeriodDays: number;
    minimumEngagements: number;
    minimumEngagementRate: number;
  };
}

export interface MonetizationProgressMetric {
  current: number;
  required: number;
  percentage?: number;
  met?: boolean;
}

export interface MonetizationEngagementProgress
  extends MonetizationProgressMetric {
  rate: number;
  requiredRate: number;
  views: number;
  likes: number;
  comments: number;
  shares: number;
}

export interface MonetizationAccountAgeProgress {
  current: number;
  required: number;
  met: boolean;
}

export interface MonetizationProgressResponse {
  period: {
    type: "calendar_month";
    startsAt: string;
    endsAt: string;
    daysRemaining: number;
  };

  level: {
    number: number;
    name: string;
    nextViewsTarget: number | null;
  };

  status:
    | "not_eligible"
    | "eligible"
    | "pending_review"
    | "approved"
    | "active"
    | "suspended";

  isEligible: boolean;
  isMonetized: boolean;

  progress: {
    views: MonetizationProgressMetric;
    posts: MonetizationProgressMetric;

    engagement: MonetizationEngagementProgress;
  };
  
  canApply: boolean;

  reputation: {
    current: number;
    applicationRequired: number;
    activationRequired: number;
    applicationMet: boolean;
    activationMet: boolean;
  };

  criteria: Record<string, boolean>;

  eligibilityProgress: {
    accountAge: MonetizationAccountAgeProgress;
    views: MonetizationProgressMetric;
    posts: MonetizationProgressMetric;

    engagement: {
      current: number;
      required: number;
      rate: number;
      requiredRate: number;
      met: boolean;
    };
  };

  requirements: {
    minimumAccountAgeDays: number;
    minimumViews: number;
    viewPeriodDays: number;
    minimumPosts: number;
    postPeriodDays: number;
    minimumEngagements: number;
    minimumEngagementRate: number;
  };
}