import type {
  Payout,
  PayoutStatus,
} from "@/utils/monetization/types/monetization";

export interface PayoutApiResponse {
  id: string | number;
  amount: string | number;
  currency: Payout["currency"];
  status: string;
  status_display?: string;

  created_at?: string | null;
  processed_at?: string | null;
  completed_at?: string | null;

  provider?: string | null;
  provider_reference?: string | null;

  withdrawal_reference?: string | null;
  failure_reason?: string | null;

  fee?: string | number | null;
  net_amount?: string | number | null;

  source_amount?: string | number | null;
  source_currency?: Payout["currency"];
  exchange_rate?: string | number | null;

  // These may be supplied by a more detailed endpoint.
  bank_account?: {
    id: string | number;
    bank_name: string;
    account_name: string;
    account_number?: string | null;
    verified?: boolean;
  } | null;

  withdrawal?: {
    id?: string | number;
    reference?: string | null;
    amount?: string | number | null;
    currency?: Payout["currency"];
    payout_currency?: Payout["currency"];
    status?: string;
    requested_at?: string | null;
    processed_at?: string | null;
    completed_at?: string | null;
    bank_account?: PayoutApiResponse["bank_account"];
  } | null;
}

function toNumber(
  value: string | number | null | undefined
): number | undefined {
  if (value == null) return undefined;

  const parsed = Number(value);

  return Number.isFinite(parsed) ? parsed : undefined;
}

function normalizeStatus(status: string): PayoutStatus {
  switch (status.toLowerCase()) {
    case "completed":
      return "completed";
    case "processing":
      return "processing";
    case "failed":
      return "failed";
    case "pending":
    default:
      return "pending";
  }
}

function normalizeBankAccount(
  account: PayoutApiResponse["bank_account"]
): Payout["bankAccount"] {
  if (!account) return null;

  const id = Number(account.id);

  if (!Number.isFinite(id)) {
    return null;
  }

  return {
    id,
    bank_name: account.bank_name,
    account_name: account.account_name,
    account_number: account.account_number ?? "",
    is_verified: account.verified ?? false,
    is_default: false,
  };
}

export function normalizePayout(
  data: PayoutApiResponse
): Payout {
  const bankAccount = normalizeBankAccount(
    data.bank_account ?? data.withdrawal?.bank_account
  );

  const withdrawalReference =
    data.withdrawal_reference ??
    data.withdrawal?.reference ??
    undefined;

  return {
    id: String(data.id),

    // The response currently provides withdrawal_reference,
    // not a separate payout reference.
    reference: withdrawalReference ?? String(data.id),

    amount: Number(data.amount),
    currency: data.currency,
    status: normalizeStatus(data.status),

    createdAt: data.created_at ?? "",
    processedAt: data.processed_at ?? null,
    completedAt: data.completed_at ?? null,

    fee: toNumber(data.fee),
    netAmount: toNumber(data.net_amount),

    sourceAmount: toNumber(data.source_amount),
    sourceCurrency: data.source_currency,
    exchangeRate: toNumber(data.exchange_rate),

    provider: data.provider ?? null,
    providerReference: data.provider_reference ?? null,
    failureReason: data.failure_reason ?? null,

    bankAccount,

    withdrawal: data.withdrawal
      ? {
          id: data.withdrawal.id,
          reference: data.withdrawal.reference ?? withdrawalReference,
          amount: toNumber(data.withdrawal.amount),
          currency: data.withdrawal.currency,
          payoutCurrency: data.withdrawal.payout_currency,
          status: data.withdrawal.status,
          requestedAt:
            data.withdrawal.requested_at ??
            data.created_at ??
            null,
          processedAt: data.withdrawal.processed_at ?? null,
          completedAt: data.withdrawal.completed_at ?? null,
          bankAccount,
        }
      : withdrawalReference
        ? {
            reference: withdrawalReference,
            requestedAt: data.created_at ?? null,
            bankAccount,
          }
        : null,
  };
}