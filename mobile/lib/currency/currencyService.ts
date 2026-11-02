import { apiRequest } from "@/utils/api";
import type { CurrencyRatesResponse } from "@/utils/types/currency";

export async function getCurrencyRates(): Promise<CurrencyRatesResponse> {
  return apiRequest<CurrencyRatesResponse>(
    "/api/wallets/currency/rates/"
  );
}