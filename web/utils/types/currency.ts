export type CurrencyCode =
  | "NGN"
  | "USD"
  | "EUR"
  | "GBP";

export interface CurrencyRatesResponse {
  available: boolean;
  expired: boolean;
  needs_refresh: boolean;
  refreshed?: boolean;
  provider_available?: boolean;

  base_currency: "NGN";

  rates: Record<string, string>;

  cached_at: string | null;
  expires_at: string | null;

  message?: string;
}

export interface CurrencyContextValue {
  rates: CurrencyRatesResponse | null;

  loading: boolean;

  refreshing: boolean;

  error: string | null;

  isAvailable: boolean;

  isExpired: boolean;

  refresh: () => Promise<void>;

  getRate: (
    currency: CurrencyCode
  ) => string | null;
}