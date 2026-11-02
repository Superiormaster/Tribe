from decimal import Decimal

import requests

from wallets.selectors.settings import (
get_or_create_monetization_settings,
)
from wallets.utils.currency import quantize_money
from wallets.services.exchange_rates import convert_amount

def convert_to_creator_currency(
amount,
source_currency,
creator,
):
  """
  Convert an amount into the creator's configured
  monetization currency.
  
  Returns:
      {
          "amount": "<converted amount>",
          "currency": "<currency code>",
      }
  
  If conversion fails, returns the original amount
  with its original currency to avoid mislabeling.
  
  TRC/TRBC conversion is not supported by the fiat
  exchange-rate service.
  """
  
  source_currency = (
      source_currency or "NGN"
  ).upper()
  
  amount = quantize_money(
      Decimal(str(amount))
  )
  
  # Get the creator's preferred monetization currency.
  settings = get_or_create_monetization_settings(
      creator
  )
  
  target_currency = (
      settings.currency or "NGN"
  ).upper()
  
  # No conversion is needed.
  if source_currency == target_currency:
      return {
          "amount": str(amount),
          "currency": source_currency,
      }
  
  # Convert between supported fiat currencies.
  try:
      converted_amount = convert_amount(
          amount=amount,
          base_currency=source_currency,
          target_currency=target_currency,
      )
  
      return {
          "amount": str(converted_amount),
          "currency": target_currency,
      }
  
  except (
      ValueError,
      KeyError,
      requests.RequestException,
  ):
      # Keep the original currency if conversion fails.
      return {
          "amount": str(amount),
          "currency": source_currency,
      }